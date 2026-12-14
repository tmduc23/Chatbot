"""bảng message_feedback: người đọc đánh giá câu trả lời Đúng / Sai

Revision ID: 0010
Revises: 0009

MỤC ĐÍCH (giai đoạn 1 của spec):
  - Mỗi câu trả lời (messages.role = 'assistant') giữ tối đa 1 đánh giá: UNIQUE(message_id), bấm lại = ghi đè.
  - reason chỉ có khi rating = 'down' (wrong_source | should_answer | wrong_answer | other).
  - scripts/export_feedback.py biến các đánh giá này thành bộ câu hỏi đánh giá lấy từ người dùng thật.
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0010"
down_revision: str | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "message_feedback",
        sa.Column("id", sa.Uuid, primary_key=True),
        sa.Column("message_id", sa.Uuid, sa.ForeignKey("messages.id", ondelete="CASCADE"), nullable=False),
        sa.Column("application_id", sa.String(50),
                  sa.ForeignKey("applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.Uuid, sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("rating", sa.String(10), nullable=False),
        sa.Column("reason", sa.String(30), nullable=True),
        sa.Column("comment", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("message_id", name="uq_message_feedback_message_id"),
        sa.CheckConstraint("rating IN ('up', 'down')", name="ck_message_feedback_rating"),
    )
    op.create_index("ix_message_feedback_application_id", "message_feedback", ["application_id"])


def downgrade() -> None:
    op.drop_index("ix_message_feedback_application_id", table_name="message_feedback")
    op.drop_table("message_feedback")
