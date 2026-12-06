"""
Security utilities — password hashing with bcrypt and JWT token generation
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Optional, Union

import bcrypt
from jose import JWTError, jwt

try:
    from app.core.config import settings
except ImportError:
    from core.config import settings


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Kiểm tra mật khẩu thô với hash bcrypt trong database"""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8")
        )
    except Exception:
        return False


def get_password_hash(password: str) -> str:
    """Tạo hash bcrypt từ mật khẩu thô"""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def create_access_token(data: dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Tạo JWT access token có thời hạn"""
    import uuid as _uuid
    to_encode = data.copy()
    # Nhung jti (JWT ID) de kiem soat phien don (Single Active Session)
    if "jti" not in to_encode:
        to_encode["jti"] = str(_uuid.uuid4())
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> Optional[dict[str, Any]]:
    """Giải mã và kiểm tra JWT access token"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        return None


AUTH_COOKIE_NAME = "aegis_access_token"


def set_auth_cookie(response: Any, token: str, request: Any = None) -> None:
    """Lưu JWT access token vào HttpOnly cookie chống XSS đánh cắp token."""
    is_https = False
    if request is not None:
        try:
            proto = request.headers.get("x-forwarded-proto") or request.url.scheme
            is_https = str(proto).lower() == "https"
        except Exception:
            is_https = False
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=is_https,
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


def clear_auth_cookie(response: Any) -> None:
    """Xóa HttpOnly auth cookie khi đăng xuất hoặc bị đá phiên."""
    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        path="/",
        samesite="lax",
    )
