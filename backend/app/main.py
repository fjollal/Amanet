from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app.models import Search, Post
from app.services.source import search_posts

app = FastAPI(
    title="Amanet API",
    description="Social Listening Outreach Agent",
    version="1.0.0"
)

class SearchRequest(BaseModel):
    keywords: str = Field(min_length=1)


@app.get("/health")
def health():
    return {
        "status": "Backend is running"
    }


@app.post("/search")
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

            results.append({
                "id": new_post.id,
                "platform": new_post.platform,
                "author": new_post.author,
                "content": new_post.content,
                "post_url": new_post.post_url,
                "posted_at": new_post.posted_at
            })

        db.commit()

        return {
            "message": "Search and posts saved successfully",
            "search_id": new_search.id,
            "keywords": new_search.keywords,
            "total_posts_found": len(posts),
            "saved_posts": saved_posts,
            "skipped_posts": skipped_posts,
            "posts": results
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not complete the search"
        ) from e

    

@app.get("/searches")
def get_searches(db: Session = Depends(get_db)):
    searches = db.query(Search).order_by(
        Search.created_at.desc()
    ).all()

    return searches


@app.get("/posts")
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

    return posts
