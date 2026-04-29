# Copilot Instructions — Mental Health Assistant

## 1. 项目结构与组织方式

本仓库是前后端同仓（monorepo）：

- `backend/`：FastAPI + SQLAlchemy 后端
- `frontend/`：React + TypeScript + Vite 前端
- `docker-compose.yml`：本地/容器化编排
- `REGRESSION_CHECKLIST.md`：手工回归清单

后端采用**分层架构**（API → Service → Repository → Model）并通过 Provider 抽象外部 LLM；前端采用**页面组装 + Hook 管状态 + 组件负责渲染**模式。

## 2. 技术栈与核心依赖

### 后端（Python）

- FastAPI, Uvicorn
- SQLAlchemy 2.x
- Pydantic v2 + pydantic-settings
- python-jose + passlib/bcrypt（JWT 与密码哈希）
- httpx（Dify 调用，含同步/流式）
- slowapi（限流）
- pytest（测试）

### 前端（TypeScript）

- React 19 + React Router
- Vite + TypeScript（`strict: true`）
- TanStack Query
- TailwindCSS + shadcn/ui + Radix UI
- assistant-ui（聊天运行时）
- framer-motion（动效）
- sonner（通知）
- recharts（图表）

## 3. 架构约定（必须遵守）

### 后端分层职责

1. `api/v1/*.py`：只做路由、参数绑定、调用 Service，不写业务规则。
2. `services/*.py`：承载业务逻辑，抛领域异常，不直接暴露 HTTP 细节。
3. `repositories/*.py`：统一 CRUD 访问，优先复用 `CRUDBase`。
4. `providers/*.py`：LLM 抽象层，业务层只依赖 `LLMProvider` 接口。

**示例（API 层薄路由）：**

```python
# backend/app/api/v1/assessment.py
@router.post("/submit", response_model=AssessmentResultResponse, status_code=status.HTTP_201_CREATED)
def submit_assessment(data: AssessmentSubmit, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = AssessmentService.submit_assessment(db, current_user, data)
    return result
```

### 前端职责拆分

1. `pages/`：路由页，主要负责组装，不承载复杂状态逻辑。
2. `hooks/`：状态与副作用（如 `useChatState`、`useMessageCache`）。
3. `components/`：展示与交互组件。
4. `services/api.ts`：统一 API 出口；业务组件不要直接 `fetch`。

**示例（统一 API 封装）：**

```ts
// frontend/src/services/api.ts
private async request<T>(path: string, options = {}): Promise<T> { ... }
```

## 4. 命名与代码风格

### Python 约定

- 文件/函数/变量：`snake_case`
- 类名：`PascalCase`（如 `AuthService`, `AssessmentService`）
- 常量：`UPPER_SNAKE_CASE`（如 `MAX_MESSAGE_LENGTH`）
- 广泛使用类型标注与 `X | None` 联合类型。
- 以中文 docstring 解释模块/方法意图。

### TypeScript/React 约定

- 页面与业务组件文件：`PascalCase.tsx`（如 `ChatPage.tsx`）。
- Hook 文件：`camelCase` 且以 `use` 开头（如 `useChatState.ts`）。
- `components/ui` 内存在 shadcn 风格文件（如 `button.tsx`, `input.tsx`），保持现有命名方式。
- 类型定义集中在 `src/types/*.ts`，接口名 `PascalCase`。
- 路径别名统一使用 `@/`（见 `tsconfig.app.json` 与 `vite.config.ts`）。

**重要：**不同文件存在单双引号/分号风格差异，修改时以**当前文件既有风格**为准，不做无关格式化。

## 5. 注释与文档规范

- 后端：模块级 docstring + 关键方法 docstring（中文为主）。
- 前端：关键 Hook/组件用 JSDoc 注释职责与边界。
- API Schema 字段优先使用 `Field(..., description="...")` 增强可读性与文档质量。

**示例（Schema 描述）：**

```python
# backend/app/schemas/chat.py
message: str = Field(..., min_length=1, max_length=MAX_MESSAGE_LENGTH, description="用户消息内容")
```

## 6. 配置与环境变量管理

- 后端配置统一在 `backend/app/core/config.py`（`BaseSettings` + `.env`）。
- 前端配置通过 `import.meta.env`（如 `VITE_API_BASE_URL`）。
- 使用 `.env.example` 作为模板，真实密钥仅放 `.env`（禁止硬编码）。
- Docker 通过 `docker-compose.yml` 注入环境变量并提供默认值。

## 7. 错误处理与日志模式

### 后端

- 使用领域异常体系：`AppError` 及其子类（`AuthenticationError`、`NotFoundError`、`ExternalServiceError` 等）。
- 在 `app/main.py` 统一映射为 HTTP 响应；业务层避免直接抛 `HTTPException`。
- 外部依赖错误（Dify/LLM）统一包装后上抛。
- 日志使用 `logging.getLogger(__name__)` 与结构化占位符。

**示例（统一异常映射）：**

```python
# backend/app/main.py
@app.exception_handler(ExternalServiceError)
async def external_service_error_handler(request: Request, exc: ExternalServiceError) -> JSONResponse:
    return JSONResponse(status_code=502, content={"detail": exc.detail})
```

### 前端

- API 失败统一经 `lib/api-error.ts` 解析。
- `401` 通过全局事件 `auth:unauthorized` 触发 AuthContext 自动登出。
- 组件中 `catch (error: unknown)` 后转换为可展示消息（toast）。

## 8. 测试策略与组织

- 自动化测试目前集中在后端：`backend/tests/test_*.py` + `conftest.py`。
- 以 API 可达性、认证门禁、聊天流式状态、CORS 为主要覆盖面。
- 常见模式：`monkeypatch` 替换 Service/Provider，隔离外部依赖。
- 前端当前无 `*.test.*` 文件；质量门禁以 `npm run build` + `REGRESSION_CHECKLIST.md` 手工回归为主。

## 9. Copilot 生成代码硬规则

1. **优先复用现有层与工具**：`CRUDBase`、`api.ts`、`useForm`、`useChatState`、`useMessageCache`、`api-error.ts`。
2. **保持分层边界**：不要把业务逻辑塞进 FastAPI 路由或 React 页面组件。
3. **遵循现有异常链路**：后端新增错误优先挂到 `AppError` 体系并由全局处理器映射。
4. **保持聊天单一状态源**：围绕 `useChatState` 与 `ChatRuntimeProvider`，不要引入并行状态通道。
5. **配置与密钥规范**：新配置项进入 `.env.example` + `config.py`/`env.d.ts`，禁止硬编码真实密钥。
6. **仅做任务相关改动**：避免大规模重命名/格式化/跨层重构。

## 10. 前端视觉 Skill 强制规则

- 只要任务涉及前端（`frontend/src/**/*.tsx`、`frontend/src/**/*.css`、页面/组件样式），必须先阅读并遵循：
    - `.github/skills/frontend-style-system/SKILL.md`
- 新增或修改 UI 时，优先复用语义 token 与统一圆角档位，禁止在业务组件中硬编码颜色和圆角魔法值。
- Token 单一真相源为 `frontend/tokens/tokens.json`，消费端只允许使用 `frontend/src/generated/tokens.css` / `frontend/src/generated/tokens.ts` 中已生成的变量与映射。
- 禁止使用未定义 CSS 变量（例如 `var(--text-muted)`、`var(--hover-bg)` 这类未在生成 token 中声明的变量）；提交前需通过 `npm run token:check`。
- `!important` 仅允许用于第三方库样式覆盖且必须附带注释说明原因；禁止在常规组件样式与通用排版中滥用。
- `frontend/src/lib/analytics-config.ts` 中颜色、圆角、阴影必须走 token 或 `design-system` 映射，不允许直接硬编码 hex/rgb/hsl 魔法值。
- `frontend/src/lib/design-system.ts` 与 `frontend/src/index.css` 的阴影值同样必须走 token（`--shadow-*` 或 `TOKENS.light/dark['shadow-*']`），禁止新增 rgba/hsla 阴影字面量。
- 全站毛玻璃参数必须单一真相源：统一复用 `frontend/src/index.css` 的 `--glass-*` 变量与 `.glass-*` 语义类；禁止在业务组件中新增玻璃背景透明度、`backdrop-filter`、玻璃阴影字面量。
- `GlassCard` 的液态玻璃样式属于前端固定玻璃规则的一部分：统一以 `frontend/src/styles/components-glass.css` 中的 `.glass-card`、`.glass-card-interactive`、`.glass-no-border` 为单一真相源，并采用重质感液态玻璃协议（内阴影壳层 + 对角高光 + 核心暗影）。不得在业务组件重复实现近似玻璃协议。
- 输入框液态玻璃样式（Input Capsule Glass）属于固定玻璃规则的一部分：以 `frontend/src/components/chat/MessageInput.tsx` + `frontend/src/components/chat/MessageInput.module.css` 的现有协议为基准（`glass-card + glass-no-border + glass-pill-clip + rounded-[var(--radius-pill)]` + 输入域 token），并优先抽象成可复用基础样式。
- 输入框液态玻璃基础协议默认不包含 hover/浮起动画；hover 阴影、位移、spotlight 等仅可作为可选增强层按需叠加，禁止与基础协议强耦合。
- 输入框液态玻璃增强层（如 `*-interactive`）默认仅允许 `:hover` 触发，禁止 `:focus` / `:focus-within` 触发增强态；键入状态必须保持液态玻璃基态。
- 若输入框需要键盘可访问反馈，必须采用不改变玻璃形态的轻量反馈（例如按钮或控件级 `focus-visible`）；禁止在输入胶囊容器层引入导致“键入即浮起/阴影突变”的 focus 强化。
- 使用 `GlassCard` 时，`edgeHighlight` 默认视为开启；仅在确实需要无边拼接（如侧栏贴边拼接）时才显式关闭并配合 `.glass-no-border`。排查“棕色边框/描边”时，优先检查 `.glass-card::before` / `.glass-card::after` 与 `edgeHighlight` 开关，不要先把问题归因到容器布局或页面缝隙。
- 聊天主布局的左侧竖向导航栏与会话历史侧栏之间采用无边框拼接风格：`VerticalNav` 等相邻布局容器如使用 `.glass-surface`，必须同时复用 `.glass-no-border` 关闭真实边框和伪元素高光边框；禁止只写 `border-r-0`，因为 `.glass-surface::before` 仍会绘制白色边缘线。
- 排查聊天历史侧栏“右侧显示不全 / 快捷操作被裁切”时，禁止只盯单个会话项组件；必须同时核对会话项内部布局、侧栏固定宽度 token、滚动条占位、列表内边距这四层宽度预算。若会话项已改为 overlay 操作栏仍被裁切，优先复查 `frontend/tokens/tokens.json` 中 `chat.sidebar-width` 是否仍不足，而不是继续在局部组件里叠加补丁。
- 对固定宽度侧栏中的“标题 + 时间 + 快捷操作”组合，必须先做横向预算：操作栏若为隐藏态但仍在正常文档流中（例如仅 `opacity: 0` / `pointer-events: none`），仍视为占位元素；只有脱离文档流（如 overlay/absolute）或提升容器宽度 token，才能真正消除挤压与裁切。
- 除 `frontend/tokens/tokens.json`（以及必要的 data URI 内容）外，禁止在前端源码新增颜色字面量；需要新颜色时必须先加 token 再消费。
- 动效参数必须单一真相源：优先复用 `frontend/src/lib/design-system.ts`（`TRANSITIONS`/`MOTION`）与 `frontend/src/lib/motion-config.ts`、`frontend/src/lib/chat-ux-config.ts`，禁止在业务组件重复定义近似动画参数。
- Framer Motion 的 `transition.duration` / `transition.ease` 在业务消费层禁止字面量；统一从中心配置读取（中心配置文件本身除外）。
- 同一视觉域（例如 analytics 卡片组、聊天列表）必须使用同一入场协议：delay step、duration、ease 要来自同一配置源，避免 A/B 组件节奏不一致。
- 网格类 Button 交互（如热力图日期格）必须显式声明 focus-visible contract，不得只依赖 Button 默认焦点样式。
- 日期/热力图类网格对“非当前范围单元”（如非当月）必须统一策略：明确 `disabled` 或一致的 tabbable 规则，禁止隐式可聚焦导致视觉与交互不一致。

## 11. Token 消费强制规则（禁止硬编码）

所有前端样式值必须来自 token，无一例外：

**颜色** — 禁止出现任何 hex / rgb / hsl / rgba 字面量
```css
/* ❌ */
color: #2C3A2E;
background: rgba(251, 247, 242, 0.72);

/* ✅ */
color: var(--chat-text);
background: var(--glass-bg);
```

**间距** — 禁止出现魔法数字，只允许 token 档位
```css
/* ❌ */
padding: 18px;
margin: 13px;

/* ✅ */
padding: var(--space-4);
margin: var(--space-3);
```

**圆角 / 阴影 / 动效** — 同上，全部走 token
```css
/* ❌ */
border-radius: 10px;
box-shadow: 0 4px 12px rgba(0,0,0,0.1);
transition: all 0.25s ease;

/* ✅ */
border-radius: var(--radius-md);
box-shadow: var(--shadow-card);
transition: var(--motion-normal) var(--easing-out);
```

**Tailwind 类中的任意值** — 同样禁止
```tsx
/* ❌ */
<div className="text-[#2C3A2E] p-[18px] rounded-[10px]">

/* ✅ */
<div className="text-chat-text p-4 rounded-md">
```

**新增颜色的唯一合法流程：**
1. 先在 `tokens/tokens.json` 加 token
2. 运行 `npm run token:build` 生成
3. 再在组件中用 `var(--xxx)` 消费

跳过任何一步视为违规，提交前通过 `npm run token:check` 验证。

**侧栏裁切复盘规则：**
- 修复固定宽度侧栏/抽屉/胶囊容器中的显示不全问题时，必须同时验证“局部布局修复”和“父级宽度 token 预算”两层，不能只修改其中一层。
- 若 `token:check` 提示 generated token 文件变更，在 token 真相源已更新的前提下，这属于预期结果；应将生成产物一并纳入提交，而不是误判为校验失败。
