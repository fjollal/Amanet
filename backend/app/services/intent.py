import re

STOP_WORDS = {
    "a",
    "an",
    "and",
    "are",
    "for",
    "in",
    "is",
    "of",
    "on",
    "or",
    "the",
    "to",
    "with",
}


def _extract_terms(text: str) -> set[str]:
    return {
        term
        for term in re.findall(r"[^\W_]+", text.casefold())
        if term not in STOP_WORDS
    }


def calculate_intent_score(post_text: str, keywords: str) -> int:
    if not post_text or not post_text.strip() or not keywords.strip():
        return 0

    query_terms = _extract_terms(keywords)
    if not query_terms:
        return 0

    post_terms = _extract_terms(post_text)
    matched_terms = query_terms.intersection(post_terms)
    match_ratio = len(matched_terms) / len(query_terms)

    if match_ratio >= 0.75:
        return 90
    if match_ratio >= 0.5:
        return 60
    if match_ratio >= 0.25:
        return 40
    if match_ratio > 0:
        return 20
    return 0
