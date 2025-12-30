# 心理健康助手 - AI 咨询平台

基于 Dify 的智能心理咨询平台，提供 24/7 在线心理健康支持服务。

## 📋 项目简介

本项目是一个完整的 AI 心理咨询系统，由以下部分组成：

- **后端**: FastAPI + SQLAlchemy + PostgreSQL + Dify API
- **前端**: React + TypeScript + Vite（待开发）

## 🏗️ 项目结构

```
Mental_health_assistant/
├── backend/              # 后端服务
│   ├── app/
│   │   ├── main.py      # FastAPI 应用入口
│   │   ├── core/        # 核心配置（JWT、数据库等）
│   │   ├── models/      # SQLAlchemy 模型
│   │   ├── schemas/     # Pydantic Schemas
│   │   ├── services/    # 业务逻辑层（含 Dify 客户端）
│   │   └── api/         # API 路由
│   ├── requirements.txt
│   ├── README.md
│   └── QUICKSTART.md    # 快速启动指南
│
└── frontend/            # 前端应用
    ├── src/
    ├── package.json
    └── README.md
```

## ✨ 核心功能

### 已实现（后端）

- ✅ 用户注册与登录（JWT 认证）
- ✅ 会话管理（创建、列表）
- ✅ AI 对话（通过 Dify API）
- ✅ 消息历史存储与查询
- ✅ 完整的 RESTful API

### 计划开发

- 📝 心理测评量表系统
- 📊 用户画像与情绪分析
- 🎨 前端 UI 界面
- 💬 实时聊天（WebSocket）
- 📈 数据统计与可视化
- 👨‍⚕️ 专业咨询师管理后台

## 🚀 快速开始

### 后端服务

详细说明见 [backend/QUICKSTART.md](backend/QUICKSTART.md)

```bash
# 1. 进入后端目录
cd backend

# 2. 安装依赖
pip install -r requirements.txt

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入数据库和 Dify API Key

# 4. 初始化数据库
python init_db.py

# 5. 启动服务
python -m app.main
```

访问 API 文档: http://localhost:8000/docs

### 前端应用（开发中）

```bash
cd frontend
npm install
npm run dev
```

## 📚 文档

- [后端 README](backend/README.md) - 后端架构说明
- [快速启动指南](backend/QUICKSTART.md) - 环境配置与部署
- [API 使用示例](backend/API_EXAMPLES.md) - 完整的 API 调用示例
- [Dify API 文档](https://docs.dify.ai/api) - Dify 官方文档

## 🛠️ 技术栈

### 后端

- **框架**: FastAPI 0.109+
- **数据库**: PostgreSQL / MySQL
- **ORM**: SQLAlchemy 2.0
- **认证**: JWT + bcrypt
- **AI 服务**: Dify API
- **HTTP 客户端**: httpx

### 前端

- **框架**: React 18
- **语言**: TypeScript
- **构建工具**: Vite
- **状态管理**: TBD
- **UI 组件**: TBD

## 📦 安装依赖

### Python 依赖

```bash
cd backend
pip install -r requirements.txt
```

主要依赖:
- fastapi
- uvicorn
- sqlalchemy
- psycopg2-binary (PostgreSQL)
- python-jose (JWT)
- passlib (密码哈希)
- httpx (HTTP 客户端)

### Node.js 依赖

```bash
cd frontend
npm install
```

## 🔧 配置说明

### 环境变量 (.env)

```env
# 数据库
DATABASE_URL=postgresql://user:password@localhost:5432/mental_health

# JWT
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# Dify
DIFY_API_KEY=your-dify-api-key
DIFY_BASE_URL=https://api.dify.ai
```

## 🧪 测试

```bash
# 后端 API 测试
cd backend
python test_api.py

# 或使用 pytest（待完善）
pytest tests/
```

## 📝 API 端点

### 认证

- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/auth/me` - 获取当前用户

### 聊天

- `POST /api/v1/chat/conversations` - 创建会话
- `GET /api/v1/chat/conversations` - 会话列表
- `POST /api/v1/chat/messages` - 发送消息
- `GET /api/v1/chat/conversations/{id}/messages` - 消息历史

详细说明见 [API_EXAMPLES.md](backend/API_EXAMPLES.md)

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

开发流程：
1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

MIT License

## 🔗 相关链接

- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [Dify 官网](https://dify.ai/)
- [SQLAlchemy 文档](https://docs.sqlalchemy.org/)
- [React 官方文档](https://react.dev/)

## 📞 联系方式

如有问题或建议，欢迎通过以下方式联系：

- 提交 GitHub Issue
- Email: [你的邮箱]

---

**注意**: 本项目仅供学习和研究使用，不能替代专业的心理咨询服务。如遇严重心理问题，请寻求专业心理咨询师或医生的帮助。
