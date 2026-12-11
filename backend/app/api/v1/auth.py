"""Route /api/v1/auth (Phase 12b): đăng nhập lấy token, xem "tôi là ai".

POST /register (tự đăng ký) chỉ mở khi REGISTRATION_ENABLED=true. Mỗi tài khoản mới tự có
1 bộ tài liệu riêng tư; giới hạn theo IP/giờ, tổng/ngày, và số file/dung lượng mỗi bộ.
"""
from fastapi import APIRouter, Depends

from app.api.deps import RateLimit, get_auth_service, get_principal
from app.core.config import Settings, get_settings
from app.core.security import MIN_PASSWORD_CHARS
from app.core.exceptions import AuthDisabledError, AuthenticationError
from app.schemas.auth import (
    AuthOptionsOut, LoginRequest, MembershipOut, MeOut, RegisterRequest, RegisterResponse, TokenResponse,
)
from app.services.auth_service import AuthService, Principal

router = APIRouter(prefix="/auth", tags=["auth"])


def _require_enabled(settings: Settings) -> None:
    if not settings.auth_enabled:
        raise AuthDisabledError("Authentication is disabled (AUTH_ENABLED=false)")


# Phase 12c: giới hạn số lần thử theo IP -> dò mật khẩu hàng triệu lần là không thể
@router.post("/login", response_model=TokenResponse, dependencies=[Depends(RateLimit("login"))])
def login(body: LoginRequest, auth: AuthService = Depends(get_auth_service),
          settings: Settings = Depends(get_settings)):
    _require_enabled(settings)
    result = auth.login(body.email, body.password)
    return TokenResponse(access_token=result.access_token, expires_in=result.expires_in)


@router.get("/options", response_model=AuthOptionsOut)
def options(settings: Settings = Depends(get_settings)):
    return AuthOptionsOut(
        auth_enabled=settings.auth_enabled,
        registration_enabled=settings.auth_enabled and settings.registration_enabled,
        max_documents=settings.user_max_documents, max_storage_mb=settings.user_max_storage_mb,
        max_upload_mb=settings.max_upload_mb, min_password_chars=MIN_PASSWORD_CHARS,
    )


@router.post("/register", response_model=RegisterResponse, status_code=201,
             dependencies=[Depends(RateLimit("register"))])
def register(body: RegisterRequest, auth: AuthService = Depends(get_auth_service),
             settings: Settings = Depends(get_settings)):
    _require_enabled(settings)
    name = body.name.strip() if body.name and body.name.strip() else None
    result = auth.register(body.email, body.password, name)
    return RegisterResponse(access_token=result.access_token, expires_in=result.expires_in,
                            application_id=result.application_id)


@router.get("/me", response_model=MeOut)
def me(principal: Principal = Depends(get_principal), settings: Settings = Depends(get_settings)):
    _require_enabled(settings)
    if principal.kind != "user":
        raise AuthenticationError("Login required")
    return MeOut(
        id=principal.user_id, email=principal.email, is_superadmin=principal.is_superadmin,
        memberships=[MembershipOut(application_id=a, role=r) for a, r in sorted(principal.roles.items())],
    )
