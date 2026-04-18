"""
API 端点基础测试

使用 FastAPI TestClient 验证核心端点的可达性与基本响应格式。
"""
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.exceptions import AuthenticationError, ExternalServiceError
from app.core.config import get_settings
from app.core.deps import get_current_user
from app.db.base import Base
from app.main import app
from app.models.assessment import AssessmentResult
from app.models.authorization import TeacherClassScope
from app.models.user import User
from app.services.admin_service import AdminService
from app.services.teacher_service import TeacherService


@pytest.fixture
def authed_client(client):
    """提供一个已认证用户上下文的测试客户端。"""

    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=1)
    try:
        yield client
    finally:
        app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def db_session() -> Session:
    """创建隔离的 SQLite 内存数据库会话。"""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    testing_session_local = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = testing_session_local()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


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
                "contract_version": "rbac-analytics-v1",
                "semantics": {
                    "contract_version": "rbac-analytics-v1",
                    "student_status_record_rule": "latest_valid_record",
                    "aggregation_window_rule": "valid_assessment_completed_at_gte_now_minus_window_days",
                    "risk_counting_rule": "count_each_student_once_by_latest_valid_record",
                    "coverage_rule": "students_with_latest_valid_record_divided_by_total_students",
                    "risk_band_thresholds": {
                        "high": ["high", "moderately_severe", "severe", "重度"],
                        "medium": ["moderate", "中度"],
                        "low": ["mild", "minimal", "低", "轻度"],
                    },
                },
                "window_days": 30,
                "scope_count": 1,
                "total_students": 0,
                "total_assessments": 0,
                "high_risk_students": 0,
                "medium_risk_students": 0,
                "low_risk_students": 0,
                "unknown_risk_students": 0,
                "risk_band_counts": {"high": 0, "medium": 0, "low": 0, "unknown": 0},
                "coverage": {"covered_students": 0, "total_students": 0, "coverage_rate": 0.0},
                "students": [],
            },
        )
        try:
            response = client.get("/api/v1/teacher/overview")
            assert response.status_code == 200
            assert response.json()["scope_count"] == 1
            assert response.json()["detail_level"] == "aggregate"
        finally:
            app.dependency_overrides.pop(get_current_user, None)

    def test_teacher_overview_accepts_masked_detail_level(self, client, monkeypatch):
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=2, role="teacher")
        captured: dict[str, str | None] = {}

        def _mock_teacher_overview(*args, **kwargs):
            captured["detail_level"] = kwargs.get("detail_level")
            return {
                "contract_version": "rbac-analytics-v1",
                "semantics": {
                    "contract_version": "rbac-analytics-v1",
                    "student_status_record_rule": "latest_valid_record",
                    "aggregation_window_rule": "valid_assessment_completed_at_gte_now_minus_window_days",
                    "risk_counting_rule": "count_each_student_once_by_latest_valid_record",
                    "coverage_rule": "students_with_latest_valid_record_divided_by_total_students",
                    "risk_band_thresholds": {
                        "high": ["high", "moderately_severe", "severe", "重度"],
                        "medium": ["moderate", "中度"],
                        "low": ["mild", "minimal", "低", "轻度"],
                    },
                },
                "window_days": 30,
                "scope_count": 1,
                "total_students": 8,
                "total_assessments": 6,
                "high_risk_students": 2,
                "medium_risk_students": 1,
                "low_risk_students": 3,
                "unknown_risk_students": 2,
                "risk_band_counts": {"high": 2, "medium": 1, "low": 3, "unknown": 2},
                "coverage": {"covered_students": 6, "total_students": 8, "coverage_rate": 0.75},
                "students": [],
                "detail_level": "masked",
                "detail_access_granted": True,
                "minimum_group_size": 5,
                "retention_days": 365,
            }

        monkeypatch.setattr(
            "app.api.v1.teacher.TeacherService.get_teacher_overview",
            _mock_teacher_overview,
        )
        try:
            response = client.get("/api/v1/teacher/overview?detail_level=masked")
            assert response.status_code == 200
            assert captured["detail_level"] == "masked"
            assert response.json()["detail_level"] == "masked"
        finally:
            app.dependency_overrides.pop(get_current_user, None)

    def test_teacher_overview_rejects_identified_detail_level(self, client):
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=2, role="teacher")
        try:
            response = client.get("/api/v1/teacher/overview?detail_level=identified")
            assert response.status_code == 422
        finally:
            app.dependency_overrides.pop(get_current_user, None)

    def test_admin_overview_accepts_identified_detail_level(self, client, monkeypatch):
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=1, role="admin")
        captured: dict[str, str | None] = {}

        def _mock_admin_overview(*args, **kwargs):
            captured["detail_level"] = kwargs.get("detail_level")
            return {
                "contract_version": "rbac-analytics-v1",
                "semantics": {
                    "contract_version": "rbac-analytics-v1",
                    "student_status_record_rule": "latest_valid_record",
                    "aggregation_window_rule": "valid_assessment_completed_at_gte_now_minus_window_days",
                    "risk_counting_rule": "count_each_student_once_by_latest_valid_record",
                    "coverage_rule": "students_with_latest_valid_record_divided_by_total_students",
                    "risk_band_thresholds": {
                        "high": ["high", "moderately_severe", "severe", "重度"],
                        "medium": ["moderate", "中度"],
                        "low": ["mild", "minimal", "低", "轻度"],
                    },
                },
                "window_days": 30,
                "total_students": 12,
                "total_teachers": 3,
                "total_assessments": 9,
                "high_risk_students": 2,
                "medium_risk_students": 3,
                "low_risk_students": 4,
                "unknown_risk_students": 3,
                "risk_band_counts": {"high": 2, "medium": 3, "low": 4, "unknown": 3},
                "coverage": {"covered_students": 9, "total_students": 12, "coverage_rate": 0.75},
                "department_summaries": [],
                "students": [],
                "detail_level": "identified",
                "detail_access_granted": True,
                "minimum_group_size": 5,
                "retention_days": 365,
            }

        monkeypatch.setattr("app.api.v1.admin.AdminService.get_campus_overview", _mock_admin_overview)
        try:
            response = client.get("/api/v1/admin/overview?detail_level=identified")
            assert response.status_code == 200
            assert captured["detail_level"] == "identified"
            assert response.json()["retention_days"] == 365
        finally:
            app.dependency_overrides.pop(get_current_user, None)


class TestRbacAnalyticsContract:
    """RBAC 统计语义与合同测试。"""

    def test_admin_overview_uses_latest_valid_record_and_30_day_window(self, db_session):
        now = datetime.now(timezone.utc)

        teacher = User(email="teacher@test.com", password_hash="hash", role="teacher")
        student_1 = User(
            email="student1@test.com",
            password_hash="hash",
            role="student",
            department="计算机学院",
            grade="2022",
            class_name="1班",
        )
        student_2 = User(
            email="student2@test.com",
            password_hash="hash",
            role="student",
            department="计算机学院",
            grade="2022",
            class_name="2班",
        )
        student_3 = User(
            email="student3@test.com",
            password_hash="hash",
            role="student",
            department="数学学院",
            grade="2021",
            class_name="1班",
        )
        student_4 = User(
            email="student4@test.com",
            password_hash="hash",
            role="student",
            department="数学学院",
            grade="2021",
            class_name="2班",
        )
        db_session.add_all([teacher, student_1, student_2, student_3, student_4])
        db_session.flush()

        db_session.add_all(
            [
                AssessmentResult(
                    user_id=student_1.id,
                    template_id=None,
                    answers="{}",
                    total_score=5,
                    result_level=None,
                    interpretation=None,
                    completed_at=now - timedelta(days=1),
                ),
                AssessmentResult(
                    user_id=student_1.id,
                    template_id=None,
                    answers="{}",
                    total_score=8,
                    result_level="mild",
                    interpretation=None,
                    completed_at=now - timedelta(days=40),
                ),
                AssessmentResult(
                    user_id=student_2.id,
                    template_id=None,
                    answers="{}",
                    total_score=25,
                    result_level="重度",
                    interpretation=None,
                    completed_at=now - timedelta(days=2),
                ),
                AssessmentResult(
                    user_id=student_4.id,
                    template_id=None,
                    answers="{}",
                    total_score=14,
                    result_level="edge_case_label",
                    interpretation=None,
                    completed_at=now - timedelta(days=4),
                ),
            ]
        )
        db_session.commit()

        overview = AdminService.get_campus_overview(db_session, days=30)

        assert overview.contract_version == "rbac-analytics-v1"
        assert overview.semantics.student_status_record_rule == "latest_valid_record"
        assert overview.semantics.aggregation_window_rule == "valid_assessment_completed_at_gte_now_minus_window_days"
        assert overview.semantics.risk_counting_rule == "count_each_student_once_by_latest_valid_record"
        assert overview.semantics.coverage_rule == "students_with_latest_valid_record_divided_by_total_students"
        assert overview.window_days == 30

        assert overview.total_students == 4
        assert overview.total_teachers == 1
        assert overview.total_assessments == 2
        assert overview.risk_band_counts.high == 1
        assert overview.risk_band_counts.medium == 0
        assert overview.risk_band_counts.low == 1
        assert overview.risk_band_counts.unknown == 2
        assert overview.unknown_risk_students == 2

        assert overview.coverage.covered_students == 3
        assert overview.coverage.total_students == 4
        assert overview.coverage.coverage_rate == pytest.approx(0.75)

        # student_1 最新记录 result_level 为空，状态应回退到 40 天前的最新有效记录（low）
        assert overview.low_risk_students == 1

    def test_teacher_overview_uses_same_contract_shape(self, db_session):
        now = datetime.now(timezone.utc)

        teacher = User(
            email="teacher_scope@test.com",
            password_hash="hash",
            role="teacher",
        )
        in_scope_student = User(
            email="in_scope@test.com",
            password_hash="hash",
            role="student",
            department="心理学院",
            grade="2023",
            class_name="1班",
        )
        out_scope_student = User(
            email="out_scope@test.com",
            password_hash="hash",
            role="student",
            department="外语学院",
            grade="2023",
            class_name="1班",
        )
        db_session.add_all([teacher, in_scope_student, out_scope_student])
        db_session.flush()

        db_session.add(
            TeacherClassScope(
                teacher_id=teacher.id,
                department="心理学院",
                grade=None,
                class_name=None,
                is_active=True,
            )
        )
        db_session.add_all(
            [
                AssessmentResult(
                    user_id=in_scope_student.id,
                    template_id=None,
                    answers="{}",
                    total_score=12,
                    result_level=None,
                    interpretation=None,
                    completed_at=now - timedelta(days=1),
                ),
                AssessmentResult(
                    user_id=in_scope_student.id,
                    template_id=None,
                    answers="{}",
                    total_score=16,
                    result_level="moderate",
                    interpretation=None,
                    completed_at=now - timedelta(days=2),
                ),
                AssessmentResult(
                    user_id=out_scope_student.id,
                    template_id=None,
                    answers="{}",
                    total_score=30,
                    result_level="severe",
                    interpretation=None,
                    completed_at=now - timedelta(days=1),
                ),
            ]
        )
        db_session.commit()

        overview = TeacherService.get_teacher_overview(db_session, teacher)
        assert overview.contract_version == "rbac-analytics-v1"
        assert overview.semantics.student_status_record_rule == "latest_valid_record"
        assert overview.scope_count == 1
        assert overview.window_days == 30

        assert overview.total_students == 1
        assert overview.total_assessments == 1
        assert overview.risk_band_counts.high == 0
        assert overview.risk_band_counts.medium == 1
        assert overview.risk_band_counts.low == 0
        assert overview.risk_band_counts.unknown == 0
        assert overview.coverage.covered_students == 1
        assert overview.coverage.coverage_rate == pytest.approx(1.0)

        assert overview.medium_risk_students == 1

    def test_teacher_overview_privacy_level_default_and_masked(self, db_session):
        now = datetime.now(timezone.utc)
        teacher = User(
            email="privacy_teacher@test.com",
            password_hash="hash",
            role="teacher",
        )
        db_session.add(teacher)
        db_session.flush()
        db_session.add(
            TeacherClassScope(
                teacher_id=teacher.id,
                department="计算机学院",
                grade=None,
                class_name=None,
                is_active=True,
            )
        )

        students: list[User] = []
        for idx in range(5):
            student = User(
                email=f"privacy_student_{idx}@test.com",
                password_hash="hash",
                role="student",
                department="计算机学院",
                grade="2024",
                class_name="1班",
            )
            students.append(student)
        db_session.add_all(students)
        db_session.flush()

        db_session.add_all(
            [
                AssessmentResult(
                    user_id=student.id,
                    template_id=None,
                    answers="{}",
                    total_score=12 + idx,
                    result_level="moderate",
                    interpretation=None,
                    completed_at=now - timedelta(days=idx + 1),
                )
                for idx, student in enumerate(students)
            ]
        )
        db_session.commit()

        aggregate_overview = TeacherService.get_teacher_overview(db_session, teacher)
        assert aggregate_overview.detail_level == "aggregate"
        assert aggregate_overview.detail_access_granted is False
        assert aggregate_overview.students == []

        masked_overview = TeacherService.get_teacher_overview(db_session, teacher, detail_level="masked")
        assert masked_overview.detail_level == "masked"
        assert masked_overview.detail_access_granted is True
        assert len(masked_overview.students) == 5
        assert all(item.user_id is None for item in masked_overview.students)
        assert all(item.email and "***@" in item.email for item in masked_overview.students)

    def test_admin_overview_identified_detail_requires_min_group(self, db_session):
        now = datetime.now(timezone.utc)
        admin = User(email="privacy_admin@test.com", password_hash="hash", role="admin")
        db_session.add(admin)
        db_session.flush()

        student_1 = User(
            email="small_group_1@test.com",
            password_hash="hash",
            role="student",
            department="哲学学院",
            grade="2023",
            class_name="1班",
        )
        student_2 = User(
            email="small_group_2@test.com",
            password_hash="hash",
            role="student",
            department="哲学学院",
            grade="2023",
            class_name="1班",
        )
        db_session.add_all([student_1, student_2])
        db_session.flush()

        db_session.add_all(
            [
                AssessmentResult(
                    user_id=student_1.id,
                    template_id=None,
                    answers="{}",
                    total_score=20,
                    result_level="moderate",
                    interpretation=None,
                    completed_at=now - timedelta(days=2),
                ),
                AssessmentResult(
                    user_id=student_2.id,
                    template_id=None,
                    answers="{}",
                    total_score=22,
                    result_level="mild",
                    interpretation=None,
                    completed_at=now - timedelta(days=1),
                ),
            ]
        )
        db_session.commit()

        overview = AdminService.get_campus_overview(db_session, days=30, detail_level="identified")
        assert overview.total_students == 2
        assert overview.detail_level == "aggregate"
        assert overview.detail_access_granted is False
        assert overview.students == []
