from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Search(Base):
    __tablename__= "searches"

    id = Column(Integer, primary_key=True, index=True)
    keywords = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    posts = relationship("Post", back_populates="search")


class Post(Base):
    __tablename__= "posts"

    id = Column(Integer, primary_key=True, index=True)
    search_id = Column(Integer, ForeignKey("searches.id"), nullable=False)
    platform = Column(String(100), nullable=False)
    author = Column(String(255), nullable=True)
    content = Column(Text, nullable=False)
    post_url = Column(Text, nullable=True)
    posted_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    search = relationship("Search", back_populates="posts")
    suggestions = relationship("Suggestion", back_populates="post")


class Suggestion(Base):
    __tablename__= "suggestions"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("posts.id"), nullable=False)
    suggested_message = Column(Text, nullable=False)
    status = Column(String(50), default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    post = relationship("Post", back_populates="suggestions")