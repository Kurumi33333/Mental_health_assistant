"""
认证相关 API 路由
包括：注册、登录、获取当前用户信息
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.auth import UserRegister, Token
from app.schemas.user import UserResponse
from app.services.auth_service import AuthService


router = APIRouter(prefix="/auth", tags=["认证"])

# 初始化速率限制器
limiter = Limiter(key_func=get_remote_address)


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")  # 每分钟最多5次注册
async def register(
    request: Request,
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
@limiter.limit("10/minute")  # 每分钟最多10次登录尝试
async def login(
    request: Request,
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


@router.patch("/me", response_model=UserResponse)
async def update_profile(
    user_data: 'UserUpdate',
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    更新用户资料
    
    - **name**: 用户昵称（可选）
    """
    from app.schemas.user import UserUpdate
    from app.services.auth_service import AuthService
    
    updated_user = AuthService.update_user_profile(db, current_user, user_data)
    return updated_user


@router.post("/change-password", status_code=status.HTTP_200_OK)
@limiter.limit("5/minute")  # 防止暴力修改
async def change_password(
    request: Request,
    password_data: 'PasswordChange',
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    修改密码
    
    - **old_password**: 旧密码
    - **new_password**: 新密码
    """
    from app.schemas.user import PasswordChange
    from app.services.auth_service import AuthService
    
    AuthService.change_password(db, current_user, password_data)
    return {"message": "密码修改成功"}
