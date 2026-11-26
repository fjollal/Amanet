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
    new_search = Search(
        keywords=request.keywords
    )

    try:
        db.add(new_search)
        db.commit()
        db.refresh(new_search)

        posts = search_posts(request.keywords)

        saved_posts = 0
        skipped_posts = 0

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
            saved_posts += 1

        db.commit()

        return {
            "message": "Search and posts saved successfully",
            "search_id": new_search.id,
            "keywords": new_search.keywords,
            "total_posts_found": len(posts),
            "saved_posts": saved_posts,
            "skipped_posts": skipped_posts
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not save search and posts: {str(e)}"
        )