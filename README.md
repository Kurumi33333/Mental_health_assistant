# 心理健康助手（Mental Health Assistant）

一个前后端同仓的 AI 心理健康助手项目，提供认证、聊天、心理测评、情绪记录与校园分析相关能力。

当前仓库采用 **monorepo** 组织方式：

- `backend/`：FastAPI + SQLAlchemy + Pydantic v2 后端
- `frontend/`：React 19 + TypeScript + Vite 前端
- `docker-compose.yml`：本地容器编排
- `docker-start.bat` / `docker-start.sh`：一键启动脚本

## 功能概览

### 已具备能力

- 用户注册、登录、鉴权（JWT）
- AI 对话与历史消息管理
- SSE 流式聊天输出
- 心理测评相关数据能力
- 情绪记录（Mood Check-in）能力
- 用户个人中心与密码修改
- 学生 / 教师 / 管理员多角色页面访问控制
- 教师 / 管理员分析接口
- 校园隐私合规与 RBAC 数据分级

### 当前工程重点

- 保持聊天主链路稳定
- 保持前后端单一职责边界清晰
- 优先通过 Provider 抽象对接外部 LLM / Dify 能力
- 在保证回归通过的前提下持续迭代前端体验

## 技术栈

### 后端

- FastAPI
- SQLAlchemy 2.x
- Pydantic v2 + pydantic-settings
- python-jose + passlib + bcrypt
- httpx
- slowapi
- sqladmin
- Typer

### 前端

- React 19
- TypeScript（strict）
- Vite
- React Router
- TanStack Query
- TailwindCSS
- Radix UI / shadcn 风格组件
- assistant-ui
- framer-motion
- sonner
- Style Dictionary（设计 token 生成）
- react-calendar
- recharts

## 仓库结构

```text
Mental_health_assistant/
├─ backend/
│  ├─ app/
│  │  ├─ api/              # 路由层
│  │  ├─ core/             # 配置、异常、基础设施
│  │  ├─ db/               # 数据库会话与 Base
│  │  ├─ models/           # SQLAlchemy 模型
│  │  ├─ providers/        # 外部 LLM / Dify Provider 抽象
│  │  ├─ repositories/     # 数据访问层
│  │  ├─ schemas/          # Pydantic Schema
│  │  └─ services/         # 业务逻辑层
│  ├─ database/
│  │  ├─ manage.py         # 数据库 / 初始化管理 CLI
│  │  └─ sqlite_migrations.py
│  ├─ requirements.txt
│  └─ tests/
├─ frontend/
│  ├─ src/
│  │  ├─ components/
│  │  ├─ contexts/
│  │  ├─ generated/        # token 生成产物
│  │  ├─ hooks/
│  │  ├─ pages/
│  │  ├─ services/
│  │  ├─ lib/
│  │  ├─ styles/
│  │  └─ types/
│  ├─ public/
│  ├─ scripts/
│  ├─ tokens/             # 设计 token 真相源
│  └─ package.json
├─ docker-compose.yml
├─ docker-start.bat
├─ docker-start.sh
└─ README.md
```

## 快速开始

### 方式一：Docker Compose 启动

1. 复制根目录环境变量模板：

```bash
cp .env.example .env
```

Windows 用户也可以直接运行：

```bat
docker-start.bat
```

Linux / macOS 用户可以运行：

```bash
sh docker-start.sh
```

或直接使用 Docker Compose：

```bash
docker compose up -d --build
```

启动后默认访问地址：

- 前端：`http://localhost`
- 后端 API：`http://localhost:8000`
- Swagger 文档：`http://localhost:8000/docs`
- 健康检查：`http://localhost:8000/health`

### 方式二：本地开发启动

#### 1. 启动后端

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
```

根据需要编辑 `backend/.env`，至少配置：

- `SECRET_KEY`
- `DATABASE_URL`
- `DIFY_API_KEY`

初始化数据库表：

```bash
python database/manage.py init-db
```

如需导入基础测评数据：

```bash
python database/manage.py init-data
```

启动后端服务：

```bash
python -m app.main
```

#### 2. 启动前端

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

前端开发地址固定为（`frontend/vite.config.ts` 里写了 `port` + `strictPort`，不会自动顺延）：

- `http://localhost:5273`

> 端口为何是 5273：本机 517x 段已被其它项目占用（5173 = lumisle-gallery，5175 = ai-course-kg），
> 故本项目固定使用 5273。改端口需同步 `frontend/vite.config.ts`、`start-dev.ps1` 与后端 `CORS_ORIGINS`。

## 环境变量说明

### 根目录 `.env.example`

用于 `docker-compose.yml` 启动，包含：

- PostgreSQL 账号与密码
- 后端 JWT / Dify / CORS 配置
- 前端 `VITE_API_BASE_URL`

### `frontend/.env.example`

用于本地开发前端，当前最关键配置为：

- `VITE_API_BASE_URL`：必须指向带有 `/api/v1` 前缀的后端 API 根地址，例如 `http://localhost:8000/api/v1`

### `backend/.env.example`

用于本地开发后端，包含：

- `PROJECT_NAME` / `VERSION`
- `DATABASE_URL`
- `SECRET_KEY` / `ALGORITHM`
- `DIFY_API_KEY` / `DIFY_BASE_URL`
- `SQLADMIN_*`
- `CN_*` 校园隐私合规配置

## 常用命令

### 后端

```bash
cd backend

# 查看管理命令帮助
python database/manage.py --help

# 初始化数据库表
python database/manage.py init-db

# 初始化测评数据
python database/manage.py init-data

# 运行 SQLite 迁移脚本
python database/manage.py migrate
```

### 前端

```bash
cd frontend

# 开发模式
npm run dev

# 生成 token 产物
npm run token:build

# 样式 token 一致性检查
npm run token:check

# Lint
npm run lint

# 生产构建
npm run build

# 严格构建（含 token 生成与回查）
npm run build:strict

# 综合质量检查
npm run quality
```

### 前端 Token 与聊天侧栏宽度约定

- 前端视觉 token 的单一真相源是 `frontend/tokens/tokens.json`。
- 聊天历史侧栏固定宽度由 `shared.chat.sidebar-width` 控制，当前值为 `288px`，用于保证“标题 + 时间 + 快捷操作”在固定宽度侧栏中具备足够横向预算。
- 修改 token 后，应执行 `npm run token:check`；如果检查提示 `frontend/src/generated/tokens.css` 与 `frontend/src/generated/tokens.ts` 发生变化，在 token 真相源已更新的前提下，这属于预期结果，需要将生成产物一并提交。
- 若聊天历史侧栏出现“右侧显示不全 / 快捷操作被裁切”，不要只检查单个会话项；应同时核对：
  - 会话项内部是否仍让隐藏态操作栏占据正常文档流；
  - 侧栏宽度 token 是否足够；
  - 滚动容器是否引入了额外 gutter；
  - 列表项左右 padding 是否进一步压缩正文区。
- 修复此类问题时，优先采用“正文区预留 padding + 操作栏 overlay”的策略；若 overlay 后仍裁切，再回到 token 层调整侧栏宽度，而不是继续在局部组件叠加魔法值补丁。

## 测试与回归

### 后端测试

```bash
cd backend
pytest tests/test_api.py -q
pytest tests/test_chat_service.py -q
pytest tests/test_chat_service_stream.py -q
```

### 前端门禁

```bash
cd frontend
npm run token:check
npm run lint
npm run build
```

### 手工回归

当前仓库未单独提供顶层手工回归清单文件，建议至少覆盖以下关键场景：

- 注册 / 登录 / 登出
- 新建会话与历史会话切换
- 流式聊天、停止生成、异常提示
- 心理测评提交与结果展示
- 情绪记录提交流程
- 教师 / 管理员分析页面核心数据展示

## API 与模块说明

### 主要接口域

- 认证：`/api/v1/auth/*`
- 聊天：`/api/v1/chat/*`
- 测评：`/api/v1/assessment/*`
- 情绪记录：`/api/v1/mood/*`
- 教师端分析：`/api/v1/teacher/*`
- 管理员端分析：`/api/v1/admin/*`

### 分层约定

- API 层：仅处理路由、参数绑定与依赖注入
- Service 层：承载业务逻辑与领域规则
- Repository 层：统一数据库访问
- Provider 层：封装外部模型与 Dify 集成

## 校园隐私合规（RBAC / Analytics）

项目内置校园场景的最小必要访问控制：

- 默认优先返回聚合数据
- 教师端不提供实名明细
- 管理员端明细受样本数量阈值限制
- 支持统计保留窗口与过期数据策略

相关后端实现集中在：

- `backend/app/services/privacy_compliance_service.py`
- `backend/app/services/teacher_service.py`
- `backend/app/services/admin_service.py`
- `backend/app/services/assessment_service.py`

## 开发约束摘要

- 后端遵循 API → Service → Repository → Model 分层
- 前端遵循 pages 组装、hooks 管状态、components 负责展示
- 前端样式必须复用设计 token，避免硬编码颜色、圆角、阴影、动效参数
- 业务组件不要直接请求外部接口，统一经前端 API 封装与后端 Provider 边界

## 文档索引

- `README.md`：项目总览与启动说明
- `backend/.env.example`：后端本地开发环境变量模板
- `frontend/.env.example`：前端本地开发环境变量模板
- `.env.example`：Docker Compose 环境变量模板
- `frontend/tokens/tokens.json`：前端设计 token 真相源
- `docker-compose.yml`：容器编排配置
- `docker-start.bat`：Windows 一键启动脚本
- `docker-start.sh`：Linux / macOS 一键启动脚本

## 贡献说明

1. Fork 仓库
2. 新建分支
3. 完成开发与回归
4. 提交 Pull Request

## 免责声明

本项目仅用于学习、研究与工程实践演示，**不能替代专业心理咨询、医疗诊断或危机干预服务**。

如用户存在自伤、自杀、暴力风险或其他紧急情况，应立即联系专业机构、学校辅导体系或当地紧急援助资源。
