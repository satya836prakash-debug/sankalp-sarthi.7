"""Create learner data tables and row-level security policies.

Revision ID: 0001_initial
Revises:
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("auth_provider", sa.String(32), nullable=False),
        sa.Column("auth_subject", sa.String(255), nullable=False, unique=True),
        sa.Column("email", sa.String(255), unique=True),
        sa.Column("full_name", sa.String(120), nullable=False),
        sa.Column("education_level", sa.String(64)),
        sa.Column("preferred_lang", sa.String(16), nullable=False, server_default="en"),
        sa.Column("preferred_mode", sa.String(16), nullable=False, server_default="text"),
        sa.Column("academic_tier", sa.String(32)),
        sa.Column("board_or_program", sa.String(64)),
        sa.Column("exam_goal", sa.String(64)),
        sa.Column("explanation_depth", sa.String(32), nullable=False, server_default="balanced"),
        sa.Column("onboarding_step", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("onboarding_done", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column(
            "last_active_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_table(
        "conversations",
        sa.Column("conversation_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("subject", sa.String(32)),
        sa.Column("topic", sa.String(128)),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("language", sa.String(16), nullable=False),
        sa.Column("delivery_mode", sa.String(16), nullable=False),
        sa.Column("summary", sa.Text()),
        sa.Column("is_pinned", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "idx_conversations_user_updated",
        "conversations",
        ["user_id", "updated_at"],
    )
    op.create_table(
        "messages",
        sa.Column("message_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "conversation_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("conversations.conversation_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("role", sa.String(16), nullable=False),
        sa.Column("content_text", sa.Text(), nullable=False),
        sa.Column("spoken_text", sa.Text()),
        sa.Column("visual_payload", postgresql.JSONB()),
        sa.Column("media_urls", postgresql.JSONB()),
        sa.Column("pedagogy_stage", sa.String(32)),
        sa.Column("explanation_mode", sa.String(32)),
        sa.Column("token_count", sa.Integer()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "idx_messages_convo_created",
        "messages",
        ["conversation_id", "created_at", "message_id"],
    )
    op.create_table(
        "topic_mastery",
        sa.Column("mastery_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("subject", sa.String(32), nullable=False),
        sa.Column("topic_slug", sa.String(128), nullable=False),
        sa.Column("mastery_score", sa.Numeric(4, 2), nullable=False, server_default="0"),
        sa.Column("attempts_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("last_practiced", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "subject", "topic_slug", name="uq_topic_mastery_user_subject_topic"),
        sa.CheckConstraint("mastery_score >= 0 AND mastery_score <= 1", name="ck_mastery_score_range"),
    )

    for table in ("users", "conversations", "messages", "topic_mastery"):
        op.execute(f'ALTER TABLE {table} ENABLE ROW LEVEL SECURITY')
        op.execute(f'ALTER TABLE {table} FORCE ROW LEVEL SECURITY')

    op.execute(
        """
        CREATE POLICY users_self_or_auth_bootstrap ON users
        USING (
          user_id::text = NULLIF(current_setting('app.user_id', true), '')
          OR auth_subject = NULLIF(current_setting('app.auth_subject', true), '')
        )
        WITH CHECK (
          user_id::text = NULLIF(current_setting('app.user_id', true), '')
          OR auth_subject = NULLIF(current_setting('app.auth_subject', true), '')
        )
        """
    )
    op.execute(
        """
        CREATE POLICY conversations_self ON conversations
        USING (user_id::text = NULLIF(current_setting('app.user_id', true), ''))
        WITH CHECK (user_id::text = NULLIF(current_setting('app.user_id', true), ''))
        """
    )
    op.execute(
        """
        CREATE POLICY messages_self ON messages
        USING (
          EXISTS (
            SELECT 1 FROM conversations
            WHERE conversations.conversation_id = messages.conversation_id
              AND conversations.user_id::text = NULLIF(current_setting('app.user_id', true), '')
          )
        )
        WITH CHECK (
          EXISTS (
            SELECT 1 FROM conversations
            WHERE conversations.conversation_id = messages.conversation_id
              AND conversations.user_id::text = NULLIF(current_setting('app.user_id', true), '')
          )
        )
        """
    )
    op.execute(
        """
        CREATE POLICY topic_mastery_self ON topic_mastery
        USING (user_id::text = NULLIF(current_setting('app.user_id', true), ''))
        WITH CHECK (user_id::text = NULLIF(current_setting('app.user_id', true), ''))
        """
    )


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS topic_mastery_self ON topic_mastery")
    op.execute("DROP POLICY IF EXISTS messages_self ON messages")
    op.execute("DROP POLICY IF EXISTS conversations_self ON conversations")
    op.execute("DROP POLICY IF EXISTS users_self_or_auth_bootstrap ON users")
    op.drop_table("topic_mastery")
    op.drop_index("idx_messages_convo_created", table_name="messages")
    op.drop_table("messages")
    op.drop_index("idx_conversations_user_updated", table_name="conversations")
    op.drop_table("conversations")
    op.drop_table("users")
