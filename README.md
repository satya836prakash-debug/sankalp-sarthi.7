# Sankalp

Sankalp is a responsive AI-powered STEM tutoring dashboard for school and
undergraduate learners. It includes a static frontend and a FastAPI/PostgreSQL
backend foundation.
copyright(c)2027{satya prakash}.all rights reserved

## Frontend

Serve the root directory with any static web server:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt

cp .env.example .env
# Fill in secrets and provider settings in .env

POSTGRES_PASSWORD=... SANKALP_APP_PASSWORD=... docker compose up -d db
set -a
. ./.env
set +a
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`, with interactive docs at
`/docs` in development mode.

## Included

- Responsive Sankalp learning dashboard
- Language switching and learning-mode controls
- Subject, session, lab, streak, and mastery UI
- FastAPI authentication and user preference endpoints
- Conversations and multimodal message history
- PostgreSQL migrations and row-level security policies
- Configurable OpenAI-compatible tutor provider
- Test suite and Docker PostgreSQL initialization

## Required external configuration

- Google OAuth browser client ID
- Google OAuth credential verification
- OpenAI-compatible AI tutor endpoint, API key, and model
- PostgreSQL migration and application database roles
- Production secrets, TLS, rate limits, backups, and monitoring
