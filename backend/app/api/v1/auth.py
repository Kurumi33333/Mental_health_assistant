"""
认证相关 API 路由
包括：注册、登录、获取当前用户信息
"""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.auth import UserRegister, Token
from app.schemas.user import UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["认证"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):
    """
    用户注册
    
    - **email**: 邮箱地址（必须唯一）
    - **password**: 密码（至少 6 位）
    - **name**: 用户昵称（可选）
    """
    user = AuthService.register_user(db, user_data)
    return user


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    """
    用户登录（OAuth2 标准格式）
    
    - **username**: 邮箱地址（使用 username 字段传递）
    - **password**: 密码（至少 6 位）
    
    返回 JWT 访问令牌，兼容 Swagger Authorize 按钮
    """
    # 验证密码长度
    if len(form_data.password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="密码长度至少为 6 位"
        )
    
    # 验证用户（username 字段存储的是 email）
    user = AuthService.authenticate_user_by_email(
        db, 
        email=form_data.username, 
        password=form_data.password
    )
    
    # 生成 token
    access_token = AuthService.create_user_token(user)
    
    return Token(access_token=access_token, token_type="bearer")


@router.get("/me", response_model=UserResponse)
def get_current_user_info(
    current_user: User = Depends(get_current_user)
):
    """
    获取当前用户信息
    
    需要在 Header 中携带 JWT token：
    Authorization: Bearer <token>
    """
    return current_user
