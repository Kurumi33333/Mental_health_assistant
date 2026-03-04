"""
API 端点基础测试

使用 FastAPI TestClient 验证核心端点的可达性与基本响应格式。
"""
import pytest


class TestHealthAndDocs:
    """基础路由测试"""

    def test_docs_available(self, client):
        """Swagger 文档应可访问"""
        response = client.get("/docs")
        assert response.status_code == 200

    def test_redoc_available(self, client):
        """ReDoc 文档应可访问"""
        response = client.get("/redoc")
        assert response.status_code == 200


class TestAuthEndpoints:
    """认证端点测试"""

    def test_register_missing_fields(self, client):
        """注册缺少必填字段应返回 422"""
        response = client.post("/api/v1/auth/register", json={})
        assert response.status_code == 422

    def test_login_invalid_credentials(self, client):
        """使用无效凭据登录应返回 401"""
        response = client.post(
            "/api/v1/auth/login",
            data={"username": "nonexistent@test.com", "password": "WrongPass123"},
        )
        assert response.status_code in (401, 400)

    def test_me_without_token(self, client):
        """未提供 token 访问 /me 应返回 401"""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401


class TestAssessmentEndpoints:
    """评估端点测试"""

    def test_list_templates_without_auth(self, client):
        """未认证时获取量表列表应返回 401"""
        response = client.get("/api/v1/assessment/templates")
        assert response.status_code == 401
