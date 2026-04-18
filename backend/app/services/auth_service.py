"""
认证服务
处理用户注册、登录等业务逻辑
"""
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth import UserRegister, UserLogin
from app.core.security import hash_password, verify_password, create_access_token
from app.core.validators import validate_email, validate_password, validate_name, ValidationError
from app.core.exceptions import AuthenticationError, ForbiddenError, ConflictError
from app.core.constants import (
    ERR_EMAIL_OR_PASSWORD_WRONG,
    ERR_ACCOUNT_DISABLED,
    USER_ROLE_STUDENT,
    ACCOUNT_STATUS_ACTIVE,
)
from app.repositories.instances import user_crud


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
            ValidationError: 如果邮箱已存在或验证失败
        """
        # 验证邮箱格式、密码强度和昵称合法性
        validate_email(user_data.email)
        validate_password(user_data.password)
        if user_data.name:
            validate_name(user_data.name)
        
        # 检查邮箱是否已存在
        existing_user = db.query(User).filter(User.email == user_data.email).first()
        if existing_user:
            raise ConflictError("该邮箱已被注册")
        
        # 创建新用户
        user_dict = {
            'email': user_data.email,
            'password_hash': hash_password(user_data.password),
            'name': user_data.name,
            'role': USER_ROLE_STUDENT,
            'is_active': True,
            'account_status': ACCOUNT_STATUS_ACTIVE,
            'must_reset_password': False,
        }
        
        new_user = user_crud.create(db, obj_in=user_dict)
        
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
            AuthenticationError: 如果邮箱或密码错误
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
            AuthenticationError: 如果邮箱或密码错误
            ForbiddenError: 如果账户已被禁用
        """
        # 查找用户
        user = db.query(User).filter(User.email == email).first()
        
        if not user:
            raise AuthenticationError(ERR_EMAIL_OR_PASSWORD_WRONG)
        
        # 验证密码
        if not verify_password(password, user.password_hash):
            raise AuthenticationError(ERR_EMAIL_OR_PASSWORD_WRONG)
        
        # 检查账户状态
        if not user.is_active or user.account_status != ACCOUNT_STATUS_ACTIVE:
            raise ForbiddenError(ERR_ACCOUNT_DISABLED)
        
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
        token_data = {"sub": str(user.id), "role": user.role}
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
        update_dict = {}
        if update_data.name is not None:
            validate_name(update_data.name)
            update_dict['name'] = update_data.name
        
        if update_dict:
            user = user_crud.update(db, db_obj=user, obj_in=update_dict)
        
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
            ValidationError: 如果旧密码错误或新密码不符合要求
        """
        # 验证旧密码
        if not verify_password(password_data.old_password, user.password_hash):
            raise AuthenticationError("旧密码错误")
        
        # 验证新密码强度
        validate_password(password_data.new_password)
        
        # 更新密码并记录修改时间（使旧 token 全部失效）
        # 注意：截断微秒，与 JWT iat（整秒）保持一致，避免时序竞争
        from datetime import datetime, timezone
        user.password_hash = hash_password(password_data.new_password)
        user.password_changed_at = datetime.now(timezone.utc).replace(microsecond=0)
        db.commit()
        db.refresh(user)
