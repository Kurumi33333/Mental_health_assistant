"""
FastAPI 主应用入口
"""
import sys
import os

# 支持从项目根目录直接运行: python backend/app/main.py
_current_file_dir = os.path.dirname(os.path.abspath(__file__))
_backend_dir = os.path.dirname(_current_file_dir)
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)

import locale
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.sessions import SessionMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.admin.sqladmin import setup_sqladmin
from app.core.config import get_settings
from app.core.exceptions import (
    AppError,
    AuthenticationError,
    ForbiddenError,
    NotFoundError,
    ConflictError,
    DomainValidationError,
    ExternalServiceError,
)
from app.api.v1.router import api_router

# 设置 Windows 控制台编码为 UTF-8
# pytest 运行时会接管 stdout/stderr，重包会触发 capture 关闭文件异常。
if (
    sys.platform == 'win32'
    and 'PYTEST_CURRENT_TEST' not in os.environ
    and 'pytest' not in sys.modules
):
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

# SQLAdmin 需要 Session 中间件支持
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.SQLADMIN_SESSION_SECRET or settings.SECRET_KEY,
    same_site="lax",
    https_only=settings.SQLADMIN_HTTPS_ONLY,
)

# 注册 API 路由
app.include_router(api_router, prefix=settings.API_V1_PREFIX)

# 注册 SQLAdmin（仅管理员可登录）
if settings.SQLADMIN_ENABLED:
    setup_sqladmin(
        app=app,
        base_url=settings.SQLADMIN_BASE_URL,
        session_secret=settings.SQLADMIN_SESSION_SECRET or settings.SECRET_KEY,
    )


# ─── 全局领域异常处理器 ─────────────────────────────────────────────────────────
# Service 层只抛出领域异常，在此统一映射为对应 HTTP 状态码。
# 这样 API 层端点代码无需 try/except，保持简洁。

@app.exception_handler(AuthenticationError)
async def authentication_error_handler(request: Request, exc: AuthenticationError) -> JSONResponse:
    return JSONResponse(
        status_code=401,
        content={"detail": exc.detail},
        headers={"WWW-Authenticate": "Bearer"},
    )


@app.exception_handler(ForbiddenError)
async def permission_error_handler(request: Request, exc: ForbiddenError) -> JSONResponse:
    return JSONResponse(status_code=403, content={"detail": exc.detail})


@app.exception_handler(NotFoundError)
async def not_found_error_handler(request: Request, exc: NotFoundError) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": exc.detail})


@app.exception_handler(ConflictError)
async def conflict_error_handler(request: Request, exc: ConflictError) -> JSONResponse:
    return JSONResponse(status_code=409, content={"detail": exc.detail})


@app.exception_handler(DomainValidationError)
async def domain_validation_error_handler(request: Request, exc: DomainValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": exc.detail})


@app.exception_handler(ExternalServiceError)
async def external_service_error_handler(request: Request, exc: ExternalServiceError) -> JSONResponse:
    return JSONResponse(status_code=502, content={"detail": exc.detail})


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    """兜底处理器：未分类的 AppError 子类返回 500"""
    return JSONResponse(status_code=500, content={"detail": exc.detail})


# ─── 健康检查端点 ──────────────────────────────────────────────────────────────
@app.get("/health")
def health_check():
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
    
    # 确保 uvicorn 子进程也能找到 app 包
    os.chdir(_backend_dir)
    
    # 开发模式运行
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True  # 热重载（仅开发环境）
    )
