# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 常用命令

### 后端

```bash
cd backend
pip install -r requirements.txt            # 安装依赖
python database/manage.py init-db          # 初始化数据库表
python database/manage.py init-data        # 导入基础测评数据
python database/manage.py migrate          # 运行 SQLite 迁移脚本
python -m app.main                         # 开发模式启动（带热重载，端口 8000）
pytest tests/test_api.py -q                # API 测试
pytest tests/test_chat_service.py -q       # 聊天服务测试
pytest tests/test_chat_service_stream.py -q # 流式聊天测试
```

### 前端

```bash
cd frontend
npm install                                # 安装依赖
npm run dev                                # 开发服务器（localhost:5173）
npm run token:build                        # 从 tokens/tokens.json 生成 CSS/TS 产物
npm run token:check                        # 检查生成产物的漂移
npm run lint                               # ESLint
npm run build                              # tsc + vite build
npm run build:strict                       # token:build → tsc → build → token:check（完整门禁）
npm run quality                            # lint + token:check + build
```

### Docker Compose

```bash
cp .env.example .env                       # 准备环境变量
docker compose up -d --build               # 启动全栈
# 前端: http://localhost
# API 文档: http://localhost:8000/docs
```

## 架构总览

这是一个前后端同仓的校园心理健康助手全栈项目，三角色（学生/教师/管理员），通过 Dify 平台提供 AI 对话能力。

### 后端分层（FastAPI + SQLAlchemy）

- **`backend/app/api/v1/`** — 路由层，仅处理参数绑定与依赖注入，委托给 Service
- **`backend/app/services/`** — 业务逻辑与领域规则（chat_service、assessment_service、mood_service、teacher_service、admin_service、privacy_compliance_service、auth_service）
- **`backend/app/repositories/`** — 通用 CRUD 基类 + 按模型注册的实例（`instances.py`），支持过滤操作符（`__in`、`__gte` 等）
- **`backend/app/providers/`** — LLM 抽象基类 + Dify 实现。业务层只依赖 `LLMProvider` 接口，切换平台时无需改动 Service 层
- **`backend/app/models/`** — SQLAlchemy 模型：User、Conversation、Message、Assessment、MoodCheckin、AuthorizationAuditLog
- **`backend/app/schemas/`** — Pydantic v2 Schema（请求/响应）
- **`backend/app/core/`** — 配置（`config.py`）、JWT/密码（`security.py`）、依赖注入（`deps.py`）、领域异常（`exceptions.py`）
- **`backend/app/admin/sqladmin.py`** — SQLAdmin 管理面板（可选，由 `SQLADMIN_ENABLED` 控制）

领域异常体系：Service 层抛出 `AuthenticationError` / `ForbiddenError` / `NotFoundError` / `ConflictError` / `DomainValidationError` / `ExternalServiceError`，`main.py` 中全局异常处理器统一映射为 HTTP 状态码。

### 前端分层（React 19 + TypeScript strict + Vite）

- **`frontend/src/pages/`** — 路由页，负责编排（懒加载，每个页面独立 chunk）
- **`frontend/src/hooks/`** — 状态机、流程控制、副作用管理
- **`frontend/src/components/`** — UI 纯组件 + 业务组件（按 domain 分目录：chat/、assessment/、analytics/、mood/、common/、layout/、ui/）
- **`frontend/src/services/api.ts`** — `ApiClient` 类，统一封装 fetch + Bearer token + 错误处理，非流式调用的唯一出口。SSE 流式调用也在此实现（跨 chunk 缓冲防拆包）
- **`frontend/src/contexts/AuthContext.tsx`** — 认证状态全局管理
- **`frontend/src/types/`** — 跨模块 TypeScript 类型契约
- **`frontend/src/lib/`** — 工具函数（API 错误处理、palette 配置、shadcn 工具等）

路由权限控制：`App.tsx` 中 `ProtectedRoute`（校验登录态）+ `RoleRoute`（校验角色：student/teacher/admin）。

### 设计 Token 系统

- 视觉 token 真相源：`frontend/tokens/tokens.json`
- 生成产物：`frontend/src/generated/tokens.css` 和 `frontend/src/generated/tokens.ts`
- 修改 token 后必须执行 `npm run token:check`；如果检查提示 generated 文件有变化，需将生成产物一并提交
- 聊天历史侧栏宽度由 `shared.chat.sidebar-width` token 控制（默认 288px）

## 关键约定

- **后端数据流**：API → Service → Repository → Model，禁止跨层调用
- **前端数据流**：Page → Hook → ApiClient → 后端；组件只负责展示，不直接发 fetch
- **LLM 接入**：Service 层只通过 `LLMProvider` 接口调用，不直接依赖 Dify。在 `providers/__init__.py` 的 `get_llm_provider()` 中切换实现
- **前端样式**：必须复用设计 token（`--glass-*`、`--color-*` 等 CSS 变量），禁止硬编码颜色/圆角/阴影/动效参数
- **配色单一源**：所有颜色必须来自 `tokens.css` 生成的 CSS 变量（`--primary`、`--foreground`、`--brand-primary`、`--text-primary` 等），禁止硬编码 `#`/`rgb()`/`hsl()`、禁止 Tailwind 默认色板（`slate`/`gray`/`zinc`）、禁止语义错配（如 `bg-foreground` 当背景）。按钮必须复用 `button.tsx` 的 variant（`cta`/`glow`/`send`/`outline`），不得自创配色。详见 `.kilo/rules/color-token-compliance.md`
- **液态玻璃 UI 协议**：`glass-card` / `input-capsule` / `spotlight` 三类容器已标准化，业务组件应复用现有 class 和 Hook，不要在组件中复制粘贴新的玻璃协议实现。详见 `.roo/skills/liquid-glass-patterns/`
- **SSE 流式聊天**：`sendMessageStream` 使用跨 chunk 缓冲区防止拆包，停止生成通过 `AbortSignal` + 后端 stop API 双重保障

## 校园隐私合规

- 默认返回聚合数据（`aggregate`），教师端不提供实名明细
- 明细展示受样本最小阈值限制（`CN_DETAIL_MIN_STUDENT_COUNT`，默认 5 人）
- 测评数据存在保留窗口（`CN_ANALYTICS_RETENTION_DAYS`），过期数据不参与统计
- 权限变更写入 `AuthorizationAuditLog`（前后快照 + actor + reason）
- 相关服务：`privacy_compliance_service.py`、`teacher_service.py`、`admin_service.py`
