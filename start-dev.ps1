<#
.SYNOPSIS
    心理健康助手 —— 本地开发一键启动脚本（PowerShell）

.DESCRIPTION
    在独立窗口中分别启动 FastAPI 后端与 Vite 前端，并打印访问地址。
    - 后端：使用根目录 .venv 的 Python，运行 uvicorn app.main:app（端口 8001，热重载）
    - 前端：npm run dev（Vite，端口 5273，已配置 /api 代理到后端 8001）

.PARAMETER BackendOnly
    仅启动后端。

.PARAMETER FrontendOnly
    仅启动前端。

.EXAMPLE
    .\start-dev.ps1
    .\start-dev.ps1 -BackendOnly
#>
[CmdletBinding()]
param(
    [switch]$BackendOnly,
    [switch]$FrontendOnly
)

$ErrorActionPreference = 'Stop'

$RootDir     = $PSScriptRoot
$BackendDir  = Join-Path $RootDir 'backend'
$FrontendDir = Join-Path $RootDir 'frontend'
$VenvPython  = Join-Path $RootDir '.venv\Scripts\python.exe'

# 后端端口：8000 已被其它项目占用，本项目改用 8001（前端 vite 代理已同步指向 8001）
$BackendPort  = 8001
# 前端端口：517x 段已被其它项目占死（5173 = lumisle-gallery，5175 = ai-course-kg），
# 故固定用 5273；vite.config.ts 里同步写了 port + strictPort，改这里务必两边一起改。
$FrontendPort = 5273

Write-Host '======================================' -ForegroundColor Cyan
Write-Host ' 心理健康助手 - 本地开发启动' -ForegroundColor Cyan
Write-Host '======================================' -ForegroundColor Cyan
Write-Host ''

function Assert-Path($Path, $Message) {
    if (-not (Test-Path $Path)) {
        Write-Host "❌ $Message" -ForegroundColor Red
        exit 1
    }
}

# ---------- 后端 ----------
if (-not $FrontendOnly) {
    Assert-Path $VenvPython "未找到虚拟环境: $VenvPython（请先创建 .venv 并安装 backend/requirements.txt）"
    Assert-Path (Join-Path $BackendDir '.env') "未找到 backend\.env，请复制 backend\.env.example 并配置"

    Write-Host "🚀 启动后端 (http://localhost:$BackendPort) ..." -ForegroundColor Green
    Start-Process -FilePath $VenvPython `
        -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', "$BackendPort", '--reload' `
        -WorkingDirectory $BackendDir
}

# ---------- 前端 ----------
if (-not $BackendOnly) {
    if (-not (Test-Path (Join-Path $FrontendDir 'node_modules'))) {
        Write-Host '📦 未检测到 node_modules，正在安装前端依赖...' -ForegroundColor Yellow
        Push-Location $FrontendDir
        npm install
        Pop-Location
    }

    Write-Host "🚀 启动前端 (http://localhost:$FrontendPort) ..." -ForegroundColor Green
    Start-Process -FilePath 'powershell.exe' `
        -ArgumentList '-NoExit', '-Command', 'npm run dev' `
        -WorkingDirectory $FrontendDir
}

Write-Host ''
Write-Host '======================================' -ForegroundColor Cyan
Write-Host ' 服务已在独立窗口中启动' -ForegroundColor Cyan
Write-Host '======================================' -ForegroundColor Cyan
Write-Host "  🌐 前端页面   http://localhost:$FrontendPort"
Write-Host "  🔧 后端 API   http://localhost:$BackendPort"
Write-Host "  📚 API 文档   http://localhost:$BackendPort/docs"
Write-Host "  ❤️  健康检查   http://localhost:$BackendPort/health"
Write-Host ''
Write-Host ' 关闭对应窗口即可停止服务。' -ForegroundColor DarkGray
