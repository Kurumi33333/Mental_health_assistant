# 项目文件树

> 最后更新：2026-03-04（重构后）

## 后端 (backend/app/)

| 层级 | 说明 |
|------|------|
| `api/v1/` | FastAPI 路由：auth / chat / assessment |
| `core/` | 配置、安全、依赖注入、输入验证 |
| `db/` | SQLAlchemy session + base |
| `models/` | ORM 模型：user / conversation / message / assessment |
| **`providers/`** ✅ | **LLM 抽象层（新增）**：`base.py` 定义接口，`dify.py` 为 Dify 实现 |
| `schemas/` | Pydantic schemas，按领域拆分：`conversation.py` / `message.py` / `chat.py` |
| `services/` | 业务逻辑：`chat_service.py` 通过 `LLMProvider` 接口调用 AI，不直接耦合 Dify |

## 关键变更说明

### 🔴 安全
- 根目录新增 `.gitignore`，覆盖 `*.db` / `*.log` / `.env` 等敏感文件
- `backend/` 和 `db_backups/` 的 gitignore 均已生效，数据库文件不入仓

### 🔴 架构：LLM Provider 抽象层
```
backend/app/providers/
├── base.py        # LLMProvider (ABC) + LLMProviderError + ChatResponse
├── dify.py        # DifyProvider implements LLMProvider, DifyClient HTTP 层
└── __init__.py    # get_llm_provider() 工厂函数
```
- `chat_service.py` 现在只依赖 `LLMProvider` 接口
- 切换 AI 平台只需修改 `get_llm_provider()`，业务层零改动
- `services/dify_client.py` 保留为向后兼容垫片

### 🟠 Schema 拆分
- `schemas/conversation.py` — ConversationCreate/Update/Response（从 chat.py 拆出）
- `schemas/message.py` — MessageBase/Response（从 chat.py 拆出）
- `schemas/chat.py` — 仅保留 ChatMessageRequest/Response，re-export 上述两个
- `schemas/crud_schemas.py` → 垫片；`UserAdminUpdate` 归入 `user.py`，`AssessmentResultUpdate` 归入 `assessment.py`

### 🟠 命名整理
- `core/validators_util.py` → `core/validators.py`（旧文件保留为 re-export 垫片）
- `components/chat/MyRuntimeProvider.tsx` → `ChatRuntimeProvider.tsx`
- `components/chat/MyThread.tsx` → `ChatThread.tsx`

### 🟡 常量整合
- `src/constants.ts` → `src/lib/constants.ts`（与 `lib/assessment-constants.ts` 统一放 lib/ 下）
- 旧文件保留为 re-export 垫片

### 🟡 Docs 清理
- 删除 `docs/optimization/`（8 个 AI 作业痕迹文件）
- 删除 `docs/archives/optimization-reports-2024/`（同上重复副本）
- 删除空目录 `docs/analysis/`、`docs/backend/`
