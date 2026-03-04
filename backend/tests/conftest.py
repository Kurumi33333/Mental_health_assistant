"""
Pytest 公共 fixtures
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    """创建 FastAPI 测试客户端"""
    with TestClient(app) as c:
        yield c
