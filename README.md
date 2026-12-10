# 心理健康助手 · 校园情绪记录与支持

同一个校园应用里，学生需要私人的记录空间，教师却只需要知道群体近况。这个项目把两种需求放在不同入口：学生记录心情、完成自评、与助手对话；教师和管理员按各自的权限查看统计，而不是共用一张学生明细表。

![心理健康助手公开入口，包含对话、情绪选择和心理测评](docs/readme/mental-health-landing.jpg)

*前端实际运行截图 · 未登录，不含个人记录*

## 三个入口，各看什么

| 入口 | 可以做什么 |
| --- | --- |
| 学生 | 记录当日情绪、填写测评、查看结果，或新建对话并回到历史会话 |
| 教师 | 在被授权的班级范围查看统计；明细展示受样本数量及脱敏策略约束 |
| 管理员 | 查看管理端分析；后端根据角色、数据保留窗口和细节级别决定能返回什么 |

**两处值得读的实现：** 聊天通过后端 [Provider](backend/app/providers) 接入 Dify，以 SSE 逐段返回回复。校园统计的限制放在[隐私策略服务](backend/app/services/privacy_compliance_service.py)和[教师服务](backend/app/services/teacher_service.py)，不只靠前端隐藏按钮。界面使用 React、TypeScript 和共享[设计变量](frontend/tokens/tokens.json)。

## 本地运行

最快的完整环境是 **Docker Compose**：它启动 PostgreSQL、初始化数据库、运行 FastAPI 与前端。先在根目录把 [.env.example](.env.example) 复制为 `.env`，设置自己的 `POSTGRES_PASSWORD` 和 `SECRET_KEY`；需要真实对话时再填自己的 `DIFY_BASE_URL` 与 `DIFY_API_KEY`。

```bash
docker compose up -d --build
```

打开 `http://localhost` 进入前端，`http://localhost:8000/docs` 查看 API。测评基础数据可用 `docker compose exec backend python database/manage.py init-data` 导入。结束时运行 `docker compose down`。

开发模式可用 [Windows 启动脚本](start-dev.ps1)：先准备根目录 Python 虚拟环境、后端依赖和 `backend/.env`，在后端目录运行 `python database/manage.py init-db`；脚本使用前端 `5273`、后端 `8001`，与 Compose 的端口不同。

## 回归检查

- **聊天：** 在 `backend/` 运行 `pytest tests/test_chat_service.py tests/test_chat_service_stream.py -q`。
- **前端：** 在 `frontend/` 安装依赖后运行 `npm run quality`，检查代码、设计变量与生产构建。
- **接口：** [后端路由](backend/app/api)与 [API 测试](backend/tests/test_api.py)可对照阅读。

本项目用于校园软件工程演示；自评和对话不用于医疗诊断，也不能替代专业支持。
