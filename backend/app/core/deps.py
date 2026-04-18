"""
FastAPI 依赖注入
提供常用的依赖项：数据库会话、当前用户等
"""
from typing import Generator, Optional
from dataclasses import dataclass
from fastapi import Depends, HTTPException, status, Header, Query
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.core.security import decode_access_token
from app.models.user import User
from app.core.exceptions import ForbiddenError
from app.core.constants import ACCOUNT_STATUS_ACTIVE

# OAuth2 scheme（从 Authorization header 中提取 token）
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_db() -> Generator[Session, None, None]:
    """
    获取数据库会话
    使用完毕后自动关闭
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _validate_token_and_get_user(db: Session, payload: dict) -> Optional[User]:
    """
    公共 token 校验逻辑：解析 payload → 查用户 → 检查活跃 → 检查密码修改时间

    Returns:
        通过所有检查的 User 对象，否则 None
    """
    try:
        user_id = int(payload.get("sub"))
    except (TypeError, ValueError):
        return None

    user = db.query(User).filter(User.id == user_id).first()
    if user is None or not user.is_active or user.account_status != ACCOUNT_STATUS_ACTIVE:
        return None

    # 检查 token 是否在密码修改前签发（JWT 吊销机制）
    token_iat = payload.get("iat")
    if token_iat and user.password_changed_at:
        from datetime import timezone
        pwd_changed_ts = user.password_changed_at.replace(tzinfo=timezone.utc).timestamp()
        if token_iat < pwd_changed_ts:
            return None

    return user


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """
    从 JWT token 中获取当前用户
    
    Raises:
        HTTPException: 如果 token 无效或用户不存在
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无法验证凭证",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception
    
    user = _validate_token_and_get_user(db, payload)
    if user is None:
        raise credentials_exception

    return user


def require_roles(*allowed_roles: str):
    """
    角色权限依赖

    示例：
        current_user: User = Depends(require_roles("admin", "teacher"))
    """

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise ForbiddenError("权限不足")
        return current_user

    return _checker


def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    从 JWT token 中获取当前用户（可选认证）
    如果没有提供token或token无效，返回None而不抛出异常
    """
    if not authorization:
        return None
    
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != 'bearer':
        return None
    
    token = parts[1]
    
    try:
        payload = decode_access_token(token)
        if payload is None:
            return None
        return _validate_token_and_get_user(db, payload)
    except Exception:
        return None


@dataclass
class PaginationParams:
    """统一分页参数依赖"""
    limit: int
    offset: int


def get_pagination(
    limit: int = Query(20, ge=1, le=100, description="返回记录数量"),
    offset: int = Query(0, ge=0, description="分页偏移"),
) -> PaginationParams:
    return PaginationParams(limit=limit, offset=offset)
