import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from google.genai import errors as genai_errors
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import Post, Search, Suggestion


class SearchScoringEndpointTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool
        )
        self.session_factory = sessionmaker(bind=self.engine)
        Base.metadata.create_all(self.engine)

        def override_get_db():
            with self.session_factory() as db:
                yield db

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.pop(get_db, None)
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    @patch(
        "app.main.search_posts",
        return_value=[
            {
                "url": "https://bsky.app/profile/example/post/1",
                "platform": "bluesky",
                "author": "example",
                "text": (
                    "Climate models project more wet and dry swings "
                    "as Earth warms."
                ),
                "created_at": "2026-01-10T12:00:00Z"
            }
        ]
    )
    def test_search_and_posts_endpoints_include_relevance_score(
        self,
        _mock_search_posts
    ):
        health_response = self.client.get("/health")
        self.assertEqual(health_response.status_code, 200)

        search_response = self.client.post(
            "/search",
            json={"keywords": "climate"}
        )

        self.assertEqual(search_response.status_code, 200)
        self.assertEqual(
            search_response.json()["posts"][0]["intent_score"],
            90
        )

        search_id = search_response.json()["search_id"]
        posts_response = self.client.get(
            "/posts",
            params={"search_id": search_id}
        )

        self.assertEqual(posts_response.status_code, 200)
        self.assertEqual(
            posts_response.json()[0]["intent_score"],
            90
        )

        searches_response = self.client.get("/searches")
        self.assertEqual(searches_response.status_code, 200)
        self.assertEqual(searches_response.json()[0]["keywords"], "climate")

        post_id = posts_response.json()[0]["id"]
        with patch(
            "app.main.generate_reply",
            return_value="A useful climate reply."
        ):
            suggestion_response = self.client.post(
                f"/posts/{post_id}/suggest"
            )

        self.assertEqual(suggestion_response.status_code, 201)
        suggestion_id = suggestion_response.json()["id"]

        get_suggestion_response = self.client.get(
            f"/posts/{post_id}/suggestion"
        )
        self.assertEqual(get_suggestion_response.status_code, 200)
        self.assertEqual(
            get_suggestion_response.json()["id"],
            suggestion_id
        )

        update_response = self.client.patch(
            f"/suggestions/{suggestion_id}",
            json={
                "suggested_message": "Congrats!",
                "status": "approved"
            }
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.json()["status"], "approved")

        delete_response = self.client.delete(f"/searches/{search_id}")
        self.assertEqual(delete_response.status_code, 200)

    def test_temporary_gemini_errors_return_retryable_response(self):
        with self.session_factory() as db:
            search = Search(keywords="testing")
            search.posts.append(
                Post(
                    platform="bluesky",
                    content="A sample post",
                    post_url="https://bsky.app/profile/example/post/2"
                )
            )
            db.add(search)
            db.commit()
            post_id = search.posts[0].id

        for status_code in (503, 504):
            with self.subTest(status_code=status_code):
                def raise_provider_error(_post_text):
                    raise RuntimeError(
                        "Failed to generate AI suggestion."
                    ) from genai_errors.ServerError(
                        status_code,
                        {"error": {"code": status_code}}
                    )

                with patch(
                    "app.main.generate_reply",
                    side_effect=raise_provider_error
                ):
                    response = self.client.post(
                        f"/posts/{post_id}/suggest"
                    )

                self.assertEqual(response.status_code, 503)
                self.assertEqual(
                    response.json()["detail"],
                    (
                        "AI suggestions are temporarily unavailable. "
                        "No draft was saved. Please try again shortly."
                    )
                )

        with self.session_factory() as db:
            self.assertEqual(db.query(Suggestion).count(), 0)


if __name__ == "__main__":
    unittest.main()
