"""ChatService 流式中断持久化测试。"""

import asyncio
import json
from types import SimpleNamespace

from app.models.message import Message, MessageStatus, SenderType
from app.providers.base import LLMProviderError
from app.schemas.chat import ChatMessageRequest
from app.services.chat_service import ChatService


class _FakeDB:
    def __init__(self):
        self.added = []
        self.committed = False
        self.rolled_back = False
        self.closed = False

    def add(self, obj):
        self.added.append(obj)

    def flush(self):
        return None

    def refresh(self, obj):
        return None

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True

    def close(self):
        self.closed = True


class _FakeLLM:
    async def stream_chat(self, **kwargs):
        yield {
            "event": "message",
            "task_id": "task-interrupted",
            "answer": "partial answer",
            "message_id": "msg-001",
        }
        raise LLMProviderError(499, "stopped by user")

    def rename_conversation(self, **kwargs):
        return {"name": "Dify 自动标题"}


def test_stream_stop_persists_interrupted_without_error_event(monkeypatch):
    # 清理停止标记全局状态，避免测试间互相污染
    with ChatService._stopped_task_ids_lock:
        ChatService._stopped_task_ids.clear()

    fake_db = _FakeDB()
    fake_conversation = SimpleNamespace(id=10, title=None, dify_conversation_id=None)

    monkeypatch.setattr("app.db.session.SessionLocal", lambda: fake_db)
    monkeypatch.setattr(
        "app.services.chat_service.conversation_crud.create_with_user",
        lambda db, obj_in, user_id, **_kw: fake_conversation,
    )
    monkeypatch.setattr("app.services.chat_service._get_llm", lambda: _FakeLLM())

    ChatService._mark_task_stopped("task-interrupted")

    user = SimpleNamespace(id=1)
    request = ChatMessageRequest(conversation_id=None, message="hello")

    async def _collect_chunks():
        return [chunk async for chunk in ChatService.send_message_stream(user, request)]

    chunks = asyncio.run(_collect_chunks())

    assistant_messages = [
        m for m in fake_db.added
        if isinstance(m, Message) and m.sender == SenderType.ASSISTANT
    ]

    assert fake_db.committed is True
    assert fake_db.rolled_back is False
    assert fake_db.closed is True

    assert len(assistant_messages) == 1
    assert assistant_messages[0].status == MessageStatus.INTERRUPTED
    assert assistant_messages[0].content == "partial answer"

    # 中断属于可控终止，不应再向前端发 error 事件
    assert all('"event": "error"' not in chunk for chunk in chunks)

    # 中断后应补发 message_end，避免前端运行态卡住
    payloads = [json.loads(chunk.removeprefix("data: ").strip()) for chunk in chunks]
    assert any(p.get("event") == "message_end" for p in payloads)


class _FakeNamingLLM:
    async def stream_chat(self, **kwargs):
        yield {
            "event": "message",
            "task_id": "task-title",
            "answer": "answer",
            "message_id": "msg-title",
        }
        yield {
            "event": "message_end",
            "task_id": "task-title",
            "message_id": "msg-title",
            "conversation_id": "dify-conv-title",
        }

    def rename_conversation(self, **kwargs):
        assert kwargs == {
            "conversation_id": "dify-conv-title",
            "user_id": "1",
            "auto_generate": True,
        }
        return {"name": "Dify 自动标题"}


def test_stream_auto_generates_title_from_dify(monkeypatch):
    fake_db = _FakeDB()
    fake_conversation = SimpleNamespace(id=11, title=None, dify_conversation_id=None)

    monkeypatch.setattr("app.db.session.SessionLocal", lambda: fake_db)
    monkeypatch.setattr(
        "app.services.chat_service.conversation_crud.create_with_user",
        lambda db, obj_in, user_id, **_kw: fake_conversation,
    )
    monkeypatch.setattr("app.services.chat_service._get_llm", lambda: _FakeNamingLLM())

    user = SimpleNamespace(id=1)
    request = ChatMessageRequest(conversation_id=None, message="hello world")

    async def _collect_chunks():
        return [chunk async for chunk in ChatService.send_message_stream(user, request)]

    chunks = asyncio.run(_collect_chunks())
    payloads = [json.loads(chunk.removeprefix("data: ").strip()) for chunk in chunks]

    assert fake_db.committed is True
    assert fake_conversation.dify_conversation_id == "dify-conv-title"
    assert fake_conversation.title == "Dify 自动标题"
    assert any(
        p.get("event") == "conversation_title" and p.get("title") == "Dify 自动标题"
        for p in payloads
    )
