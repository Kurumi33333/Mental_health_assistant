"""
CORS 配置测试

验证 CORS 中间件已正确配置，允许预期的跨域请求。
"""
import pytest
from app.core.config import get_settings


class TestCORSConfig:
    """CORS 配置测试"""

    def test_cors_origins_is_list(self):
        """CORS_ORIGINS 应解析为列表"""
        settings = get_settings()
        assert isinstance(settings.CORS_ORIGINS, list)

    def test_cors_origins_not_empty(self):
        """CORS_ORIGINS 不应为空"""
        settings = get_settings()
        assert len(settings.CORS_ORIGINS) > 0

    def test_cors_preflight(self, client):
        """OPTIONS 预检请求应返回 CORS 头"""
        settings = get_settings()
        origin = settings.CORS_ORIGINS[0] if settings.CORS_ORIGINS else "http://localhost:5173"
        response = client.options(
            "/api/v1/auth/me",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
            },
        )
        assert response.status_code == 200
        assert "access-control-allow-origin" in response.headers
