"""
数据库初始化脚本
用于开发环境快速创建表（生产环境建议使用 Alembic）
"""
from app.db.session import engine
from app.models import Base, User, Conversation, Message

def init_db():
    """创建所有表"""
    print("创建数据库表...")
    Base.metadata.create_all(bind=engine)
    print("✅ 数据库表创建完成！")

if __name__ == "__main__":
    init_db()
