"""
认证服务
处理用户注册、登录等业务逻辑
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.user import User
from app.schemas.auth import UserRegister, UserLogin
from app.core.security import hash_password, verify_password, create_access_token
from app.core.validators import validate_password_strength, validate_email
from app.services.repository import get_by_id, create, update, delete


class AuthService:
    """认证服务类"""
    
    @staticmethod
    def register_user(db: Session, user_data: UserRegister) -> User:
        """
        注册新用户
        
        Args:
            db: 数据库会话
            user_data: 用户注册数据
        
        Returns:
            创建的用户对象
        
        Raises:
            HTTPException: 如果邮箱已存在或密码不符合要求
        """
        # 验证邮箱格式
        validate_email(user_data.email)
        
        # 验证密码强度
        validate_password_strength(user_data.password)
        
        # 检查邮箱是否已存在
        existing_user = db.query(User).filter(User.email == user_data.email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该邮箱已被注册"
            )
        
        # 创建新用户
        new_user = User(
            email=user_data.email,
            password_hash=hash_password(user_data.password),
            name=user_data.name,
            is_active=True
        )
        
        # 替换重复的数据库操作逻辑，使用通用方法
        create(db=db, model=User, obj_in=new_user)
        
        return new_user
    
    @staticmethod
    def authenticate_user(db: Session, login_data: UserLogin) -> User:
        """
        验证用户登录（使用 UserLogin schema）
        
        Args:
            db: 数据库会话
            login_data: 登录数据
        
        Returns:
            验证通过的用户对象
        
        Raises:
            HTTPException: 如果邮箱或密码错误
        """
        return AuthService.authenticate_user_by_email(
            db, 
            email=login_data.email, 
            password=login_data.password
        )
    
    @staticmethod
    def authenticate_user_by_email(db: Session, email: str, password: str) -> User:
        """
        通过邮箱和密码验证用户
        
        Args:
            db: 数据库会话
            email: 用户邮箱
            password: 用户密码
        
        Returns:
            验证通过的用户对象
        
        Raises:
            HTTPException: 如果邮箱或密码错误
        """
        # 查找用户
        user = db.query(User).filter(User.email == email).first()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="邮箱或密码错误",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # 验证密码
        if not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="邮箱或密码错误",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # 检查账户状态
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="账户已被禁用"
            )
        
        return user
    
    @staticmethod
    def create_user_token(user: User) -> str:
        """
        为用户创建 JWT token
        
        Args:
            user: 用户对象
        
        Returns:
            JWT token 字符串
        """
        token_data = {"sub": str(user.id)}
        return create_access_token(token_data)
    
    @staticmethod
    def update_user_profile(db: Session, user: User, update_data) -> User:
        """
        更新用户资料
        
        Args:
            db: 数据库会话
            user: 当前用户对象
            update_data: 更新数据（UserUpdate schema）
        
        Returns:
            更新后的用户对象
        """
        # 只更新提供的字段
        if update_data.name is not None:
            user.name = update_data.name
        
        db.commit()
        db.refresh(user)
        return user
    
    @staticmethod
    def change_password(db: Session, user: User, password_data) -> None:
        """
        修改用户密码
        
        Args:
            db: 数据库会话
            user: 当前用户对象
            password_data: 密码数据（PasswordChange schema）
        
        Raises:
            HTTPException: 如果旧密码错误或新密码不符合要求
        """
        from app.core.validators import validate_password_strength
        
        # 验证旧密码
        if not verify_password(password_data.old_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="旧密码错误"
            )
        
        # 验证新密码强度
        validate_password_strength(password_data.new_password)
        
        # 更新密码
        user.password_hash = hash_password(password_data.new_password)
        db.commit()
