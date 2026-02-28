"""
FastAPI 依赖注入
提供常用的依赖项：数据库会话、当前用户等
"""
from typing import Generator, Optional
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.core.security import decode_access_token
from app.models.user import User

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


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """
    从 JWT token 中获取当前用户
    
    Args:
        token: JWT token（自动从 Authorization header 提取）
        db: 数据库会话
    
    Returns:
        User 模型实例
    
    Raises:
        HTTPException: 如果 token 无效或用户不存在
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无法验证凭证",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # 解码 token
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception
    
    # 安全地将 sub 转换为整数（防止 ValueError → 500）
    try:
        user_id = int(payload.get("sub"))
    except (TypeError, ValueError):
        raise credentials_exception
    
    # 查询用户
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
    
    # 检查 token 是否在密码修改前签发（JWT 吊销机制）
    token_iat = payload.get("iat")
    if token_iat and user.password_changed_at:
        from datetime import timezone
        pwd_changed_ts = user.password_changed_at.replace(tzinfo=timezone.utc).timestamp()
        if token_iat < pwd_changed_ts:
            raise credentials_exception
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="用户账户已被禁用"
        )
    
    return user


def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    从 JWT token 中获取当前用户（可选认证）
    如果没有提供token或token无效，返回None而不抛出异常
    
    Args:
        authorization: Authorization header (可选)
        db: 数据库会话
    
    Returns:
        User 模型实例或None
    """
    if not authorization:
        return None
    
    # 提取Bearer token
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != 'bearer':
        return None
    
    token = parts[1]
    
    try:
        payload = decode_access_token(token)
        if payload is None:
            return None
        
        user_id: Optional[int] = payload.get("sub")
        if user_id is None:
            return None
        
        user = db.query(User).filter(User.id == int(user_id)).first()
        
        if not user or not user.is_active:
            return None
        
        return user
    except:
        return None
