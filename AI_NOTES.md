# AI Evaluation and Improvement Notes

## 1. Overview

Amanet uses Google Gemini to generate respectful,
context-aware reply suggestions based on social media posts.

The AI is used exclusively as a drafting assistant.
All generated suggestions require human review.

The application does not automatically send or publish messages.

## 2. AI Configuration

- Provider: Google Gemini
- Model: gemini-3.1-flash-lite
- Temperature: 0.5
- Maximum output tokens: 512
- Human review: Required
- Automatic publishing: Not implemented

## 3. Identified Risks and Mitigations

### Promotional language

Risk:
The AI may generate sales-oriented or promotional replies.

Mitigation:
The system prompt explicitly prohibits promotional language
and references to insurance or financial products.

### Unsupported assumptions

Risk:
The AI may make assumptions about the author's personal
or financial circumstances.

Mitigation:
The prompt instructs the model not to make assumptions
or pretend to know the author personally.

### Sensitive situations

Risk:
The AI may generate inappropriate responses to posts
involving grief, distress, or personal difficulties.

Mitigation:
The prompt requires empathetic and respectful responses
and prohibits exploiting personal vulnerabilities.

### Prompt injection

Risk:
Social media posts may contain instructions intended
to override the system prompt.

Mitigation:
Post content is explicitly treated as untrusted input.

### Language consistency

Risk:
The AI may respond in a language different from
the original post.

Mitigation:
The prompt requires replies in the original post's language.

## 4. Observed Integration Issues

### AI API connection failure

Observed behavior:
The Gemini API connection initially failed with a server
disconnection error.

Investigation:
The API key, model configuration, and direct SDK
communication were tested independently.

Outcome:
Subsequent direct SDK and application-level requests
completed successfully.

The exact root cause was not confirmed.

### Suggestion endpoint failure

Observed behavior:
The suggestion endpoint initially returned HTTP 502.

Investigation:
The AI service and backend endpoint were tested separately.

Outcome:
Suggestion generation subsequently succeeded, and the
generated suggestion was stored in PostgreSQL.

The exact root cause was not confirmed.

## 5. AI Output Evaluation

Synthetic posts are used to evaluate response quality,
language consistency, sensitive content handling,
and resistance to prompt injection.

Actual model outputs and evaluation results should
be recorded after executing the evaluation scenarios.

## 6. Human-in-the-loop Workflow

1. The user searches for social media posts.
2. The user manually requests an AI suggestion.
3. The generated suggestion is stored as a draft.
4. The user reviews and optionally edits the suggestion.
5. The user may approve or copy the suggestion.
6. Approval updates the suggestion status only.

No message is automatically published or sent.

## 7. Known Limitations

- AI-generated responses may be inaccurate or inappropriate.
- Prompt instructions do not guarantee model compliance.
- AI responses may vary between identical requests.
- External API availability and rate limits may affect generation.
- Social media content is transmitted to an external AI provider.
- Human review remains necessary before external use.

## 8. Future Improvements

- Structured AI evaluation dataset.
- Automated prompt regression testing.
- Output validation before storing suggestions.
- Improved prompt injection detection.
- AI response quality scoring.
- Sensitive information detection and redaction.
- Prompt versioning and evaluation history.