from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from datetime import datetime

import logging
import httpx
import os
from google.genai import errors as genai_errors

from app.database import get_db
from app.models import Search, Post, Suggestion
from app.schemas import (
    SearchRequest,
    SearchResponse,
    PostResponse,
    SearchResultResponse,
    SuggestionResponse,
    SuggestionUpdate
)
from app.services.ai import generate_reply
from app.services.intent import calculate_intent_score
from app.services.source import search_posts


logger = logging.getLogger(__name__)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000"
    ).split(",")
    if origin.strip()
]

app = FastAPI(
    title="Amanet API",
    description="Social Listening Outreach Agent",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/health")
def health():
    return {
        "status": "Backend is running"
    }


def build_post_response(post: Post, keywords: str) -> PostResponse:
    return PostResponse(
        id=post.id,
        platform=post.platform,
        author=post.author,
        content=post.content,
        post_url=post.post_url,
        posted_at=post.posted_at,
        intent_score=calculate_intent_score(post.content, keywords)
    )


@app.post("/search", response_model=SearchResultResponse)
def create_search(
    request: SearchRequest,
    db: Session = Depends(get_db)
):
    try:
        posts = search_posts(request.keywords)

        new_search = Search(
            keywords=request.keywords
        )

        db.add(new_search)
        db.flush()

        saved_posts = 0
        skipped_posts = 0
        results = []

        for post in posts:
            post_url = post.get("url")

            if not post_url:
                skipped_posts += 1
                continue

            existing_post = db.query(Post).filter(
                Post.post_url == post_url
            ).first()

            if existing_post:
                skipped_posts += 1
                continue

            posted_at = post.get("created_at")

            if posted_at:
                posted_at = datetime.fromisoformat(
                    posted_at.replace("Z", "+00:00")
                )

            new_post = Post(
                search_id=new_search.id,
                platform=post.get("platform"),
                author=post.get("author"),
                content=post.get("text"),
                post_url=post_url,
                posted_at=posted_at
            )

            db.add(new_post)
            db.flush()

            saved_posts += 1

            results.append(
                build_post_response(new_post, request.keywords)
            )

        db.commit()

        return {
            "message": (
                "No posts found"
                if not posts
                else "No new posts saved"
                if not results
                else "Search and posts saved successfully"
            ),
            "search_id": new_search.id,
            "keywords": new_search.keywords,
            "total_posts_found": len(posts),
            "saved_posts": saved_posts,
            "skipped_posts": skipped_posts,
            "posts": results
        }

    except httpx.TimeoutException as e:
        db.rollback()
        logger.exception("Bluesky API timeout")

        raise HTTPException(
            status_code=504,
            detail="Bluesky API did not respond in time"
        ) from e

    except httpx.HTTPError as e:
        db.rollback()
        logger.exception("Bluesky API request failed")

        raise HTTPException(
            status_code=502,
            detail="Could not retrieve posts from Bluesky"
        ) from e

    except SQLAlchemyError as e:
        db.rollback()
        logger.exception("Database operation failed")

        raise HTTPException(
            status_code=500,
            detail="A database error occurred"
        ) from e

    except Exception as e:
        db.rollback()
        logger.exception("Unexpected search error")

        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred"
        ) from e


@app.get("/searches", response_model=list[SearchResponse])
def get_searches(db: Session = Depends(get_db)):
    searches = db.query(Search).order_by(
        Search.created_at.desc()
    ).all()

    return searches


def delete_search_records(
    db: Session,
    search_id: int | None = None
) -> None:
    searches = db.query(Search)
    post_ids = select(Post.id)

    if search_id is not None:
        search = db.get(Search, search_id)
        if not search:
            raise HTTPException(
                status_code=404,
                detail="Search not found"
            )

        searches = searches.filter(Search.id == search_id)
        post_ids = post_ids.where(Post.search_id == search_id)

    db.query(Suggestion).filter(
        Suggestion.post_id.in_(post_ids)
    ).delete(synchronize_session=False)

    db.query(Post).filter(
        Post.id.in_(post_ids)
    ).delete(synchronize_session=False)

    searches.delete(synchronize_session=False)
    db.commit()


@app.delete("/searches")
def delete_search_history(db: Session = Depends(get_db)):
    try:
        delete_search_records(db)
        return {"message": "Search history and related data deleted"}
    except SQLAlchemyError as e:
        db.rollback()
        logger.exception("Failed to delete search history")
        raise HTTPException(
            status_code=500,
            detail="Could not delete search history"
        ) from e


@app.delete("/searches/{search_id}")
def delete_search_history_item(
    search_id: int,
    db: Session = Depends(get_db)
):
    try:
        delete_search_records(db, search_id)
        return {"message": "Search and related data deleted"}
    except SQLAlchemyError as e:
        db.rollback()
        logger.exception("Failed to delete search history item")
        raise HTTPException(
            status_code=500,
            detail="Could not delete search"
        ) from e


@app.get("/posts", response_model=list[PostResponse])
def get_posts(
    search_id: int,
    db: Session = Depends(get_db)
):
    search = db.query(Search).filter(
        Search.id == search_id
    ).first()

    if not search:
        raise HTTPException(
            status_code=404,
            detail="Search not found"
        )

    posts = db.query(Post).filter(
        Post.search_id == search_id
    ).order_by(Post.created_at.desc()).all()

    return [
        build_post_response(post, search.keywords)
        for post in posts
    ]


@app.post(
    "/posts/{post_id}/suggest",
    response_model=SuggestionResponse,
    status_code=201
)
def create_suggestion(
    post_id: int,
    db: Session = Depends(get_db)
):
    try:
        post = db.get(Post, post_id)

        if not post:
            raise HTTPException(
                status_code=404,
                detail="Post not found"
            )

        if not post.content or not post.content.strip():
            raise HTTPException(
                status_code=422,
                detail="Post content cannot be empty"
            )

        print("DEBUG: Post ID:", post.id, flush=True)
        print(
            "DEBUG: Content length:",
            len(post.content),
            flush=True
        )
        print("DEBUG: Starting AI generation...", flush=True)

        suggested_message = generate_reply(post.content)

        print("DEBUG: AI generation successful", flush=True)

        suggestion = Suggestion(
            post_id=post.id,
            suggested_message=suggested_message,
            status="draft"
        )

        db.add(suggestion)
        db.commit()
        db.refresh(suggestion)

        print(
            "DEBUG: Suggestion saved successfully. ID:",
            suggestion.id,
            flush=True
        )

        return suggestion

    except HTTPException:
        raise

    except RuntimeError as exc:
        db.rollback()

        cause = exc.__cause__
        if (
            isinstance(cause, genai_errors.APIError)
            and cause.code in {503, 504}
        ) or isinstance(cause, httpx.RequestError):
            if isinstance(cause, genai_errors.APIError):
                logger.warning(
                    "Gemini is temporarily unavailable. Status: %s",
                    cause.code
                )
            else:
                logger.warning(
                    "Gemini connection failed: %s",
                    type(cause).__name__
                )

            raise HTTPException(
                status_code=503,
                detail=(
                    "AI suggestions are temporarily unavailable. "
                    "No draft was saved. Please try again shortly."
                )
            ) from exc

        print(
            "DEBUG: Error:",
            str(exc),
            flush=True
        )

        print(
            "DEBUG: Error cause type:",
            type(exc.__cause__).__name__,
            flush=True
        )

        logger.exception("AI suggestion generation failed")

        raise HTTPException(
            status_code=502,
            detail="Failed to generate AI suggestion"
        ) from exc

    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Failed to save suggestion")

        raise HTTPException(
            status_code=500,
            detail="Database error while saving suggestion"
        ) from exc

    except Exception as exc:
        db.rollback()
        logger.exception("Unexpected suggestion error")

        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred"
        ) from exc


@app.get(
    "/posts/{post_id}/suggestion",
    response_model=SuggestionResponse | None
)
def get_suggestion(
    post_id: int,
    db: Session = Depends(get_db)
):
    post = db.get(Post, post_id)

    if not post:
        raise HTTPException(
            status_code=404,
            detail="Post not found"
        )

    return db.query(Suggestion).filter(
        Suggestion.post_id == post_id
    ).order_by(
        Suggestion.id.desc()
    ).first()


@app.patch(
    "/suggestions/{suggestion_id}",
    response_model=SuggestionResponse
)
def update_suggestion(
    suggestion_id: int,
    request: SuggestionUpdate,
    db: Session = Depends(get_db)
):
    try:
        suggestion = db.get(Suggestion, suggestion_id)

        if not suggestion:
            raise HTTPException(
                status_code=404,
                detail="Suggestion not found"
            )

        if suggestion.status == "approved":
            raise HTTPException(
                status_code=409,
                detail="Suggestion is already approved"
            )

        message = request.suggested_message.strip()

        if not message:
            raise HTTPException(
                status_code=422,
                detail="Suggestion cannot be empty"
            )

        suggestion.suggested_message = message
        suggestion.status = request.status

        db.commit()
        db.refresh(suggestion)

        return suggestion

    except HTTPException:
        raise

    except SQLAlchemyError as exc:
        db.rollback()

        logger.exception("Failed to update suggestion")

        raise HTTPException(
            status_code=500,
            detail="Failed to update suggestion"
        ) from exc