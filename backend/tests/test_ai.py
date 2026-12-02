import os
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from google.genai import errors

from app.services.ai import generate_reply


class GenerateReplyTests(unittest.TestCase):
    @patch.dict(
        os.environ,
        {
            "GEMINI_API_KEY": "test-key",
            "GEMINI_MODEL": "primary-model",
            "GEMINI_FALLBACK_MODEL": "fallback-model"
        },
        clear=False
    )
    @patch("app.services.ai.genai.Client")
    def test_uses_fallback_model_after_temporary_primary_failure(
        self,
        client_factory
    ):
        client = MagicMock()
        client_factory.return_value.__enter__.return_value = client
        client.models.generate_content.side_effect = [
            errors.ServerError(503, {"error": {"code": 503}}),
            SimpleNamespace(text="A helpful reply.")
        ]

        reply = generate_reply("A sample post")

        self.assertEqual(reply, "A helpful reply.")
        self.assertEqual(
            [
                call.kwargs["model"]
                for call in client.models.generate_content.call_args_list
            ],
            ["primary-model", "fallback-model"]
        )

    @patch.dict(
        os.environ,
        {
            "GEMINI_API_KEY": "test-key",
            "GEMINI_MODEL": "primary-model",
            "GEMINI_FALLBACK_MODEL": "fallback-model"
        },
        clear=False
    )
    @patch("app.services.ai.genai.Client")
    def test_does_not_retry_primary_for_non_transient_api_error(
        self,
        client_factory
    ):
        client = MagicMock()
        client_factory.return_value.__enter__.return_value = client
        client.models.generate_content.side_effect = errors.ClientError(
            400,
            {"error": {"code": 400}}
        )

        with self.assertRaises(RuntimeError) as raised:
            generate_reply("A sample post")

        self.assertEqual(raised.exception.__cause__.code, 400)
        client.models.generate_content.assert_called_once()


if __name__ == "__main__":
    unittest.main()
