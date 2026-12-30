import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Message


async def generate_tutor_reply(
    db: Session,
    conversation_id,
    content: str,
    *,
    language: str,
    academic_tier: str | None,
    explanation_depth: str,
) -> tuple[str, int | None]:
    if not settings.tutor_base_url or not settings.tutor_api_key or not settings.tutor_model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI tutor provider is not configured",
        )

    history = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.desc())
        .limit(12)
        .all()
    )
    messages = [
        {
            "role": "system",
            "content": (
                "You are Sankalp, a warm STEM tutor. Teach through short Socratic steps, "
                "preserve precise STEM terms, and do not dump a homework answer before "
                "guiding the learner. Ask one clear follow-up question. "
                f"Respond in language code {language}; learner track: "
                f"{academic_tier or 'not set'}; explanation depth: {explanation_depth}. "
                "For voice-oriented turns, keep the spoken response concise."
            ),
        }
    ]
    messages.extend(
        {"role": item.role, "content": item.content_text}
        for item in reversed(history)
        if item.role in {"user", "assistant"}
    )
    messages.append({"role": "user", "content": content})
    endpoint = settings.tutor_base_url.rstrip("/") + "/chat/completions"
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=5.0)) as client:
            response = await client.post(
                endpoint,
                headers={"Authorization": f"Bearer {settings.tutor_api_key}"},
                json={"model": settings.tutor_model, "messages": messages, "stream": False},
            )
            response.raise_for_status()
            payload = response.json()
            answer = payload["choices"][0]["message"]["content"]
            if not isinstance(answer, str) or not answer.strip():
                raise ValueError("Tutor provider returned an empty response")
            token_count = payload.get("usage", {}).get("completion_tokens")
            return answer.strip(), token_count if isinstance(token_count, int) else None
    except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI tutor provider failed to return a usable response",
        ) from exc
