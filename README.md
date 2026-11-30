# Amanet

# Amanet – Social Listening Outreach Agent

## Overview

Amanet is a social listening application that helps users discover relevant social media posts and generate personalized, empathetic AI-assisted reply suggestions.

The application follows a human-in-the-loop approach, ensuring that all generated suggestions can be reviewed, edited, and approved before external use. No messages are automatically sent or published.

## Key Features

- Search social media posts using keywords and hashtags.
- Retrieve posts through the official Bluesky API.
- Store search history and posts in PostgreSQL.
- Prevent duplicate posts.
- Identify relevant posts using rule-based intent scoring.
- Generate AI-assisted reply suggestions using Google Gemini.
- Edit, copy, and approve generated suggestions.
- Manage and delete search history.
- Handle loading, empty, and error states.
- Automated UI testing with Playwright.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Data validation | Pydantic |
| AI provider | Google Gemini |
| Social media source | Bluesky API |
| Automated testing | Playwright |
| Version control | Git, GitHub |

## How It Works

1. The user enters keywords or hashtags.
2. The backend retrieves matching posts from Bluesky.
3. New posts and search history are stored in PostgreSQL.
4. Posts are displayed with their calculated relevance score.
5. The user manually requests an AI-generated reply suggestion.
6. The suggestion is stored as a draft.
7. The user can review, edit, copy, or approve the suggestion.

Approval only updates the suggestion status. It does not send or publish the message.

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Google Gemini API key
- Git

### Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the local PostgreSQL database and environment variables using the provided environment template.

Start the backend server:

```bash
uvicorn app.main:app --reload
```

Backend URL:

http://127.0.0.1:8000

Swagger API documentation:

http://127.0.0.1:8000/docs

### Frontend Setup

Open a separate terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the local frontend environment using the provided environment template.

Start the frontend application:

```bash
npm run dev
```

Application URL:

http://localhost:3000

## Automated Testing

The application uses Playwright for automated UI testing with mocked API responses.

Test coverage includes search functionality, input validation, AI suggestion management, error handling, and search history management.

Navigate to the frontend directory:

```bash
cd frontend
```

Install Playwright browsers:

```bash
npx playwright install
```

Run all automated tests:

```bash
npx playwright test
```

Run tests in headed mode:

```bash
npx playwright test --headed
```

## AI Safety and Limitations

- AI-generated suggestions require human review.
- Promotional and sales-oriented language is discouraged through system prompt instructions.
- Social media content is treated as untrusted input.
- Intent scoring is rule-based and does not represent actual purchasing intent.
- AI-generated responses may require manual corrections.
- No automatic messaging or publishing functionality is implemented.

Additional AI evaluation notes, observed issues, and limitations are documented in `AI_NOTES.md`.