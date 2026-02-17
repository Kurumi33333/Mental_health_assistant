@echo off
REM Docker 快速启动脚本 (Windows)
REM 用途：一键启动心理健康助手应用

echo ======================================
echo 心理健康助手 Docker 部署脚本
echo ======================================
echo.

REM 检查 Docker 是否安装
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: Docker 未安装
    echo 请访问 https://docs.docker.com/get-docker/ 安装 Docker
    pause
    exit /b 1
)

REM 检查 Docker Compose 是否安装
docker-compose --version >nul 2>&1
if errorlevel 1 (
    docker compose version >nul 2>&1
    if errorlevel 1 (
        echo ❌ 错误: Docker Compose 未安装
        echo 请访问 https://docs.docker.com/compose/install/ 安装 Docker Compose
        pause
        exit /b 1
    )
)

REM 检查 .env 文件是否存在
if not exist .env (
    echo ⚠️  警告: .env 文件不存在
    echo 正在从 .env.example 创建 .env 文件...
    copy .env.example .env
    echo ✅ .env 文件已创建
    echo.
    echo ⚠️  重要提示:
    echo    请编辑 .env 文件，修改以下配置：
    echo    - POSTGRES_PASSWORD: 数据库密码
    echo    - SECRET_KEY: JWT 密钥
    echo    - DIFY_API_KEY: Dify AI API 密钥
    echo.
    set /p CONTINUE="是否继续启动？(Y/N): "
    if /i not "%CONTINUE%"=="Y" (
        echo 已取消启动
        pause
        exit /b 0
    )
)

echo 🚀 开始构建和启动服务...
echo.

REM 构建并启动服务
docker compose version >nul 2>&1
if errorlevel 1 (
    docker-compose up -d --build
) else (
    docker compose up -d --build
)

echo.
echo ======================================
echo ✅ 部署完成！
echo ======================================
echo.
echo 服务访问地址：
echo   🌐 前端页面: http://localhost
echo   🔧 后端 API: http://localhost:8000
echo   📚 API 文档: http://localhost:8000/docs
echo.
echo 常用命令：
echo   查看服务状态: docker-compose ps
echo   查看日志: docker-compose logs -f
echo   停止服务: docker-compose stop
echo   停止并删除: docker-compose down
echo.
echo 详细文档: docs\DOCKER_DEPLOYMENT.md
echo ======================================
echo.
pause
