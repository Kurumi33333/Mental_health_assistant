# 心理健康助手 · Agent 开发规范（AGENT_RULES.md）

> 本文件是 AI Agent 在此代码库中进行任何开发、修改、生成操作时必须遵守的核心规范。
> 任何违反本规范的行为均视为不合格输出，应主动纠正后再提交。
>
> **最后更新：2026-03-06**

---

## 目录

1. [项目概览与架构索引](#1-项目概览与架构索引)
2. [技术栈全景（禁止随意新增依赖）](#2-技术栈全景禁止随意新增依赖)
3. [后端开发规范（Python / FastAPI）](#3-后端开发规范python--fastapi)
4. [前端开发规范（React / TypeScript）](#4-前端开发规范react--typescript)
5. [UI / 样式规范（TailwindCSS + shadcn/ui）](#5-ui--样式规范tailwindcss--shadcnui)
6. [数据库与持久层规范](#6-数据库与持久层规范)
7. [API 设计规范](#7-api-设计规范)
8. [安全规范](#8-安全规范)
9. [代码质量底线](#9-代码质量底线)
10. [禁止行为清单（Hard Rules）](#10-禁止行为清单hard-rules)
11. [文件结构速查索引](#11-文件结构速查索引)

---

## 1. 项目概览与架构索引

### 1.1 项目定位

**心理健康助手**是一个基于 AI（Dify）的心理咨询平台，提供：
- 🤖 AI 对话咨询（流式 SSE + 阻塞式双模式）
- 📋 心理量表自测（PHQ-9 抑郁、GAD-7 焦虑、PSS 压力等）
- 📊 数据分析与心理健康趋势追踪
- 👤 用户账户系统（JWT 认证）

### 1.2 架构分层（严格遵守）

```
backend/app/
├── api/v1/          ← HTTP 路由层（只做路由 + 参数绑定，无业务逻辑）
├── services/        ← 业务逻辑层（唯一处理业务规则的地方）
├── repositories/    ← 数据访问层（CRUDBase 泛型基类 + 实例）
├── models/          ← SQLAlchemy ORM 模型
├── schemas/         ← Pydantic v2 输入输出 Schema
├── core/            ← 配置、安全、依赖注入、异常、验证器、常量
├── providers/       ← LLM 服务抽象（Dify 实现）
└── db/              ← 数据库引擎与会话

frontend/src/
├── pages/           ← 页面级组件（路由入口，thin 组件）
├── components/      ← 可复用组件（layout / chat / assessment / common / ui）
├── hooks/           ← 自定义 React Hooks（状态逻辑）
├── services/        ← API 客户端（api.ts 单文件）
├── contexts/        ← React Context（AuthContext / ThemeContext）
├── types/           ← TypeScript 类型定义
└── lib/             ← 工具函数（api-error 等）
```

### 1.3 关键设计原则

| 原则 | 后端体现 | 前端体现 |
|------|----------|----------|
| 单一职责 | API 层不含业务逻辑，Service 层不含 HTTP 概念 | Page 组件只组装，Hook 负责状态，Component 负责渲染 |
| 领域异常隔离 | Service 只抛 `AppError` 子类，`main.py` 统一映射 HTTP | - |
| 单一状态源 | - | `useChatState` 是聊天页唯一状态源 |
| 复用优先 | `CRUDBase` 泛型消除重复 DB 操作 | `useForm` / `TanStack Query` 消除重复状态逻辑 |

---

## 2. 技术栈全景（禁止随意新增依赖）

> ⚠️ **Agent 在引入任何新依赖前，必须先确认现有库是否已能满足需求。**
> 未经明确要求，禁止在 `requirements.txt` 或 `package.json` 中添加新包。

### 2.1 后端依赖（`backend/requirements.txt`）

| 包 | 版本 | 用途 | 复用要点 |
|----|------|------|----------|
| `fastapi` | 0.128.0 | Web 框架 | 路由、依赖注入、参数验证 |
| `uvicorn` | 0.40.0 | ASGI 服务器 | - |
| `SQLAlchemy` | 2.0.27 | ORM | 模型定义、查询构造 |
| `psycopg2-binary` | 2.9.9 | PostgreSQL 驱动 | - |
| `pydantic` | 2.12.5 | 数据验证 | Schema 定义、字段验证 |
| `pydantic_settings` | 2.12.0 | 配置管理 | `BaseSettings` 读取 .env |
| `email-validator` | 2.1.0 | 邮箱验证 | **使用此库而非手写正则** |
| `passlib` | 1.7.4 | 密码哈希 | `CryptContext(schemes=["bcrypt"])` |
| `python_jose` | 3.3.0 | JWT | `jwt.encode / decode` |
| `bcrypt` | 4.0.1 | bcrypt 算法 | 配合 passlib 使用 |
| `httpx` | 0.28.1 | HTTP 客户端 | Dify API 调用（同步+异步） |
| `slowapi` | 0.1.9 | 速率限制 | `@limiter.limit("N/minute")` |
| `python-dotenv` | 1.0.1 | .env 加载 | 已由 pydantic_settings 处理 |

**已有能力，无需新增的场景：**
- 数据验证 → `pydantic`（字段级）+ `core/validators.py`（业务级）
- HTTP 请求 → `httpx`（同步/异步均支持）
- 限流 → `slowapi`
- 邮箱验证 → `email-validator`（已安装，**务必使用**）

### 2.2 前端依赖（`frontend/package.json`）

| 包 | 用途 | 复用要点 |
|----|------|----------|
| `react` + `react-dom` 19 | UI 框架 | - |
| `react-router-dom` 6 | 路由 | `useNavigate`, `useParams`, `<Route>` |
| `@tanstack/react-query` 5 | 服务端状态 | `useQuery`, `useMutation`, `useQueryClient` |
| `framer-motion` 12 | 动画 | `motion.*`, `AnimatePresence` |
| `lucide-react` | 图标 | **所有图标统一用此库** |
| `sonner` | Toast 提示 | `toast.success/error/warning/info` |
| `recharts` | 图表 | `LineChart`, `BarChart`, `PieChart` 等 |
| `react-markdown` + `remark-gfm` | Markdown 渲染 | AI 消息渲染 |
| `isomorphic-dompurify` | XSS 净化 | Markdown HTML 净化 |
| `react-syntax-highlighter` | 代码高亮 | Markdown 内代码块 |
| `@assistant-ui/react` | Chat UI 组件 | 聊天界面基础组件 |
| `@radix-ui/*` | 无障碍 UI 原语 | Dialog, DropdownMenu, Select 等 |
| `tailwind-merge` + `clsx` | className 合并 | 使用封装好的 `cn()` 工具 |
| `class-variance-authority` | 变体样式 | shadcn/ui cva 组件 |

**已有能力，无需新增的场景：**
- 所有图标 → `lucide-react`（禁止引入 react-icons 或其他图标库）
- Toast/通知 → `sonner`（禁止引入 react-toastify 等）
- 图表 → `recharts`（禁止引入 echarts、chart.js 等）
- 动画 → `framer-motion`（禁止引入 react-spring、GSAP 等）
- 对话框/弹窗 → `@radix-ui/react-dialog`（已有）
- 表单 → `hooks/useForm.ts`（项目自有）
- HTTP 请求 → `services/api.ts` 中的 `ApiClient`（禁止在组件内裸用 `fetch`）

---

## 3. 后端开发规范（Python / FastAPI）

### 3.1 代码风格

#### 换行符
```
所有 .py 文件统一使用 LF（\n）换行符。
Windows 环境：在 .gitattributes 中已配置 *.py text eol=lf。
禁止在新文件中使用 CRLF（\r\n）。
```

#### Import 顺序（严格遵循 PEP8）
```python
# 1. 标准库
import json
import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

# 2. 第三方库
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel

# 3. 项目内部
from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.models.user import User
```

**禁止** 将 import 语句放在函数体内部，除非是为了解决循环依赖，此时必须添加注释说明原因。

#### 类型注解
```python
# ✅ 推荐（Python 3.10+ 语法）
def get_user(user_id: int, name: str | None = None) -> User | None:
    ...

# ❌ 禁止混用旧语法
from typing import Optional
def get_user(user_id: int, name: Optional[str] = None) -> Optional[User]:
    ...
```

统一使用 `X | None` 替代 `Optional[X]`，使用 `list[X]` 替代 `List[X]`，使用 `dict[K, V]` 替代 `Dict[K, V]`（Python 3.10+ 内建泛型）。

#### 字符串与时间
```python
# ✅ UTC 时间统一写法
from datetime import datetime, timezone
now = datetime.now(timezone.utc)
naive_utc = datetime.now(timezone.utc).replace(tzinfo=None)  # 供 SQLite 存储

# ❌ 禁止使用（Python 3.12 已弃用）
datetime.utcnow()
```

### 3.2 分层职责规范

#### API 层（`api/v1/*.py`）
```python
# ✅ API 层只做：路由声明 + 参数绑定 + 调用 Service + 返回结果
@router.post("/submit", response_model=AssessmentResultResponse, status_code=201)
def submit_assessment(
    data: AssessmentSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = AssessmentService.submit_assessment(db, current_user, data)
    return result

# ❌ 禁止在 API 层写业务逻辑、直接查询数据库、处理异常
```

#### Service 层（`services/*.py`）
```python
# ✅ Service 层：所有业务规则在此处理，只抛领域异常
from app.core.exceptions import NotFoundError, DomainValidationError

class SomeService:
    @staticmethod
    def do_something(db: Session, user: User, data: SomeSchema):
        if not_valid:
            raise DomainValidationError("业务校验失败")  # ← 领域异常
        ...

# ❌ 禁止在 Service 层抛 HTTPException
from fastapi import HTTPException
raise HTTPException(status_code=404, ...)  # 绝对禁止
```

#### Repository 层（`repositories/`）
```python
# ✅ 优先使用 CRUDBase 方法，避免在 Service 层直接写 db.query()
from app.repositories.instances import user_crud, conversation_crud

user = user_crud.get_or_404(db, id=user_id)
conversations = conversation_crud.get_multi_by_user(db, user_id=user.id, limit=20)

# ❌ 避免（能用 CRUD 基类的情况下）
user = db.query(User).filter(User.id == user_id).first()
```

**CRUDBase 支持的过滤语法（务必掌握）：**
```python
# 等值过滤
crud.get_multi(db, filters={'status': 'active'})
# IN 查询
crud.get_multi(db, filters={'id__in': [1, 2, 3]})
# 大于等于
crud.get_multi(db, filters={'created_at__gte': start_date})
# 大于
crud.get_multi(db, filters={'score__gt': 10})
```

### 3.3 Pydantic Schema 规范

**统一使用 Pydantic v2 风格（`model_config`），禁止 v1 风格（`class Config`）：**

```python
# ✅ Pydantic v2 规范写法
from pydantic import BaseModel, ConfigDict, Field

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # ← v2 风格

    id: int
    email: str
    name: str | None = None
    created_at: datetime

# ❌ 禁止（Pydantic v1 风格，会产生 DeprecationWarning）
class UserResponse(BaseModel):
    class Config:
        from_attributes = True  # ← 绝对禁止
```

**Field 定义规范：**
```python
# ✅ 关键字段必须添加 description，便于 Swagger 文档
name: str = Field(..., description="用户昵称", min_length=2, max_length=100)
category: str | None = Field(None, description="量表分类（depression/anxiety/stress）")
```

### 3.4 异常规范

**后端异常层级（不得破坏）：**
```
AppError（基类）
├── AuthenticationError  → HTTP 401
├── ForbiddenError       → HTTP 403
├── NotFoundError        → HTTP 404
├── ConflictError        → HTTP 409
├── DomainValidationError → HTTP 422
└── ExternalServiceError → HTTP 502
```

```python
# ✅ 使用领域异常
from app.core.exceptions import NotFoundError, DomainValidationError

raise NotFoundError("用户不存在")
raise DomainValidationError(f"答案数量不匹配：期望 {n}，实际 {m}")

# ❌ 禁止直接使用 HTTPException（除非在 API 层有极特殊原因）
```

### 3.5 常量与配置规范

```python
# ✅ 业务常量放 core/constants.py
from app.core.constants import MAX_TITLE_LENGTH, ERR_CONVERSATION_NOT_FOUND

# ✅ 可覆盖的配置放 core/config.py 的 Settings 类
settings = get_settings()
timeout = settings.DIFY_TIMEOUT

# ❌ 禁止魔法数字散落在业务代码中
if len(title) > 20:  # ← 应该引用 MAX_TITLE_LENGTH
    ...
```

### 3.6 日志规范

```python
import logging
logger = logging.getLogger(__name__)

# ✅ 使用结构化日志，%s 格式（不用 f-string，性能更好）
logger.error("保存消息失败: %s", e, exc_info=True)
logger.info("用户 %d 创建会话 %d", user.id, conversation.id)

# ❌ 禁止在 Service/Repository 层使用 print()
print("debug:", something)  # 绝对禁止
```

---

## 4. 前端开发规范（React / TypeScript）

### 4.1 TypeScript 规范

#### 严格类型，拒绝 `any`
```typescript
// ✅ 使用确定类型或 unknown
function handleError(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
}

// ❌ 禁止滥用 any
function handleError(error: any) { ... }  // 禁止
```

#### 类型定义位置
- **API 数据类型** → `frontend/src/types/` 目录下对应文件
- **组件内局部类型** → 直接在组件文件顶部定义 interface
- **共享业务类型** → `types/` 目录

```typescript
// ✅ 类型定义示例（types/assessment.ts 风格）
export interface AssessmentTemplate {
  id: number;
  name: string;
  category: string | null;
  total_questions: number;
  is_active: boolean;
  created_at: string;
}
```

#### 可选链与空值合并
```typescript
// ✅ 推荐
const name = user?.name ?? '匿名用户';
const score = answers.get(questionId) ?? 0;  // 注意：用 ?? 而非 || 处理 0 值

// ❌ 禁止（|| 会误判 0、false、'' 等合法 falsy 值）
const score = answers.get(questionId) || 0;
```

### 4.2 组件规范

#### 文件与组件命名
```
页面组件：PascalCase.tsx，如 ChatPage.tsx、AssessmentListPage.tsx
通用组件：PascalCase.tsx，如 LoadingState.tsx、ErrorBoundary.tsx
Hook：camelCase.ts，如 useChatState.ts、useAssessment.ts
工具函数：camelCase.ts，如 api-error.ts
```

#### 组件职责分层
```
Page 层（pages/）：
  - 只负责组装 Hook + 组件
  - 不写业务逻辑，不直接调用 api
  - 通过 Hook 获取数据和操作

Hook 层（hooks/）：
  - 封装状态管理和副作用
  - 可调用 api，但返回纯状态和操作函数（无 JSX）

Component 层（components/）：
  - 纯渲染，通过 props 接收数据和回调
  - 不直接依赖全局状态（尽量）
```

#### 服务端数据获取：统一使用 TanStack Query
```typescript
// ✅ 服务端状态用 useQuery（自动缓存、重试、加载状态）
const { data: templates, isLoading, error } = useQuery({
  queryKey: ['assessmentTemplates', category],
  queryFn: () => api.getAssessmentTemplates(category),
  staleTime: 5 * 60 * 1000,  // 5分钟内视为新鲜
});

// ✅ 写操作用 useMutation
const mutation = useMutation({
  mutationFn: (data: AssessmentSubmit) => api.submitAssessment(data),
  onSuccess: (result) => {
    queryClient.invalidateQueries({ queryKey: ['assessmentResults'] });
    navigate(`/assessment/result/${result.id}`);
  },
  onError: (error: Error) => toast.error(error.message),
});

// ❌ 禁止在组件内手动管理加载状态来代替 useQuery
const [data, setData] = useState(null);
const [loading, setLoading] = useState(false);
useEffect(() => {
  setLoading(true);
  api.getTemplates().then(setData).finally(() => setLoading(false));
}, []);
```

#### 所有 API 调用必须通过 `api` 实例
```typescript
// ✅ 通过统一的 ApiClient
import { api } from '@/services/api';
const result = await api.submitAssessment(data);

// ❌ 禁止在组件/Hook 中直接裸用 fetch
const res = await fetch('/api/v1/assessments/submit', { ... });
```

### 4.3 Hook 规范

#### useCallback / useMemo 使用原则
```typescript
// ✅ 传给子组件的函数必须用 useCallback 包裹（防止不必要重渲染）
const handleDelete = useCallback(async (id: number) => {
  await api.deleteConversation(id);
}, []);  // 依赖项保持最小

// ✅ 昂贵计算用 useMemo
const sortedResults = useMemo(
  () => results.sort((a, b) => b.completed_at.localeCompare(a.completed_at)),
  [results]
);

// ❌ 不要对简单值使用 useMemo（过度优化）
```

#### 依赖数组规范
```typescript
// ✅ 对不稳定外部函数引用使用 ref 模式（参考 useForm.ts 的 "活引用" 模式）
const onSubmitRef = useRef(onSubmit);
onSubmitRef.current = onSubmit;
const stableCallback = useCallback(() => onSubmitRef.current(...), []);

// ❌ 依赖数组中放置会在每次渲染变化的对象/函数
useEffect(() => { ... }, [someObject]);  // 如果 someObject 每次都是新引用则会无限循环
```

### 4.4 错误处理规范

```typescript
// ✅ 标准错误处理模式
try {
  await someAsyncOperation();
  toast.success('操作成功');
} catch (error: unknown) {
  const msg = error instanceof Error ? error.message : '操作失败';
  toast.error(msg);
  // 仅在 debug 时 console.error，生产不应有冗余 console
  console.error('[ComponentName] 操作失败:', error);
}

// ✅ useQuery 错误处理
const { error } = useQuery({ ... });
if (error) return <ErrorState message={error.message} />;
```

---

## 5. UI / 样式规范（TailwindCSS + shadcn/ui）

### 5.1 组件库层级

```
Level 1 - Radix UI 原语（@radix-ui/*）
    ↓ 封装为
Level 2 - shadcn/ui 组件（components/ui/）
    ↓ 组合为
Level 3 - 业务通用组件（components/common/ 等）
    ↓ 装配为
Level 4 - 页面组件（pages/）
```

**永远从已有的高层级开始复用，不要跳过层级直接用 Radix 原语。**

### 5.2 className 合并工具

```typescript
// ✅ 统一使用 cn() 工具函数
import { cn } from '@/lib/utils';

<div className={cn(
  "base-class",
  condition && "conditional-class",
  className  // 允许外部 override
)} />

// ❌ 禁止字符串拼接
<div className={`base-class ${condition ? 'active' : ''}`} />
```

### 5.3 调色板与主题规范

> 前端任务强制要求：凡涉及 `frontend/src/**/*.tsx` 或 `frontend/src/**/*.css` 的视觉改动，必须先阅读：
> `.github/skills/frontend-style-system/SKILL.md`

本项目使用 **CSS 变量主题系统**（定义在 `index.css`），所有颜色必须引用语义化变量，禁止硬编码颜色值：

```typescript
// ✅ 使用语义化 Tailwind 类（映射到 CSS Variables）
<div className="bg-background text-foreground" />
<button className="bg-primary text-primary-foreground hover:bg-primary/90" />
<span className="text-muted-foreground" />
<div className="border border-border" />
<div className="bg-destructive text-destructive-foreground" />

// ❌ 禁止硬编码颜色（破坏暗色模式）
<div className="bg-white text-black" />
<div className="bg-blue-500" />
<div style={{ color: '#333333' }} />
```

**可使用的语义化颜色 Token：**
| Token | 用途 |
|-------|------|
| `background` | 页面背景 |
| `foreground` | 主文字 |
| `primary` / `primary-foreground` | 主操作色（按钮、链接） |
| `secondary` / `secondary-foreground` | 次级操作色 |
| `muted` / `muted-foreground` | 弱化文字、辅助信息 |
| `accent` / `accent-foreground` | 强调色 |
| `destructive` / `destructive-foreground` | 危险/删除操作 |
| `border` | 边框 |
| `card` / `card-foreground` | 卡片背景 |
| `popover` / `popover-foreground` | 弹出层 |

**圆角统一规范（禁止魔法值）：**
| Token | 推荐用途 |
|-------|----------|
| `--radius-sm` | 标签、小按钮、小输入 |
| `--radius-md` | 默认按钮/输入框 |
| `--radius-lg` | 卡片、抽屉、弹窗 |
| `--radius-xl` | 强调容器 |
| `--radius-pill` | 胶囊按钮/标签 |
| `--radius-bubble` | 对话气泡 |

禁止在业务组件中直接写 `borderRadius: '10px'` 或 `rounded-[13px]` 一类临时值，必须复用统一圆角 token。

### 5.4 动画规范

所有动画统一通过 **Framer Motion** 实现，禁止裸 CSS transition/animation 和 setTimeout 触发动画。

```typescript
// ✅ 使用 Framer Motion
import { motion, AnimatePresence } from 'framer-motion';

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -10 }}
  transition={{ duration: 0.3, ease: 'easeOut' }}
>
  {children}
</motion.div>

// ✅ 列表动画使用 stagger
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

// ❌ 禁止（用 JS 定时器触发动画）
const [visible, setVisible] = useState(false);
useEffect(() => {
  setTimeout(() => setVisible(true), 10);  // hack，禁止
}, []);
```

**动画节奏参考（保持全局一致性）：**
```
入场：duration 0.3s, ease easeOut, y: 20→0
出场：duration 0.2s, ease easeIn, y: 0→-10
列表 stagger：0.05s 间隔
页面过渡：已由 PageTransition 组件统一处理
交互反馈（hover/active）：0.15s 以内
```

### 5.5 图标规范

```typescript
// ✅ 统一使用 lucide-react
import { MessageSquare, BarChart2, User, Trash2, Plus } from 'lucide-react';

<MessageSquare className="w-5 h-5 text-muted-foreground" />

// ❌ 禁止内联 SVG（除非 lucide 中确实没有）
// ❌ 禁止引入其他图标库（react-icons、heroicons 等）
```

### 5.6 响应式设计规范

```typescript
// ✅ 移动优先，按需添加断点
<div className="flex flex-col md:flex-row gap-4" />
<div className="text-sm md:text-base lg:text-lg" />

// ✅ 使用项目已有的 glass 系列 class（定义在 index.css）
<div className="glass" />           // 毛玻璃效果
<div className="glass-elevated" />  // 更强的毛玻璃（卡片用）
```

### 5.7 表单与交互规范

```typescript
// ✅ 所有表单统一使用 useForm Hook
import { useForm, validators } from '@/hooks/useForm';

const { values, handleChange, handleSubmit, isSubmitting } = useForm({
  initialValues: { email: '', password: '' },
  validate: (values) => ({
    email: !values.email ? '邮箱不能为空' : undefined,
    password: validators.password(values.password),
  }),
  onSubmit: async (values) => { ... },
});

// ✅ 提交按钮必须响应 isSubmitting 状态
<Button disabled={isSubmitting}>
  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
  {isSubmitting ? '处理中...' : '提交'}
</Button>
```

### 5.8 加载与空状态规范

```typescript
// ✅ 使用公共组件，保持全局一致
import { LoadingState, EmptyState } from '@/components/common';

if (isLoading) return <LoadingState />;
if (!data?.length) return <EmptyState message="暂无数据" />;
```

---

## 6. 数据库与持久层规范

### 6.1 模型定义规范

```python
# ✅ 标准模型定义（参考 models/assessment.py）
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base

class SomeModel(Base):
    __tablename__ = "some_table"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # 复合索引（多字段查询场景必须添加）
    __table_args__ = (
        Index("ix_some_table_user_created", "user_id", "created_at"),
    )

    def __repr__(self):
        return f"<SomeModel(id={self.id}, user_id={self.user_id})>"
```

### 6.2 查询性能规范

```python
# ✅ 聚合操作必须下推到 SQL（禁止在 Python 中做 sum/count）
from sqlalchemy import func as sa_func

total = db.query(sa_func.count(Model.id)).filter(...).scalar() or 0

# ✅ 需要 EXISTS 语义时，使用 exists() 而非 first()
from sqlalchemy import exists
found = db.query(exists().where(Model.id == some_id)).scalar()

# ❌ 禁止（会加载整行数据）
found = db.query(Model).filter(Model.id == some_id).first() is not None

# ✅ 分页必须使用 offset + limit，禁止全量 all() 后 Python 切片
results = db.query(Model).offset(page * size).limit(size).all()

# ❌ 禁止（全量加载内存再切片）
all_results = db.query(Model).all()
page_results = all_results[offset:offset+limit]
```

### 6.3 SQLite / PostgreSQL 兼容

```python
# ✅ 创建引擎时区分数据库类型
DATABASE_URL = settings.DATABASE_URL
if DATABASE_URL.startswith("sqlite"):
    from sqlalchemy.pool import StaticPool
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_size=10,
        max_overflow=20,
        pool_pre_ping=True,
        pool_recycle=3600,
    )
```

### 6.4 事务规范

```python
# ✅ 多步操作必须在同一事务中（保证原子性）
user_message = Message(...)
db.add(user_message)
db.flush()  # 获取 ID，但不 commit

assistant_message = Message(...)
db.add(assistant_message)
db.commit()  # 一次性提交两条消息

# ❌ 禁止多次 commit 拆分原本应原子的操作
db.add(user_message)
db.commit()  # 第一次 commit
db.add(assistant_message)
db.commit()  # 第二次 commit（如果中间失败会数据不一致）
```

---

## 7. API 设计规范

### 7.1 路由设计

```
GET    /resources          → 列表（分页）
POST   /resources          → 创建（返回 201）
GET    /resources/{id}     → 详情
PATCH  /resources/{id}     → 部分更新
DELETE /resources/{id}     → 删除（返回 204）
POST   /resources/{id}/action → 特殊操作（如 /submit, /change-password）
```

### 7.2 响应规范

```python
# ✅ 所有返回数据必须有 response_model
@router.get("/templates", response_model=list[AssessmentTemplateListResponse])
def get_templates(...): ...

# ✅ 创建操作返回 201
@router.post("/submit", response_model=AssessmentResultResponse, status_code=201)
def submit(...): ...

# ✅ 删除操作返回 204 No Content
@router.delete("/{id}", status_code=204)
def delete(...):
    service.delete(...)
    return None
```

### 7.3 分页规范

```python
# ✅ 统一使用 PaginationParams 依赖
from app.core.deps import get_pagination, PaginationParams

@router.get("/results", response_model=list[ResultResponse])
def get_results(
    pagination: PaginationParams = Depends(get_pagination),
    ...
):
    return service.get_results(limit=pagination.limit, offset=pagination.offset)
```

---

## 8. 安全规范

### 8.1 认证

```python
# ✅ 需要登录的接口
current_user: User = Depends(get_current_user)

# ✅ 可选登录的接口（如公开量表列表）
current_user: User | None = Depends(get_current_user_optional)

# ✅ 鉴权（资源隔离）始终使用 get_by_user_or_404
conversation = conversation_crud.get_by_user_or_404(
    db, id=conversation_id, user_id=current_user.id,
    detail="会话不存在或无权访问"
)
```

### 8.2 输入验证

```python
# ✅ 邮箱验证必须使用 email-validator 库（已安装）
from email_validator import validate_email as _validate_email, EmailNotValidError
try:
    _validate_email(email, check_deliverability=False)
except EmailNotValidError:
    raise ValidationError("邮箱格式无效")

# ✅ 敏感操作接口添加速率限制
@router.post("/login")
@limiter.limit("10/minute")
def login(request: Request, ...): ...
```

### 8.3 前端 XSS 防护

```typescript
// ✅ 渲染用户/AI 产生的 HTML 前必须净化
import DOMPurify from 'isomorphic-dompurify';
const safeHTML = DOMPurify.sanitize(rawContent);

// ✅ Markdown 内容通过 react-markdown 渲染（自动转义）
<ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>

// ❌ 禁止
<div dangerouslySetInnerHTML={{ __html: rawContent }} />
```

---

## 9. 代码质量底线

### 9.1 注释规范

```python
# ✅ 函数必须有 Docstring（关键参数 + 异常）
def submit_assessment(db: Session, user: User, data: AssessmentSubmit) -> AssessmentResultResponse:
    """
    提交量表测评并计算结果。

    Args:
        db: 数据库会话
        user: 当前用户
        data: 包含 template_id 和 answers 的提交数据

    Returns:
        包含总分、等级、建议的测评结果

    Raises:
        NotFoundError: 量表不存在
        DomainValidationError: 答案数量或值不合法
    """
```

```typescript
// ✅ 复杂 Hook 必须有 JSDoc
/**
 * 管理测评页面的完整状态
 *
 * @param templateId - 量表 ID（来自 URL 参数）
 * @returns 模板数据、答题状态、操作方法
 *
 * @example
 * const { template, handleAnswerSelect, handleSubmit } = useAssessment({ templateId });
 */
export function useAssessment({ templateId }: UseAssessmentOptions): UseAssessmentResult {
```

### 9.2 错误不能静默吞掉

```python
# ❌ 禁止空 except
try:
    do_something()
except:  # 绝对禁止
    pass

# ✅ 明确捕获，记录日志
try:
    do_something()
except SpecificError as e:
    logger.warning("操作失败，已降级处理: %s", e)
    return default_value
```

```typescript
// ❌ 禁止
try { ... } catch {}  // 静默吞掉

// ✅ 至少记录日志
try { ... } catch (error) {
  console.error('[Module] 描述:', error);
  // 或向上抛出，或显示 toast
}
```

### 9.3 组件复用性要求

创建新 UI 功能前，**必须先检查以下路径是否已有可复用的内容**：

```
components/common/     ← LoadingState, EmptyState, ErrorState 等通用状态组件
components/ui/         ← shadcn/ui Button, Card, Input, Dialog, Badge 等
components/layout/     ← MainLayout, PageTransition, Sidebar 等布局组件
components/chat/       ← 聊天相关组件
components/assessment/ ← 量表相关组件
components/analytics/  ← 图表分析组件
hooks/                 ← useForm, useChatState, useAssessment, useEditState 等
```

### 9.4 文件长度控制

| 文件类型 | 建议最大行数 | 超出时的处理 |
|---------|-------------|-------------|
| Service 文件（.py） | 400 行 | 按功能拆分为多个 Service |
| API Router（.py） | 200 行 | 拆分路由文件 |
| React 页面组件（.tsx） | 150 行 | 抽离子组件到 components/ |
| React Hook（.ts） | 250 行 | 按职责拆分 Hook |
| 工具/类型文件 | 300 行 | 按领域拆分模块 |

---

## 10. 禁止行为清单（Hard Rules）

以下行为一旦发现，必须立即纠正，不得合并：

### 后端硬禁止
```
❌ 在 Service 层抛出 HTTPException
❌ 在 API 层写业务逻辑或直接 db.query()
❌ 在函数体内 import 标准库（除循环依赖场景）
❌ 使用 datetime.utcnow()（已弃用）
❌ 使用 Pydantic v1 风格 class Config
❌ 在业务代码中 print() 替代 logging
❌ 不加类型注解的新函数/方法
❌ 将 Optional[X] 写成 X = None 而不注明可空类型
❌ 全量 .all() 后 Python 层做聚合/切片
❌ 在新文件使用 CRLF 换行符
❌ 直接在 Service 层 import Session 并自行创建（除流式特殊场景）
```

### 前端硬禁止
```
❌ 在组件/Hook 中裸用 fetch() 替代 api 实例
❌ 使用 || 处理可能为 0 的数值（应用 ??）
❌ 使用 dangerouslySetInnerHTML 渲染动态内容（需 DOMPurify 净化）
❌ 硬编码颜色值（#xxx 或 rgb()）替代 CSS 变量 Token
❌ 引入 lucide-react 以外的图标库
❌ 在 page 组件内写复杂逻辑（应下沉到 Hook）
❌ 手动管理服务端数据的 loading/error 状态（应使用 useQuery）
❌ useState + useEffect 替代 TanStack Query 做数据获取
❌ 使用 setTimeout hack 触发入场动画（应用 Framer Motion）
❌ 绕过 useForm Hook 手写表单状态
❌ 在 useCallback/useEffect 依赖数组中放不稳定对象引用
❌ 扩展新 radix-ui 组件而不通过 shadcn/ui 封装层
```

### 通用硬禁止
```
❌ 未经确认直接新增第三方依赖（需先评估现有库是否满足）
❌ 提交包含真实 API Key、密码、数据库连接字符串的代码
❌ 破坏已有的分层架构（API→Service→Repository→Model）
❌ 引入循环 import（先评估架构，不是打补丁）
❌ 删除或绕过现有的异常处理机制
❌ 将业务常量直接写为魔法数字（必须定义在 constants.py 中）
```

---

## 11. 文件结构速查索引

### 后端关键文件

| 文件 | 职责 | 修改时注意 |
|------|------|-----------|
| `app/main.py` | FastAPI 应用入口、中间件、全局异常处理 | 新增异常处理器需同时在 exceptions.py 添加异常类 |
| `app/core/config.py` | 所有配置从环境变量加载 | 新配置项必须有合理默认值和 validator |
| `app/core/exceptions.py` | 领域异常层级树 | 新业务领域异常继承正确基类 |
| `app/core/constants.py` | 业务常量（非配置） | 所有魔法数字在此定义 |
| `app/core/deps.py` | FastAPI 依赖注入（get_db, get_current_user） | 不要直接在 router 中创建 session |
| `app/core/security.py` | JWT 创建与解码、密码哈希 | 修改 token 格式需同步更新密码修改后失效逻辑 |
| `app/core/validators.py` | 业务层输入验证函数 | 新验证函数统一放此处，复用 |
| `app/repositories/base.py` | CRUDBase 泛型基类 | 新增方法需同时在所有实例上测试 |
| `app/repositories/instances.py` | CRUD 实例注册表 | 新模型需在此注册 crud 实例 |
| `app/providers/base.py` | LLMProvider 抽象接口 | 新 Provider 实现必须遵守接口 |
| `app/providers/dify.py` | Dify 具体实现（Chat + Chatflow 双模式） | 修改流式逻辑需同步更新前端 SSE 解析 |

### 前端关键文件

| 文件 | 职责 | 修改时注意 |
|------|------|-----------|
| `src/App.tsx` | 路由配置、Provider 挂载、懒加载 | 新页面在此添加 Route；Provider 顺序有意义 |
| `src/services/api.ts` | 唯一 API 客户端，所有 HTTP 请求 | 新端点在此添加方法，不要在组件内裸 fetch |
| `src/contexts/AuthContext.tsx` | 全局认证状态 | token 存取统一在此管理 |
| `src/contexts/ThemeContext.tsx` | 暗/亮主题切换 | 需在 App.tsx 中 ThemeProvider 包裹 |
| `src/hooks/useForm.ts` | 通用表单 Hook + validators | 新验证规则添加到 validators 对象 |
| `src/hooks/useChatState.ts` | 聊天页面唯一状态源 | 所有会话操作从此 Hook 暴露 |
| `src/hooks/useAssessment.ts` | 测评页面状态管理 | 测评逻辑改动在此集中 |
| `src/lib/api-error.ts` | API 错误提取与处理 | validateResponse 统一处理 401 事件派发 |
| `src/index.css` | 全局 CSS 变量与工具类 | glass / glass-elevated 等项目特有类在此定义 |
| `src/types/` | TypeScript 类型定义 | 新领域类型按文件分类存放 |

---

*本文件是代码库的"宪法"，任何 Agent 操作必须以此为基准。*
*如有规范不明确的场景，应遵循"最小影响原则"：选择改动最小、最符合现有风格的方案，并在 PR/说明中注明决策依据。*
