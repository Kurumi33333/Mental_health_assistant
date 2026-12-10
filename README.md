# 心理健康助手

面向校园的情绪记录、自评和流式对话应用；教师与管理员按各自权限查看统计。

[公开项目首页](https://mental.theoryu.me/landing) · [本地演示方式](#仅预览前端)

## 界面预览

![心理健康助手的未登录入口](docs/readme/mental-health-landing.jpg)

*实际运行的未登录页面。*

![演示模式中的心理自测目录：不同量表、筛选条件与开始按钮](docs/readme/mental-health-assessment-demo.jpg)

*本地演示模式的测评界面，下方量表是模拟数据。没有登入真实校园账号，也未连接真实后端。*

## 功能

| 角色 | 功能 |
| --- | --- |
| 学生 | 记录情绪、完成自评、回看结果与历史对话 |
| 教师 | 查看获授权班级的统计；明细受脱敏策略及样本量限制 |
| 管理员 | 查看管理端分析；统计范围和细节按后端配置返回 |

前端为 React、TypeScript 和 Vite；后端为 FastAPI、SQLAlchemy 和 PostgreSQL。真实对话由 [Provider](backend/app/providers) 接入 Dify，并通过 SSE 传输。校园统计权限由[后端策略](backend/app/services/privacy_compliance_service.py)执行。

## 快速开始

### 仅预览前端

需要 Node.js 20.19.x 或 22.12+ 和 npm。在 `frontend/` 运行 `npm ci`，将 [.env.example](frontend/.env.example) 复制为 `.env.local` 并设 `VITE_DEMO_MODE=true`，随后运行 `npm run dev`，访问 `http://localhost:5273`。此模式使用模拟账号和数据，不连接真实后端或 Dify。

### 完整应用

需要 Docker 和 Docker Compose v2。在仓库根目录复制 [.env.example](.env.example) 为 `.env`，设置 `POSTGRES_PASSWORD` 和 `SECRET_KEY`。保留 `VITE_API_BASE_URL=/api/v1` 使用同源反代；真实 AI 对话还须配置 `DIFY_API_KEY` 与对应的 `DIFY_BASE_URL`。

```bash
docker compose up -d --build
docker compose exec backend python database/manage.py init-data
```

第二条命令导入基础测评数据。前端为 `http://localhost`；API 文档为 `http://localhost:8000/docs`。不配置 Dify 仍可启动应用，但不能使用真实对话。结束时运行 `docker compose down`。

### 本地联调

需要 Python 3.12 与上述 Node.js 版本。Windows 下在仓库根目录创建 `.venv`，安装 `backend/requirements.txt`，将[后端配置](backend/.env.example)和[前端配置](frontend/.env.example)分别复制为各自目录的 `.env`。关闭前端演示变量，配置数据库与 JWT，在 `backend/` 执行 `..\.venv\Scripts\python database/manage.py init-db`。回到根目录运行 [.\start-dev.ps1](start-dev.ps1)，前端代理会将 API 交给 `8001` 端口。

## 开发检查

后端：在 `backend/` 执行 `pytest -q`。前端：在 `frontend/` 执行 `npm run quality`，检查代码、[设计变量](frontend/tokens/tokens.json)及生产构建。

本项目用于校园软件演示，不用于医疗诊断，也不能替代专业支持。
