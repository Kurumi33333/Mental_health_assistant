"""
核心配置模块
从环境变量加载所有敏感配置（数据库、JWT、Dify API Key 等）
"""
from pydantic_settings import BaseSettings
from pydantic import ConfigDict, field_validator, model_validator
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
    # ⚠️ 前端端口固定为 5273（见 frontend/vite.config.ts 的 port + strictPort）。
    # 517x 是其它项目的端口（5173 = lumisle-gallery，5175 = ai-course-kg），不要加回来。
    CORS_ORIGINS: list[str] = [
        "http://localhost:5273",
        "http://127.0.0.1:5273",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # SQLAdmin 配置
    SQLADMIN_ENABLED: bool = False
    SQLADMIN_BASE_URL: str = "/sqladmin"
    SQLADMIN_SESSION_SECRET: str | None = None
    SQLADMIN_HTTPS_ONLY: bool = True

    # 校园隐私合规配置（RBAC / Analytics）
    CN_CAMPUS_PRIVACY_ENABLED: bool = True
    CN_RBAC_DEFAULT_DETAIL_LEVEL: str = "aggregate"
    CN_DETAIL_MIN_STUDENT_COUNT: int = 5
    CN_ANALYTICS_RETENTION_DAYS: int = 365
    CN_RETENTION_DELETE_ENABLED: bool = False
    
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
        return ["http://localhost:5273", "http://127.0.0.1:5273", "http://localhost:3000", "http://127.0.0.1:3000"]
    
    @field_validator('SECRET_KEY')
    @classmethod
    def validate_secret_key(cls, v: str) -> str:
        """验证 SECRET_KEY 强度"""
        if v == "YOUR_SECRET_KEY_CHANGE_THIS_IN_PRODUCTION":
            raise ValueError(
                "⚠️  必须在 .env 文件中设置安全的 SECRET_KEY！"
                "生成密钥: openssl rand -hex 32"
            )
        if len(v) < 32:
            raise ValueError(
                f"⚠️  SECRET_KEY 长度仅 {len(v)} 字符，必须至少 32 字符以保证安全性。"
            )
        return v

    @field_validator('SQLADMIN_BASE_URL')
    @classmethod
    def validate_sqladmin_base_url(cls, v: str) -> str:
        """校验 SQLAdmin 路由前缀"""
        if not v.startswith("/"):
            raise ValueError("SQLADMIN_BASE_URL 必须以 '/' 开头")
        return v

    @field_validator("CN_RBAC_DEFAULT_DETAIL_LEVEL")
    @classmethod
    def validate_rbac_detail_level(cls, v: str) -> str:
        """校验明细展示等级配置"""
        normalized = (v or "").strip().lower()
        if normalized not in {"aggregate", "masked", "identified"}:
            raise ValueError("CN_RBAC_DEFAULT_DETAIL_LEVEL 必须是 aggregate/masked/identified")
        return normalized

    @field_validator("CN_DETAIL_MIN_STUDENT_COUNT", "CN_ANALYTICS_RETENTION_DAYS")
    @classmethod
    def validate_positive_days_or_count(cls, v: int, info) -> int:
        """校验人数阈值/保留天数的最小值"""
        if v < 1:
            raise ValueError(f"{info.field_name} 必须大于等于 1")
        return v

    @model_validator(mode="after")
    def validate_sqladmin_settings(self):
        """校验 SQLAdmin 相关配置安全性"""
        if (not self.SQLADMIN_ENABLED) or (self.SQLADMIN_SESSION_SECRET is None) or (self.SQLADMIN_SESSION_SECRET == ""):
            return self

        if self.SQLADMIN_SESSION_SECRET == "your-sqladmin-session-secret-change-this":
            raise ValueError("⚠️  SQLADMIN_SESSION_SECRET 不能使用示例占位值")
        if len(self.SQLADMIN_SESSION_SECRET) < 32:
            raise ValueError("⚠️  SQLADMIN_SESSION_SECRET 长度至少 32 字符")
        return self

    model_config = ConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )


@lru_cache()
def get_settings() -> Settings:
    """获取配置单例（缓存）"""
    return Settings()
