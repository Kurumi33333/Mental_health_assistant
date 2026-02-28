"""
核心配置模块
从环境变量加载所有敏感配置（数据库、JWT、Dify API Key 等）
"""
from pydantic_settings import BaseSettings
from pydantic import field_validator
from functools import lru_cache


class Settings(BaseSettings):
    """应用配置类"""
    
    # 应用基础配置
    PROJECT_NAME: str = "心理健康助手 API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # 数据库配置
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/mental_health"
    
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
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:3000",
    ]
    
    @field_validator('CORS_ORIGINS', mode='before')
    @classmethod
    def parse_cors_origins(cls, v) -> list[str]:
        """解析 CORS 配置（支持字符串和列表）"""
        if isinstance(v, str):
            # 尝试解析 JSON 格式的字符串
            import json
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except json.JSONDecodeError:
                # 如果不是 JSON，按逗号分割
                return [origin.strip() for origin in v.split(',') if origin.strip()]
        elif isinstance(v, list):
            return v
        return ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3000"]
    
    @field_validator('SECRET_KEY')
    @classmethod
    def validate_secret_key(cls, v: str) -> str:
        """验证 SECRET_KEY 强度"""
        if v == "YOUR_SECRET_KEY_CHANGE_THIS_IN_PRODUCTION":
            import warnings
            warnings.warn(
                "⚠️  警告: 正在使用默认 SECRET_KEY！请在 .env 文件中设置安全的密钥。"
                "生成密钥: openssl rand -hex 32",
                UserWarning,
                stacklevel=2
            )
        if len(v) < 32:
            import warnings
            warnings.warn(
                f"⚠️  警告: SECRET_KEY 长度仅 {len(v)} 字符，建议至少 32 字符以提高安全性。",
                UserWarning,
                stacklevel=2
            )
        return v
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """获取配置单例（缓存）"""
    return Settings()
