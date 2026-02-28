"""
FastAPI 主应用入口
"""
import sys
import locale
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.core.config import get_settings
from app.api.v1.router import api_router

# 设置 Windows 控制台编码为 UTF-8
if sys.platform == 'win32':
    try:
        import io
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')
    except Exception:
        pass

settings = get_settings()

# 初始化速率限制器
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时执行
    print(f"Server {settings.PROJECT_NAME} v{settings.VERSION} started successfully")
    print(f"API Docs: http://localhost:8000/docs")
    yield
    # 关闭时执行（如有需要）
    print("Application shutting down...")


# 创建 FastAPI 应用
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="基于 Dify 的 AI 心理咨询平台后端 API",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# 绑定速率限制器到应用
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# 配置 CORS（跨域资源共享）
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册 API 路由
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


# 健康检查端点
@app.get("/health")
async def health_check():
    """
    健康检查接口
    用于监控服务状态
    """
    from app.db.session import engine
    from sqlalchemy import text
    
    try:
        # 检查数据库连接
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        
        return {
            "status": "healthy",
            "service": "ok",
            "database": "ok"
        }
    except Exception:
        # 数据库不可用时必须返回 503，否则监控系统无法感知故障
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "service": "ok",
                "database": "error"
            }
        )


if __name__ == "__main__":
    import uvicorn
    
    # 开发模式运行
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True  # 热重载（仅开发环境）
    )
