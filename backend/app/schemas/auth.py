"""Pydantic schema cho /api/v1/auth (Phase 12b)."""
import uuid

from pydantic import BaseModel, Field

# Đủ để chặn rác (thiếu @, có khoảng trắng); xác minh thật cần gửi mail, chưa làm
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320, examples=["duc@example.com"])
    # max_length: chặn gửi mật khẩu 10 MB để bắt server chạy scrypt trên chuỗi khổng lồ
    password: str = Field(min_length=1, max_length=200)


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320, pattern=EMAIL_PATTERN, examples=["duc@example.com"])
    password: str = Field(min_length=1, max_length=200)
    name: str | None = Field(default=None, max_length=200)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int   # giây


class MembershipOut(BaseModel):
    application_id: str
    role: str


class MeOut(BaseModel):
    id: uuid.UUID
    email: str
    is_superadmin: bool
    memberships: list[MembershipOut]


class RegisterResponse(TokenResponse):
    application_id: str   # bộ tài liệu riêng của người vừa đăng ký


class AuthOptionsOut(BaseModel):
    """Frontend hỏi trước khi vẽ form: có cho tự đăng ký không, giới hạn mỗi bộ là bao nhiêu."""
    auth_enabled: bool
    registration_enabled: bool
    max_documents: int
    max_storage_mb: int
    max_upload_mb: int
    min_password_chars: int
