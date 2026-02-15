"""
通用CRUD服务基类
解决数据库操作重复问题的成熟方案
基于泛型和SQLAlchemy的最佳实践
"""
from typing import Generic, TypeVar, Type, Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import and_
from fastapi import HTTPException, status
from pydantic import BaseModel

from app.db.base import Base

# 泛型类型
ModelType = TypeVar("ModelType", bound=Base)  # type: ignore[misc]
CreateSchemaType = TypeVar("CreateSchemaType", bound=BaseModel)  # type: ignore[misc]
UpdateSchemaType = TypeVar("UpdateSchemaType", bound=BaseModel)  # type: ignore[misc]


class CRUDBase(Generic[ModelType, CreateSchemaType, UpdateSchemaType]):
    """
    通用CRUD操作基类
    
    使用示例：
        user_crud = CRUDBase(User)
        user = user_crud.get(db, id=1)
        user = user_crud.get_or_404(db, id=1)
        user = user_crud.get_by_user(db, id=1, user_id=current_user.id)
    """
    
    def __init__(self, model: Type[ModelType]):
        """
        初始化CRUD对象
        
        Args:
            model: SQLAlchemy模型类
        """
        self.model = model
    
    def _apply_filters(self, query, filters: Dict[str, Any]):
        """
        应用过滤条件到查询
        
        Args:
            query: SQLAlchemy查询对象
            filters: 过滤条件字典
        
        Returns:
            应用过滤后的查询对象
        """
        for key, value in filters.items():
            # 处理带操作符的字段名
            if '__' in key:
                field_name, operator = key.rsplit('__', 1)
                
                if not hasattr(self.model, field_name):
                    continue
                
                field = getattr(self.model, field_name)
                
                if operator == 'in':
                    query = query.filter(field.in_(value))
                elif operator == 'gte':
                    query = query.filter(field >= value)
                elif operator == 'lte':
                    query = query.filter(field <= value)
                elif operator == 'gt':
                    query = query.filter(field > value)
                elif operator == 'lt':
                    query = query.filter(field < value)
                elif operator == 'ne':
                    query = query.filter(field != value)
            else:
                # 处理简单字段
                if not hasattr(self.model, key):
                    continue
                
                field = getattr(self.model, key)
                
                # 如果值是列表，使用IN查询
                if isinstance(value, list):
                    query = query.filter(field.in_(value))
                else:
                    query = query.filter(field == value)
        
        return query
    
    def get(
        self, 
        db: Session, 
        id: int
    ) -> Optional[ModelType]:
        """
        根据ID获取单个对象
        
        Args:
            db: 数据库会话
            id: 对象ID
        
        Returns:
            模型对象或None
        """
        return db.query(self.model).filter(self.model.id == id).first()
    
    def get_or_404(
        self, 
        db: Session, 
        id: int,
        detail: str = None
    ) -> ModelType:
        """
        根据ID获取对象，不存在则抛出404异常
        
        Args:
            db: 数据库会话
            id: 对象ID
            detail: 自定义错误信息
        
        Returns:
            模型对象
        
        Raises:
            HTTPException: 404错误
        """
        obj = self.get(db, id)
        if not obj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=detail or f"{self.model.__name__}不存在"
            )
        return obj
    
    def get_by_user(
        self,
        db: Session,
        id: int,
        user_id: int
    ) -> Optional[ModelType]:
        """
        获取属于特定用户的对象
        
        Args:
            db: 数据库会话
            id: 对象ID
            user_id: 用户ID
        
        Returns:
            模型对象或None
        """
        return db.query(self.model).filter(
            and_(
                self.model.id == id,
                self.model.user_id == user_id
            )
        ).first()
    
    def get_by_user_or_404(
        self,
        db: Session,
        id: int,
        user_id: int,
        detail: str = None
    ) -> ModelType:
        """
        获取属于特定用户的对象，不存在则抛出404异常
        
        Args:
            db: 数据库会话
            id: 对象ID
            user_id: 用户ID
            detail: 自定义错误信息
        
        Returns:
            模型对象
        
        Raises:
            HTTPException: 404错误
        """
        obj = self.get_by_user(db, id, user_id)
        if not obj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=detail or f"{self.model.__name__}不存在或无权访问"
            )
        return obj
    
    def get_multi(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        filters: Dict[str, Any] = None,
        order_by = None
    ) -> List[ModelType]:
        """
        获取多个对象
        
        Args:
            db: 数据库会话
            skip: 跳过数量
            limit: 限制数量
            filters: 过滤条件字典，支持:
                - 简单相等: {'name': 'value'}
                - IN查询: {'id__in': [1,2,3]} 或 {'id': [1,2,3]}
                - 大于等于: {'age__gte': 18}
                - 小于等于: {'age__lte': 65}
                - 大于: {'age__gt': 18}
                - 小于: {'age__lt': 65}
            order_by: 排序字段
        
        Returns:
            模型对象列表
        """
        query = db.query(self.model)
        
        if filters:
            query = self._apply_filters(query, filters)
        
        if order_by is not None:
            query = query.order_by(order_by)
        
        return query.offset(skip).limit(limit).all()
    
    def get_multi_by_user(
        self,
        db: Session,
        user_id: int,
        *,
        skip: int = 0,
        limit: int = 100,
        offset: int = 0,  # 添加 offset 别名
        filters: Dict[str, Any] = None,
        order_by = None
    ) -> List[ModelType]:
        """
        获取属于特定用户的多个对象
        
        Args:
            db: 数据库会话
            user_id: 用户ID
            skip: 跳过数量（过时，使用 offset）
            limit: 限制数量
            offset: 分页偏移（优先使用）
            filters: 额外过滤条件字典（同get_multi）
            order_by: 排序字段
        
        Returns:
            模型对象列表
        """
        query = db.query(self.model).filter(self.model.user_id == user_id)
        
        if filters:
            query = self._apply_filters(query, filters)
        
        if order_by is not None:
            query = query.order_by(order_by)
        
        # 优先使用 offset，如果没有则使用 skip
        actual_offset = offset if offset > 0 else skip
        return query.offset(actual_offset).limit(limit).all()
    
    def create(
        self,
        db: Session,
        *,
        obj_in: CreateSchemaType,
        commit: bool = True
    ) -> ModelType:
        """
        创建新对象
        
        Args:
            db: 数据库会话
            obj_in: Pydantic创建模式或字典
            commit: 是否立即提交
        
        Returns:
            创建的模型对象
        """
        # 处理不同类型的输入
        if isinstance(obj_in, dict):
            obj_in_data = obj_in
        elif hasattr(obj_in, 'model_dump'):
            obj_in_data = obj_in.model_dump()
        elif hasattr(obj_in, 'dict'):
            obj_in_data = obj_in.dict()
        else:
            obj_in_data = obj_in
            
        db_obj = self.model(**obj_in_data)
        db.add(db_obj)
        
        if commit:
            db.commit()
            db.refresh(db_obj)
        
        return db_obj
    
    def create_with_user(
        self,
        db: Session,
        *,
        obj_in: CreateSchemaType | Dict[str, Any],
        user_id: int,
        commit: bool = True,
        **extra_fields
    ) -> ModelType:
        """
        创建属于特定用户的对象
        
        Args:
            db: 数据库会话
            obj_in: Pydantic创建模式或字典
            user_id: 用户ID
            commit: 是否立即提交
            **extra_fields: 额外字段（如template_id等）
        
        Returns:
            创建的模型对象
        """
        if isinstance(obj_in, dict):
            obj_in_data = obj_in.copy()
        else:
            obj_in_data = obj_in.model_dump() if hasattr(obj_in, 'model_dump') else obj_in.dict()
        
        obj_in_data['user_id'] = user_id
        obj_in_data.update(extra_fields)
        
        db_obj = self.model(**obj_in_data)
        db.add(db_obj)
        
        if commit:
            db.commit()
            db.refresh(db_obj)
        
        return db_obj
    
    def update(
        self,
        db: Session,
        *,
        db_obj: ModelType,
        obj_in: UpdateSchemaType | Dict[str, Any],
        commit: bool = True
    ) -> ModelType:
        """
        更新对象
        
        Args:
            db: 数据库会话
            db_obj: 数据库对象
            obj_in: Pydantic更新模式或字典
            commit: 是否立即提交
        
        Returns:
            更新后的模型对象
        """
        obj_data = obj_in if isinstance(obj_in, dict) else (
            obj_in.model_dump(exclude_unset=True) 
            if hasattr(obj_in, 'model_dump') 
            else obj_in.dict(exclude_unset=True)
        )
        
        for field, value in obj_data.items():
            if hasattr(db_obj, field):
                setattr(db_obj, field, value)
        
        db.add(db_obj)
        
        if commit:
            db.commit()
            db.refresh(db_obj)
        
        return db_obj
    
    def delete(
        self,
        db: Session,
        *,
        id: int,
        commit: bool = True
    ) -> ModelType:
        """
        删除对象
        
        Args:
            db: 数据库会话
            id: 对象ID
            commit: 是否立即提交
        
        Returns:
            被删除的对象
        """
        obj = self.get_or_404(db, id)
        db.delete(obj)
        
        if commit:
            db.commit()
        
        return obj
    
    def delete_by_user(
        self,
        db: Session,
        *,
        id: int,
        user_id: int,
        commit: bool = True
    ) -> ModelType:
        """
        删除属于特定用户的对象
        
        Args:
            db: 数据库会话
            id: 对象ID
            user_id: 用户ID
            commit: 是否立即提交
        
        Returns:
            被删除的对象
        """
        obj = self.get_by_user_or_404(db, id, user_id)
        db.delete(obj)
        
        if commit:
            db.commit()
        
        return obj
    
    def exists(
        self,
        db: Session,
        id: int
    ) -> bool:
        """
        检查对象是否存在
        
        Args:
            db: 数据库会话
            id: 对象ID
        
        Returns:
            是否存在
        """
        return db.query(self.model).filter(self.model.id == id).first() is not None
    
    def count(
        self,
        db: Session,
        filters: Dict[str, Any] = None
    ) -> int:
        """
        统计对象数量
        
        Args:
            db: 数据库会话
            filters: 过滤条件
        
        Returns:
            对象数量
        """
        query = db.query(self.model)
        
        if filters:
            query = self._apply_filters(query, filters)
        
        return query.count()
