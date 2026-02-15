"""
数据库会话管理
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings

settings = get_settings()

# 创建 PostgreSQL 数据库引擎
engine = create_engine(
    settings.DATABASE_URL,
    pool_size=10,              # 连接池大小
    max_overflow=20,           # 最大溢出连接数
    pool_pre_ping=True,        # 检测连接有效性
    pool_recycle=3600,         # 连接回收时间（秒）
    echo=False,                # 生产环境关闭 SQL 日志
)

# 创建会话工厂
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)
