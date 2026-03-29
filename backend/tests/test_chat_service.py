"""ChatService 关键状态逻辑单元测试。"""

from types import SimpleNamespace

import pytest

from app.core.exceptions import ExternalServiceError
from app.providers.base import LLMProviderError
from app.services.chat_service import ChatService


class TestChatServiceStopState:
    """验证 stop 标记记录与消费行为。"""

    def setup_method(self):
        # 每个用例前清空全局状态，避免相互污染。
        with ChatService._stopped_task_ids_lock:
            ChatService._stopped_task_ids.clear()

    def test_mark_and_consume_once(self):
        task_id = "task-001"

        ChatService._mark_task_stopped(task_id)

        assert ChatService._consume_task_stopped(task_id) is True
        assert ChatService._consume_task_stopped(task_id) is False

    def test_consume_none_or_empty(self):
        assert ChatService._consume_task_stopped(None) is False
        assert ChatService._consume_task_stopped("") is False

    def test_stop_message_generation_marks_task_on_success(self, monkeypatch):
        task_id = "task-success"
        user = SimpleNamespace(id=123)

        class _LLM:
            @staticmethod
            def stop_chat_generation(*, task_id: str, user_id: str):
                assert task_id == "task-success"
                assert user_id == "123"
                return {"result": "success"}

        monkeypatch.setattr("app.services.chat_service._get_llm", lambda: _LLM())

        result = ChatService.stop_message_generation(user, task_id)

        assert result == {"result": "success"}
        assert ChatService._consume_task_stopped(task_id) is True

    def test_stop_message_generation_not_marked_on_provider_error(self, monkeypatch):
        task_id = "task-failed"
        user = SimpleNamespace(id=123)

        class _LLM:
            @staticmethod
            def stop_chat_generation(*, task_id: str, user_id: str):
                raise LLMProviderError(500, "upstream down")

        monkeypatch.setattr("app.services.chat_service._get_llm", lambda: _LLM())

        with pytest.raises(ExternalServiceError):
            ChatService.stop_message_generation(user, task_id)

        assert ChatService._consume_task_stopped(task_id) is False
