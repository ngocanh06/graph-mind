"""Auth dependencies for Module 6 admin APIs."""
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_access_token
from app.db.postgres.database import get_db
from app.db.postgres.models.user import User
from app.modules.m6_admin_security.rbac import ADMIN_ONLY_DETAIL, is_system_admin
from app.modules.m6_admin_security.session_service import get_active_jti, assert_jti_active

_bearer = HTTPBearer(auto_error=True)


async def get_admin_user(
    creds: HTTPAuthorizationCredentials = Depends(_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_access_token(creds.credentials)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token không hợp lệ hoặc đã hết hạn.")
    try:
        uid = uuid.UUID(payload["sub"])
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token không hợp lệ hoặc đã hết hạn.")

    result = await db.execute(select(User).where(User.user_id == uid))
    actor = result.scalar_one_or_none()
    if not actor or actor.deleted_at is not None or not actor.is_active or getattr(actor, "status", "active") == "locked":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Tài khoản đã bị khóa, liên hệ quản trị viên")
    token_jti = payload.get("jti")
    if token_jti:
        stored_jti = await get_active_jti(db, uid)
        assert_jti_active(stored_jti, token_jti)
    if not is_system_admin(actor):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ADMIN_ONLY_DETAIL)
    return actor
