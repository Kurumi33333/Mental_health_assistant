"""
API 端点基础测试

使用 FastAPI TestClient 验证核心端点的可达性与基本响应格式。
"""
from types import SimpleNamespace

import pytest

from app.core.exceptions import AuthenticationError, ExternalServiceError
from app.core.config import get_settings
from app.core.deps import get_current_user
from app.main import app


@pytest.fixture
def authed_client(client):
    """提供一个已认证用户上下文的测试客户端。"""

    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=1)
    try:
        yield client
    finally:
        app.dependency_overrides.pop(get_current_user, None)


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

    def test_sqladmin_route_available(self, client):
        """SQLAdmin 路由开关行为应符合配置"""
        response = client.get("/sqladmin", follow_redirects=False)
        if get_settings().SQLADMIN_ENABLED:
            assert response.status_code in (200, 302, 303, 307)
        else:
            assert response.status_code == 404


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

    def test_stop_generation_with_token_success(self, authed_client, monkeypatch):
        """已认证时停止生成应返回成功结果。"""

        monkeypatch.setattr(
            "app.api.v1.chat.ChatService.stop_message_generation",
            lambda *args, **kwargs: {"result": "success"},
        )

        response = authed_client.post("/api/v1/chat/messages/test-task-id/stop")
        assert response.status_code == 200
        assert response.json() == {"result": "success"}

    def test_stop_generation_with_token_idempotent_same_task(self, authed_client, monkeypatch):
        """同一 task_id 重复停止应保持幂等成功。"""

        called_task_ids: list[str] = []

        def _stop_once_or_more(*args, **kwargs):
            if "task_id" in kwargs:
                called_task_ids.append(kwargs.get("task_id"))
            elif len(args) >= 2:
                called_task_ids.append(args[1])
            else:
                called_task_ids.append(None)
            return {"result": "success"}

        monkeypatch.setattr(
            "app.api.v1.chat.ChatService.stop_message_generation",
            _stop_once_or_more,
        )

        first = authed_client.post("/api/v1/chat/messages/repeat-task-id/stop")
        second = authed_client.post("/api/v1/chat/messages/repeat-task-id/stop")

        assert first.status_code == 200
        assert second.status_code == 200
        assert first.json() == {"result": "success"}
        assert second.json() == {"result": "success"}
        assert called_task_ids == ["repeat-task-id", "repeat-task-id"]

    def test_get_suggested_questions_with_token_success(self, authed_client, monkeypatch):
        """已认证时获取建议问题应返回建议列表。"""

        monkeypatch.setattr(
            "app.api.v1.chat.ChatService.get_suggested_questions",
            lambda *args, **kwargs: ["继续聊聊今天让你最累的时刻"],
        )

        response = authed_client.get("/api/v1/chat/messages/test-message-id/suggested")
        assert response.status_code == 200
        assert response.json() == {
            "result": "success",
            "data": ["继续聊聊今天让你最累的时刻"],
        }

    def test_get_suggested_questions_with_token_fallback_empty(self, authed_client, monkeypatch):
        """已认证时建议问题降级为空列表应返回 success + 空数组。"""

        monkeypatch.setattr(
            "app.api.v1.chat.ChatService.get_suggested_questions",
            lambda *args, **kwargs: [],
        )

        response = authed_client.get("/api/v1/chat/messages/test-message-id/suggested")
        assert response.status_code == 200
        assert response.json() == {"result": "success", "data": []}

    def test_stop_generation_with_token_external_error(self, authed_client, monkeypatch):
        """已认证时停止生成遇到外部服务异常应返回 502。"""

        def _raise_external_error(*args, **kwargs):
            raise ExternalServiceError("停止生成失败: upstream unavailable")

        monkeypatch.setattr(
            "app.api.v1.chat.ChatService.stop_message_generation",
            _raise_external_error,
        )

        response = authed_client.post("/api/v1/chat/messages/test-task-id/stop")
        assert response.status_code == 502
        assert "停止生成失败" in response.json().get("detail", "")

    def test_get_suggested_questions_with_token_external_error(self, authed_client, monkeypatch):
        """已认证时获取建议问题遇到外部服务异常应返回 502。"""

        def _raise_external_error(*args, **kwargs):
            raise ExternalServiceError("获取建议问题失败: upstream unavailable")

        monkeypatch.setattr(
            "app.api.v1.chat.ChatService.get_suggested_questions",
            _raise_external_error,
        )

        response = authed_client.get("/api/v1/chat/messages/test-message-id/suggested")
        assert response.status_code == 502
        assert "获取建议问题失败" in response.json().get("detail", "")


class TestRbacEndpoints:
    """RBAC 管理端点测试"""

    def test_admin_users_without_token(self, client):
        response = client.get("/api/v1/admin/users")
        assert response.status_code == 401

    def test_admin_users_with_teacher_forbidden(self, client):
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=2, role="teacher")
        try:
            response = client.get("/api/v1/admin/users")
            assert response.status_code == 403
        finally:
            app.dependency_overrides.pop(get_current_user, None)

    def test_admin_users_with_admin_success(self, client, monkeypatch):
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=1, role="admin")
        monkeypatch.setattr("app.api.v1.admin.AdminService.list_users", lambda *args, **kwargs: [])
        try:
            response = client.get("/api/v1/admin/users")
            assert response.status_code == 200
            assert response.json() == []
        finally:
            app.dependency_overrides.pop(get_current_user, None)

    def test_teacher_overview_with_teacher_success(self, client, monkeypatch):
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=2, role="teacher")
        monkeypatch.setattr(
            "app.api.v1.teacher.TeacherService.get_teacher_overview",
            lambda *args, **kwargs: {
                "scope_count": 1,
                "total_students": 0,
                "high_risk_students": 0,
                "medium_risk_students": 0,
                "low_risk_students": 0,
                "students": [],
            },
        )
        try:
            response = client.get("/api/v1/teacher/overview")
            assert response.status_code == 200
            assert response.json()["scope_count"] == 1
        finally:
            app.dependency_overrides.pop(get_current_user, None)
