import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import issue_access_token
from app.database import get_db
from app.main import app
from app.models import Base, Conversation, User


@pytest.fixture()
def client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(test_engine)
    with test_session_factory() as session:
        users = [
            User(
                auth_provider="google",
                auth_subject=f"subject-{index}",
                email=f"learner{index}@example.test",
                full_name=f"Learner {index}",
            )
            for index in (1, 2)
        ]
        session.add_all(users)
        session.commit()
        user_ids = [user.user_id for user in users]
        private_conversation = Conversation(
            user_id=user_ids[1],
            title="Private thread",
            subject="physics",
            language="en",
            delivery_mode="text",
        )
        session.add(private_conversation)
        session.commit()
        private_id = private_conversation.conversation_id

    def override_get_db():
        with test_session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client, user_ids, private_id
    app.dependency_overrides.clear()
    Base.metadata.drop_all(test_engine)
    test_engine.dispose()


def auth_header(user_id):
    return {"Authorization": f"Bearer {issue_access_token(user_id)}"}


def test_health_liveness_is_public(client):
    test_client, _, _ = client
    assert test_client.get("/health/live").json() == {"status": "ok"}


def test_google_session_requires_provider_configuration(client):
    test_client, _, _ = client
    response = test_client.post(
        "/v1/auth/session",
        json={"credential": "a-valid-shaped-but-unverified-credential"},
    )
    assert response.status_code == 503
    assert response.json()["detail"] == "Google sign-in is not configured"


def test_preferences_require_auth_and_can_be_updated(client):
    test_client, user_ids, _ = client
    assert test_client.get("/v1/users/me/preferences").status_code == 401

    response = test_client.patch(
        "/v1/users/me/preferences",
        headers=auth_header(user_ids[0]),
        json={"preferred_lang": "hinglish", "academic_tier": "school_11_12"},
    )
    assert response.status_code == 200
    assert response.json()["preferred_lang"] == "hinglish"
    assert response.json()["academic_tier"] == "school_11_12"


def test_conversation_is_not_visible_to_another_user(client):
    test_client, user_ids, private_id = client
    response = test_client.get(
        f"/v1/conversations/{private_id}/messages",
        headers=auth_header(user_ids[0]),
    )
    assert response.status_code == 404


def test_user_only_lists_own_conversations(client):
    test_client, user_ids, _ = client
    response = test_client.get("/v1/conversations", headers=auth_header(user_ids[0]))
    assert response.status_code == 200
    assert response.json() == []


def test_create_conversation_and_explicitly_report_missing_ai_provider(client):
    test_client, user_ids, _ = client
    headers = auth_header(user_ids[0])
    created = test_client.post(
        "/v1/conversations",
        headers=headers,
        json={
            "subject": "physics",
            "topic": "projectile-motion",
            "title": "Projectile motion",
            "language": "en",
            "delivery_mode": "text",
        },
    )
    assert created.status_code == 201
    conversation_id = created.json()["conversation_id"]
    reply = test_client.post(
        f"/v1/conversations/{conversation_id}/messages",
        headers=headers,
        json={"content_text": "Can you help me understand this?"},
    )
    assert reply.status_code == 503
    assert reply.json()["detail"] == "AI tutor provider is not configured"


def test_invalid_preferences_are_rejected(client):
    test_client, user_ids, _ = client
    response = test_client.patch(
        "/v1/users/me/preferences",
        headers=auth_header(user_ids[0]),
        json={"preferred_lang": "klingon"},
    )
    assert response.status_code == 422
