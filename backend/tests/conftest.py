"""
Pytest 公共 fixtures
"""
import os
import shutil
import tempfile
from pathlib import Path

import pytest

# ─── 测试库隔离 ────────────────────────────────────────────────────────────────
# app.db.session 在「模块导入时」就按 DATABASE_URL 创建 engine，且 ChatService 的
# 流式路径直接使用 SessionLocal（绕过 get_db 依赖覆盖）。因此必须在导入任何 app
# 模块之前，把 DATABASE_URL 指向独立临时库；否则测试会直接读写开发库
# backend/mental_health.db。
_TEST_DB_DIR = tempfile.mkdtemp(prefix="mha_test_")
_TEST_DB_PATH = Path(_TEST_DB_DIR) / "test_mental_health.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.as_posix()}"

from fastapi.testclient import TestClient  # noqa: E402

from app.db.base import Base  # noqa: E402
from app.db.session import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _isolated_database():
    """测试会话开始时建表，结束时销毁临时库。"""
    Base.metadata.create_all(bind=engine)
    yield
    engine.dispose()
    shutil.rmtree(_TEST_DB_DIR, ignore_errors=True)


@pytest.fixture(scope="module")
def client():
    """创建 FastAPI 测试客户端"""
    with TestClient(app) as c:
        yield c
