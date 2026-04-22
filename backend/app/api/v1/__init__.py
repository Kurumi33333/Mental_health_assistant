"""
API 包初始化
"""

from app.api.v1.mood import router as mood_router

__all__ = ["mood_router"]
