"""
API 端点基础测试

使用 FastAPI TestClient 验证核心端点的可达性与基本响应格式。
"""
import pytest

from app.core.exceptions import AuthenticationError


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

    def test_login_invalid_credentials(self, client, monkeypatch):
        """使用无效凭据登录应返回 401"""

        def _raise_auth_error(*args, **kwargs):
            raise AuthenticationError("邮箱或密码错误")

        monkeypatch.setattr(
            "app.api.v1.auth.AuthService.authenticate_user_by_email",
            _raise_auth_error,
        )

        response = client.post(
            "/api/v1/auth/login",
            data={"username": "nonexistent@test.com", "password": "WrongPass123"},
        )
        assert response.status_code == 401

    def test_me_without_token(self, client):
        """未提供 token 访问 /me 应返回 401"""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401


class TestAssessmentEndpoints:
    """评估端点测试"""

    def test_list_templates_without_auth(self, client, monkeypatch):
        """量表模板列表允许匿名访问且应返回 200"""

        monkeypatch.setattr(
            "app.api.v1.assessment.AssessmentService.get_templates",
            lambda *args, **kwargs: [],
        )

        response = client.get("/api/v1/assessments/templates")
        assert response.status_code == 200


class TestChatEndpoints:
    """聊天端点基础认证门禁测试"""

    def test_send_message_stream_without_token(self, client):
        """未提供 token 调用流式聊天应返回 401"""
        response = client.post(
            "/api/v1/chat/messages",
            json={"message": "hello"},
        )
        assert response.status_code == 401

    def test_send_message_blocking_without_token(self, client):
        """未提供 token 调用阻塞聊天应返回 401"""
        response = client.post(
            "/api/v1/chat/messages/blocking",
            json={"message": "hello"},
        )
        assert response.status_code == 401

    def test_stop_generation_without_token(self, client):
        """未提供 token 停止生成应返回 401"""
        response = client.post("/api/v1/chat/messages/test-task-id/stop")
        assert response.status_code == 401

    def test_get_suggested_questions_without_token(self, client):
        """未提供 token 获取建议问题应返回 401"""
        response = client.get("/api/v1/chat/messages/test-message-id/suggested")
        assert response.status_code == 401
