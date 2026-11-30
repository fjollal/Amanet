import unittest

from app.services.intent import calculate_intent_score


class IntentScoreTests(unittest.TestCase):
    def test_scores_post_matching_search_keyword(self):
        self.assertEqual(
            calculate_intent_score(
                "Climate models project more wet and dry swings as Earth warms.",
                "climate"
            ),
            90
        )

    def test_scores_partial_match_for_multiword_search(self):
        self.assertEqual(
            calculate_intent_score(
                "Climate models project more wet and dry swings.",
                "climate change"
            ),
            60
        )

    def test_returns_each_supported_score_tier(self):
        self.assertEqual(
            calculate_intent_score("Climate is changing.", "climate"),
            90
        )
        self.assertEqual(
            calculate_intent_score(
                "Climate drought.",
                "climate drought wet dry"
            ),
            60
        )
        self.assertEqual(
            calculate_intent_score(
                "Climate models.",
                "climate drought wet dry"
            ),
            40
        )
        self.assertEqual(
            calculate_intent_score(
                "Climate models.",
                "climate drought wet dry warming"
            ),
            20
        )

    def test_does_not_score_unrelated_post(self):
        self.assertEqual(
            calculate_intent_score(
                "We are looking for a new home.",
                "climate"
            ),
            0
        )

    def test_normalizes_case_hashtags_and_search_stop_words(self):
        self.assertEqual(
            calculate_intent_score(
                "Climate research is important.",
                "#CLIMATE"
            ),
            90
        )
        self.assertEqual(
            calculate_intent_score(
                "Climate models project change.",
                "the climate change"
            ),
            90
        )

    def test_returns_zero_for_empty_post_or_query(self):
        self.assertEqual(
            calculate_intent_score("", "climate"),
            0
        )
        self.assertEqual(
            calculate_intent_score("Climate is changing.", "  "),
            0
        )


if __name__ == "__main__":
    unittest.main()
