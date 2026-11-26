from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Search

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

        return {
            "message": "Search created successfully",
            "id": new_search.id,
            "keywords": new_search.keywords,
            "created_at": new_search.created_at
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not save search"
        )