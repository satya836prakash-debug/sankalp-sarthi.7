# Sankalp API

FastAPI + PostgreSQL foundation for preferences, authenticated conversations,
messages, and mastery tracking. Google ID tokens are verified against Google's
JWKS. AI replies use an optional OpenAI-compatible chat-completions endpoint;
voice streaming and image storage are not wired to a provider yet.

## Run locally

1. Create a virtual environment and install `requirements.txt`.
2. Copy `.env.example` to `.env`. Set distinct passwords for the database
   administrator and application role, set `GOOGLE_CLIENT_ID` to the browser
   OAuth client ID, and generate
   `AUTH_TOKEN_SECRET` with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
3. Start PostgreSQL (`docker compose up -d db`). The initialization script
   creates a restricted `sankalp_app` role; the migration URL uses the
   administrator role and the API URL uses the restricted role.
4. In the backend directory, load the environment (`set -a; . ./.env; set +a`),
   then run `alembic upgrade head`.
5. Start the API with `uvicorn app.main:app --reload`.

The API listens on port 8000. `GET /health/live` checks process liveness;
`GET /health/ready` also checks PostgreSQL. Interactive OpenAPI docs are at
`/docs` when `ENVIRONMENT=development`.

## API outline

- `POST /v1/auth/session` accepts a Google ID-token credential and returns a
  short-lived platform bearer token.
- `GET/PATCH /v1/users/me/preferences` reads and updates the authenticated
  learner's settings.
- `GET/POST /v1/conversations` lists or creates the authenticated learner's
  conversations; `GET /v1/conversations/{id}/messages` reads a thread.
- `POST /v1/conversations/{id}/messages` stores a student turn and asks the
  configured tutor provider for a response. It returns `503` when no provider
  is configured rather than returning a fake answer.
- `GET /v1/users/me/mastery` returns topic mastery records.

All learner-owned rows have PostgreSQL row-level security policies. The API
role does not own tables and does not have `BYPASSRLS`. Configure TLS, secrets,
allowed CORS origins, rate limiting, backups, and monitoring at the deployment
boundary.
