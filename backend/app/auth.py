from datetime import datetime, timedelta, timezone
from functools import lru_cache
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from jwt.exceptions import PyJWKClientConnectionError, PyJWTError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User


PLATFORM_ISSUER = "sankalp-api"
PLATFORM_AUDIENCE = "sankalp-web"
PLATFORM_ALGORITHM = "HS256"
ACCESS_TOKEN_SECONDS = 30 * 60
bearer_scheme = HTTPBearer(auto_error=False)


@lru_cache(maxsize=1)
def google_jwks_client() -> PyJWKClient:
    return PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", cache_jwk_set=True)


def verify_google_credential(credential: str) -> dict:
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured",
        )
    try:
        signing_key = google_jwks_client().get_signing_key_from_jwt(credential)
        claims = jwt.decode(
            credential,
            signing_key.key,
            algorithms=["RS256"],
            audience=settings.google_client_id,
            issuer=["https://accounts.google.com", "accounts.google.com"],
            options={"require": ["exp", "iat", "sub", "iss", "aud"]},
        )
    except PyJWKClientConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in verification is temporarily unavailable",
        ) from exc
    except PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google sign-in credential",
        ) from exc
    if not claims.get("email") or claims.get("email_verified") is not True:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A verified Google email is required",
        )
    return claims


def issue_access_token(user_id: UUID) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": str(user_id),
            "iss": PLATFORM_ISSUER,
            "aud": PLATFORM_AUDIENCE,
            "iat": now,
            "exp": now + timedelta(seconds=ACCESS_TOKEN_SECONDS),
        },
        settings.auth_token_secret,
        algorithm=PLATFORM_ALGORITHM,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="A valid bearer token is required",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise unauthorized
    try:
        claims = jwt.decode(
            credentials.credentials,
            settings.auth_token_secret,
            algorithms=[PLATFORM_ALGORITHM],
            audience=PLATFORM_AUDIENCE,
            issuer=PLATFORM_ISSUER,
            options={"require": ["exp", "iat", "sub", "iss", "aud"]},
        )
        user_id = UUID(claims["sub"])
    except (PyJWTError, ValueError, KeyError) as exc:
        raise unauthorized from exc
    db.info["user_id"] = str(user_id)
    user = db.get(User, user_id)
    if user is None:
        raise unauthorized
    return user
