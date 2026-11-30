
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


class SearchRequest(BaseModel):
    keywords: str = Field(min_length=1)


class SearchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    keywords: str
    created_at: datetime


class PostResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    platform: str
    author: str | None
    content: str
    post_url: str | None
    posted_at: datetime | None
    intent_score: int


class SearchResultResponse(BaseModel):
    message: str
    search_id: int
    keywords: str
    total_posts_found: int
    saved_posts: int
    skipped_posts: int
    posts: list[PostResponse]


class SuggestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    post_id: int
    suggested_message: str
    status: str
    created_at: datetime

class SuggestionUpdate(BaseModel):
    suggested_message: str = Field(
        min_length=1,
        max_length=2000
    )
    status: Literal["draft", "approved"]