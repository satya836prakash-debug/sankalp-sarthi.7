from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.auth import (
    ACCESS_TOKEN_SECONDS,
    get_current_user,
    issue_access_token,
    verify_google_credential,
)
from app.config import settings
from app.database import engine, get_db
from app.models import Conversation, Message, TopicMastery, User
from app.schemas import (
    AuthSessionRequest,
    AuthSessionResponse,
    ConversationCreate,
    ConversationResponse,
    MasteryResponse,
    MessageCreate,
    MessageResponse,
    TutorTurnResponse,
    UserPreferences,
    UserPreferencesPatch,
)
from app.tutor import generate_tutor_reply


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.validate()
    yield
    engine.dispose()


app = FastAPI(
    title="Sankalp API",
    version="1.0.0",
    docs_url="/docs" if settings.environment != "production" else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.environment != "production" else None,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health/live", tags=["health"])
def liveness():
    return {"status": "ok"}


@app.get("/health/ready", tags=["health"])
def readiness(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}


@app.post(
    "/v1/auth/session",
    response_model=AuthSessionResponse,
    tags=["authentication"],
)
def create_auth_session(payload: AuthSessionRequest, db: Session = Depends(get_db)):
    claims = verify_google_credential(payload.credential)
    subject = claims["sub"]
    db.info["auth_subject"] = subject
    user = db.query(User).filter(User.auth_provider == "google", User.auth_subject == subject).one_or_none()
    if user is None:
        user = User(
            auth_provider="google",
            auth_subject=subject,
            email=claims["email"],
            full_name=(claims.get("name") or claims["email"])[:120],
        )
        db.add(user)
    else:
        user.email = claims["email"]
        user.full_name = (claims.get("name") or claims["email"])[:120]
    db.flush()
    user_id = user.user_id
    db.commit()
    return AuthSessionResponse(
        access_token=issue_access_token(user_id),
        expires_in=ACCESS_TOKEN_SECONDS,
        user_id=user_id,
    )


@app.get("/v1/users/me/preferences", response_model=UserPreferences, tags=["users"])
def get_preferences(current_user: User = Depends(get_current_user)):
    return current_user


@app.patch("/v1/users/me/preferences", response_model=UserPreferences, tags=["users"])
def patch_preferences(
    payload: UserPreferencesPatch,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@app.get("/v1/conversations", response_model=list[ConversationResponse], tags=["conversations"])
def list_conversations(
    subject: str | None = Query(default=None, max_length=32),
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Conversation).filter(Conversation.user_id == current_user.user_id)
    if subject:
        query = query.filter(Conversation.subject == subject)
    if search:
        query = query.filter(Conversation.title.ilike(f"%{search}%"))
    return query.order_by(Conversation.updated_at.desc()).offset(offset).limit(limit).all()


@app.post(
    "/v1/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["conversations"],
)
def create_conversation(
    payload: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversation = Conversation(user_id=current_user.user_id, **payload.model_dump())
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


def owned_conversation(db: Session, conversation_id: UUID, user_id: UUID) -> Conversation:
    conversation = (
        db.query(Conversation)
        .filter(
            Conversation.conversation_id == conversation_id,
            Conversation.user_id == user_id,
        )
        .one_or_none()
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@app.get(
    "/v1/conversations/{conversation_id}/messages",
    response_model=list[MessageResponse],
    tags=["messages"],
)
def list_messages(
    conversation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    owned_conversation(db, conversation_id, current_user.user_id)
    return (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc(), Message.message_id.asc())
        .all()
    )


@app.post(
    "/v1/conversations/{conversation_id}/messages",
    response_model=TutorTurnResponse,
    tags=["messages"],
)
async def create_message(
    conversation_id: UUID,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversation = owned_conversation(db, conversation_id, current_user.user_id)
    answer, token_count = await generate_tutor_reply(
        db,
        conversation_id,
        payload.content_text,
        language=conversation.language,
        academic_tier=current_user.academic_tier,
        explanation_depth=current_user.explanation_depth,
    )
    user_message = Message(
        conversation_id=conversation_id,
        role="user",
        content_text=payload.content_text,
        pedagogy_stage=payload.pedagogy_stage,
        explanation_mode=payload.explanation_mode,
    )
    assistant_message = Message(
        conversation_id=conversation_id,
        role="assistant",
        content_text=answer,
        spoken_text=answer,
        pedagogy_stage="concept",
        explanation_mode=payload.explanation_mode,
        token_count=token_count,
    )
    db.add_all([user_message, assistant_message])
    conversation.updated_at = func.now()
    db.commit()
    db.refresh(user_message)
    db.refresh(assistant_message)
    return TutorTurnResponse(user_message=user_message, assistant_message=assistant_message)


@app.get("/v1/users/me/mastery", response_model=list[MasteryResponse], tags=["users"])
def get_mastery(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == current_user.user_id)
        .order_by(TopicMastery.last_practiced.desc())
        .all()
    )
from datetime import datetime, timezone
from decimal import Decimal

@app.post("/v1/users/me/mastery/attempt", response_model=MasteryResponse, tags=["users"])
def record_practice_attempt(
    payload: PracticeAttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = (
        db.query(TopicMastery)
        .filter(
            TopicMastery.user_id == current_user.user_id,
            TopicMastery.subject == payload.subject,
            TopicMastery.topic_slug == payload.topic_slug,
        )
        .one_or_none()
    )
    delta = Decimal("0.08") if payload.correct else Decimal("-0.03")
    if row is None:
        initial = Decimal("0.60") if payload.correct else Decimal("0.20")
        row = TopicMastery(
            user_id=current_user.user_id,
            subject=payload.subject,
            topic_slug=payload.topic_slug,
            mastery_score=initial,
            attempts_count=1,
            last_practiced=datetime.now(timezone.utc),
        )
        db.add(row)
    else:
        next_score = max(Decimal("0.00"), min(Decimal("1.00"), row.mastery_score + delta))
        row.mastery_score = next_score
        row.attempts_count += 1
        row.last_practiced = datetime.now(timezone.utc)

    db.commit()
    db.refresh(row)
    return row


@app.get("/v1/users/me/report", response_model=StudyReportResponse, tags=["users"])
def get_study_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == current_user.user_id)
        .all()
    )
    grouped: dict[str, list[TopicMastery]] = {}
    for r in rows:
        grouped.setdefault(r.subject, []).append(r)

    subjects_report = []
    total_attempts = 0
    weighted_sum = Decimal("0")

    for subj, items in grouped.items():
        attempts = sum(i.attempts_count for i in items)
        avg_score = sum(i.mastery_score for i in items) / Decimal(len(items))
        total_attempts += attempts
        weighted_sum += avg_score * Decimal(len(items))
        subjects_report.append(
            SubjectReportItem(
                subject=subj,
                topics_count=len(items),
                total_attempts=attempts,
                avg_mastery=round(float(avg_score) * 100, 1),
            )
        )

    overall = round(float(weighted_sum / Decimal(len(rows))) * 100, 1) if rows else 0.0
    return StudyReportResponse(
        total_attempts=total_attempts,
        overall_mastery=overall,
        subjects=subjects_report,
    )

