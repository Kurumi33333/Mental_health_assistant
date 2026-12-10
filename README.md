# 心理健康助手

面向校园场景的心理健康应用，提供情绪记录、自评、流式对话及分角色统计。

## 功能

| 角色 | 功能 |
| --- | --- |
| 学生 | 记录情绪、完成自评、查看历史结果和对话 |
| 教师 | 查看授权班级的统计；明细受样本阈值和脱敏策略限制 |
| 管理员 | 查看管理端分析；返回的数据受角色及保留窗口配置限制 |

对话通过后端 Provider 接入 Dify，由服务端以 SSE 返回；统计权限由后端策略执行。

## 界面预览

![心理健康助手的未登录入口](docs/readme/mental-health-landing.jpg)

前端实际运行截图，不包含个人记录。

## 技术栈

React 19、TypeScript、Vite、Style Dictionary；Python、FastAPI、SQLAlchemy、Dify；Docker Compose、PostgreSQL、Nginx。

## 快速开始

### Docker Compose

需要 Docker 和 Docker Compose v2。从仓库根目录复制 [.env.example](.env.example) 为 `.env`，设置自己的 `POSTGRES_PASSWORD` 和 `SECRET_KEY`。保留 `VITE_API_BASE_URL=/api/v1` 使用同源 API 代理。启用真实对话时，另填 `DIFY_API_KEY` 和 `DIFY_BASE_URL`。

```bash
cp .env.example .env
# 编辑 .env 后启动
docker compose up -d --build
docker compose exec backend python database/manage.py init-data
```

前端为 `http://localhost`，API 文档为 `http://localhost:8000/docs`。最后一条命令用于导入基础测评数据；结束时运行 `docker compose down`。

### 本地前后端开发

需要 Python 3.12、Node.js 22.12+ 和 npm。Windows PowerShell 下，在根目录创建 `.venv`，安装 `backend/requirements.txt`，再将 [后端模板](backend/.env.example) 和 [前端模板](frontend/.env.example) 分别复制到所在目录的 `.env`。配置后端数据库和 JWT 密钥后，在 `backend/` 执行 `..\.venv\Scripts\python database/manage.py init-db`。回到根目录运行 `.\start-dev.ps1`，前端端口为 `5273`，后端为 `8001`。

## 文档与检查

[后端 Provider](backend/app/providers) · [统计隐私策略](backend/app/services/privacy_compliance_service.py) · [前端设计变量](frontend/tokens/tokens.json)

后端在 `backend/` 运行 `pytest -q`；前端在 `frontend/` 运行 `npm ci` 和 `npm run quality`。

本项目用于校园软件演示；自评和对话不用于医疗诊断，也不能替代专业支持。
