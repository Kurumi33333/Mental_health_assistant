# 心理健康助手后端 API

基于 Dify 的 AI 心理咨询平台后端服务。

## 技术栈

- **Web 框架**: FastAPI
- **ORM**: SQLAlchemy 2.x
- **数据库**: PostgreSQL（也支持 MySQL）
- **认证**: JWT + bcrypt
- **AI 服务**: Dify API

## 快速开始

### 1. 安装依赖

```bash
cd backend
pip install -r requirements.txt
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
cp .env.example .env
```

必须配置的项：
- `DATABASE_URL`: 数据库连接字符串
- `SECRET_KEY`: JWT 密钥（使用 `openssl rand -hex 32` 生成）
- `DIFY_API_KEY`: 你的 Dify API Key

### 3. 初始化数据库

```bash
# 方式一：使用快速脚本（开发环境）
python init_db.py

# 方式二：使用 Alembic 迁移（推荐用于生产）
alembic init alembic
alembic revision --autogenerate -m "Initial migration"
alembic upgrade head
```

### 4. 启动服务

```bash
# 开发模式（热重载）
python -m app.main

# 或使用 uvicorn
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

访问 API 文档：http://localhost:8000/docs

## API 端点

### 认证相关

- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/auth/me` - 获取当前用户信息

### 聊天相关

- `POST /api/v1/chat/conversations` - 创建会话
- `GET /api/v1/chat/conversations` - 获取会话列表
- `POST /api/v1/chat/messages` - 发送消息（核心接口）
- `GET /api/v1/chat/conversations/{id}/messages` - 获取消息历史

## 目录结构

```
backend/
├── app/
│   ├── main.py              # FastAPI 应用入口
│   ├── core/                # 核心配置
│   │   ├── config.py        # 环境变量配置
│   │   ├── security.py      # JWT、密码哈希
│   │   └── deps.py          # 依赖注入
│   ├── db/                  # 数据库
│   │   ├── base.py          # Base 声明
│   │   └── session.py       # 数据库会话
│   ├── models/              # ORM 模型
│   │   ├── user.py
│   │   ├── conversation.py
│   │   └── message.py
│   ├── schemas/             # Pydantic Schemas
│   │   ├── auth.py
│   │   ├── user.py
│   │   └── chat.py
│   ├── services/            # 业务逻辑层
│   │   ├── auth_service.py
│   │   ├── chat_service.py
│   │   └── dify_client.py   # Dify API 封装
│   └── api/
│       └── v1/
│           ├── auth.py      # 认证路由
│           ├── chat.py      # 聊天路由
│           └── router.py    # 路由汇总
├── requirements.txt         # Python 依赖
├── .env.example             # 环境变量示例
└── init_db.py               # 数据库初始化脚本
```

## 核心流程

### 用户注册登录

1. 用户通过 `/auth/register` 注册账号
2. 密码使用 bcrypt 哈希存储
3. 登录时通过 `/auth/login` 获取 JWT token
4. 后续请求在 Header 中携带：`Authorization: Bearer <token>`

### 聊天对话

1. 用户发送消息到 `/chat/messages`
2. 如果是新对话，自动创建 Conversation
3. 用户消息存入 Message 表
4. 后端调用 Dify API 获取 AI 回复
5. AI 回复也存入 Message 表
6. 返回完整的对话记录

## 后续扩展方向

- [ ] 量表评估系统
- [ ] 用户画像与分析
- [ ] 管理员后台
- [ ] WebSocket 实时聊天
- [ ] 流式响应（SSE）
- [ ] 消息搜索与导出

## 开发建议

- 使用 Alembic 管理数据库迁移
- 生产环境务必更换 SECRET_KEY
- 配置 HTTPS 和安全的 CORS 策略
- 添加日志记录和监控
- 实现接口限流和防护

## 已移除

- ❌ 测试脚本（`tests/`）
