"""
核心配置模块
从环境变量加载所有敏感配置（数据库、JWT、Dify API Key 等）
"""
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """应用配置类"""
    
    # 应用基础配置
    PROJECT_NAME: str = "心理健康助手 API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # 数据库配置
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/mental_health"
    # 如果使用 MySQL: "mysql+pymysql://user:password@localhost:3306/mental_health"
    
    # JWT 配置
    SECRET_KEY: str = "YOUR_SECRET_KEY_CHANGE_THIS_IN_PRODUCTION"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 天
    
    # Dify API 配置
    DIFY_API_KEY: str = "YOUR_DIFY_API_KEY"
    DIFY_BASE_URL: str = "https://api.dify.ai"
    DIFY_TIMEOUT: int = 60  # 超时时间（秒）
    
    # CORS 配置（允许的前端域名）
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",  # Vite 默认端口
        "http://localhost:3000",
    ]
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """获取配置单例（缓存）"""
    return Settings()
