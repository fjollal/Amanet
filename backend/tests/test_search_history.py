import unittest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import Post, Search, Suggestion


class SearchHistoryDeletionTests(unittest.TestCase):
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

        with self.session_factory() as db:
            first = Search(keywords="first")
            first.posts.append(
                Post(
                    platform="bluesky",
                    content="First saved post",
                    suggestions=[
                        Suggestion(suggested_message="First reply draft")
                    ]
                )
            )
            second = Search(keywords="second")
            second.posts.append(
                Post(
                    platform="bluesky",
                    content="Second saved post",
                    suggestions=[
                        Suggestion(suggested_message="Second reply draft")
                    ]
                )
            )
            db.add_all([first, second])
            db.commit()
            self.first_search_id = first.id

    def tearDown(self):
        app.dependency_overrides.pop(get_db, None)
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def test_deleting_one_search_removes_its_related_data(self):
        response = self.client.delete(
            f"/searches/{self.first_search_id}"
        )

        self.assertEqual(response.status_code, 200)

        with self.session_factory() as db:
            self.assertEqual(
                [search.keywords for search in db.query(Search).all()],
                ["second"]
            )
            self.assertEqual(
                [post.content for post in db.query(Post).all()],
                ["Second saved post"]
            )
            self.assertEqual(
                [
                    suggestion.suggested_message
                    for suggestion in db.query(Suggestion).all()
                ],
                ["Second reply draft"]
            )

    def test_clearing_history_removes_all_related_data(self):
        response = self.client.delete("/searches")

        self.assertEqual(response.status_code, 200)

        with self.session_factory() as db:
            self.assertEqual(db.query(Search).count(), 0)
            self.assertEqual(db.query(Post).count(), 0)
            self.assertEqual(db.query(Suggestion).count(), 0)

    def test_deleting_missing_search_returns_not_found(self):
        response = self.client.delete("/searches/999")

        self.assertEqual(response.status_code, 404)


if __name__ == "__main__":
    unittest.main()
