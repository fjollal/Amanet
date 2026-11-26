import os
import httpx
from dotenv import load_dotenv

load_dotenv()

BLUESKY_API_URL = os.getenv("BLUESKY_API_URL")


def search_posts(keywords: str):
    url = f"{BLUESKY_API_URL}/xrpc/app.bsky.feed.searchPosts"
    params = {"q": keywords, "limit": 25}

    response = httpx.get(url, params=params, timeout=20)
    response.raise_for_status()

    data = response.json()
    posts = data.get("posts", [])

    normalized_posts = []

    for post in posts:
        author = post.get("author", {})
        record = post.get("record", {})

        uri = post.get("uri", "")
        rkey = uri.split("/")[-1] if uri else ""

        normalized_post = {
            "platform": "bluesky",
            "author": author.get("handle", ""),
            "text": record.get("text", ""),
            "url": f"https://bsky.app/profile/{author.get('handle', '')}/post/{rkey}",
            "created_at": record.get("createdAt") or post.get("indexedAt")
        }

        normalized_posts.append(normalized_post)

    return normalized_posts