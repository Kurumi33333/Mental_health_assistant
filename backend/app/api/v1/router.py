"""
API v1 路由汇总
"""
from fastapi import APIRouter
from app.api.v1 import auth, chat, assessment, admin, teacher
from app.api.v1.mood import router as mood_router

# 创建 v1 版本的总路由
api_router = APIRouter()

# 注册各个子路由
api_router.include_router(auth.router)
api_router.include_router(chat.router)
api_router.include_router(assessment.router)
api_router.include_router(admin.router)
api_router.include_router(teacher.router)
api_router.include_router(mood_router)
