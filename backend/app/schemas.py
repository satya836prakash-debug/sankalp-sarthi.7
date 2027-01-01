from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


Language = Literal["en", "hi", "hinglish", "bho", "mr", "pa", "bn"]
DeliveryMode = Literal["text", "voice_live", "hybrid"]
Subject = Literal[
    "physics", "math", "chemistry", "biology", "cs", "engineering", "earth_environment"
]


class AuthSessionRequest(BaseModel):
    credential: str = Field(min_length=20, max_length=8192)


class AuthSessionResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    user_id: UUID


class UserPreferences(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    preferred_lang: Language
    preferred_mode: DeliveryMode
    education_level: str | None
    academic_tier: str | None
    board_or_program: str | None
    exam_goal: str | None
    explanation_depth: Literal["intuition", "balanced", "rigorous"]
    onboarding_step: int
    onboarding_done: bool


class UserPreferencesPatch(BaseModel):
    preferred_lang: Language = "en"
    preferred_mode: DeliveryMode = "text"
    education_level: str | None = Field(default=None, max_length=64)
    academic_tier: str | None = Field(default=None, max_length=32)
    board_or_program: str | None = Field(default=None, max_length=64)
    exam_goal: str | None = Field(default=None, max_length=64)
    explanation_depth: Literal["intuition", "balanced", "rigorous"] = "balanced"
    onboarding_step: int = Field(default=1, ge=1, le=5)
    onboarding_done: bool = False


class ConversationCreate(BaseModel):
    subject: Subject | None = None
    topic: str | None = Field(default=None, max_length=128)
    title: str = Field(min_length=1, max_length=200)
    language: Language
    delivery_mode: DeliveryMode = "text"


class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    conversation_id: UUID
    subject: str | None
    topic: str | None
    title: str
    language: str
    delivery_mode: str
    summary: str | None
    is_pinned: bool
    created_at: datetime
    updated_at: datetime


class MessageCreate(BaseModel):
    content_text: str = Field(min_length=1, max_length=12000)
    pedagogy_stage: str | None = Field(default=None, max_length=32)
    explanation_mode: str | None = Field(default=None, max_length=32)


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    message_id: UUID
    conversation_id: UUID
    role: str
    content_text: str
    spoken_text: str | None
    visual_payload: dict | list | None
    pedagogy_stage: str | None
    explanation_mode: str | None
    created_at: datetime


class TutorTurnResponse(BaseModel):
    user_message: MessageResponse
    assistant_message: MessageResponse


class MasteryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    subject: str
    topic_slug: str
    mastery_score: Decimal
    attempts_count: int
    last_practiced: datetime

class PracticeAttemptCreate(BaseModel):
    subject: Subject
    topic_slug: str = Field(min_length=1, max_length=128)
    correct: bool
    minutes_spent: int = Field(default=1, ge=1, le=300)


class SubjectReportItem(BaseModel):
    subject: str
    topics_count: int
    total_attempts: int
    avg_mastery: float


class StudyReportResponse(BaseModel):
    total_attempts: int
    overall_mastery: float
    subjects: list[SubjectReportItem]


class StudyReminderCreate(BaseModel):
    subject: Subject
    topic: str = Field(min_length=1, max_length=128)
    remind_at_hhmm: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    enabled: bool = True
