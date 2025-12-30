# 心理健康助手 - 开发文档

> 最后更新：2025年12月29日

本文档详细描述项目的架构设计、组件结构、代码规范和开发约定，帮助开发者快速理解并参与项目开发。

---

## 目录

- [项目概述](#项目概述)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [前端架构](#前端架构)
- [后端架构](#后端架构)
- [数据流](#数据流)
- [代码规范](#代码规范)
- [开发约定](#开发约定)
- [API 接口规范](#api-接口规范)
- [数据库设计](#数据库设计)

---

## 项目概述

心理健康助手是一个基于 Dify AI 的智能心理咨询平台，提供 24/7 在线心理健康支持服务。

### 核心功能

| 功能模块 | 状态 | 描述 |
|---------|------|------|
| 用户认证 | ✅ 已完成 | 注册、登录、JWT 认证 |
| 会话管理 | ✅ 已完成 | 创建、列表、切换会话 |
| AI 对话 | ✅ 已完成 | 通过 Dify API 与 AI 交互 |
| 消息历史 | ✅ 已完成 | 存储和查询历史消息 |
| 心理测评 | 📝 计划中 | 量表系统 |
| 数据分析 | 📝 计划中 | 情绪分析与可视化 |

---

## 技术栈

### 前端

| 技术 | 版本 | 用途 |
|-----|------|------|
| React | 19.x | UI 框架 |
| TypeScript | 5.x | 类型安全 |
| Vite | 7.x | 构建工具 |
| React Router | 7.x | 路由管理 |
| TailwindCSS | 3.x | 样式框架 |
| Radix UI | - | 无障碍 UI 组件库 |
| Lucide React | - | 图标库 |

### 后端

| 技术 | 版本 | 用途 |
|-----|------|------|
| Python | 3.11+ | 运行时 |
| FastAPI | 0.109+ | Web 框架 |
| SQLAlchemy | 2.0 | ORM |
| PostgreSQL/MySQL | - | 数据库 |
| Pydantic | 2.x | 数据验证 |
| PyJWT | - | JWT 认证 |
| Dify API | - | AI 对话服务 |

---

## 项目结构

```
Mental_health_assistant/
├── README.md                 # 项目总览
├── DEVELOPMENT.md           # 开发文档（本文件）
│
├── backend/                  # 🔧 后端服务
│   ├── app/                  # 应用主目录
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI 入口
│   │   ├── api/             # API 路由层
│   │   ├── core/            # 核心配置
│   │   ├── db/              # 数据库配置
│   │   ├── models/          # 数据模型
│   │   ├── schemas/         # 数据验证
│   │   └── services/        # 业务逻辑
│   ├── requirements.txt     # Python 依赖
│   ├── init_db.py          # 数据库初始化
│   ├── test_api.py         # API 测试
│   └── *.md                 # 后端文档
│
└── frontend/                 # 🎨 前端应用
    ├── src/                  # 源代码
    │   ├── main.tsx         # React 入口
    │   ├── App.tsx          # 根组件
    │   ├── components/      # 公共组件
    │   ├── contexts/        # React Context
    │   ├── pages/           # 页面组件
    │   ├── services/        # API 服务
    │   ├── lib/             # 工具函数
    │   └── assets/          # 静态资源
    ├── public/              # 公共资源
    ├── package.json         # Node 依赖
    └── *.config.*           # 配置文件
```

---

## 前端架构

### 组件树 (Component Tree)

```
App                           # 根组件 - 路由配置
├── BrowserRouter             # 路由容器
│   └── AuthProvider          # 认证上下文提供者
│       └── Routes            # 路由定义
│           ├── /auth → AuthPage          # 登录/注册页
│           ├── /chat → ProtectedRoute    # 受保护路由
│           │            └── ChatPage     # 聊天主页
│           └── / → Navigate(/chat)       # 默认重定向
```

### 页面组件详情

#### AuthPage (认证页面)

```
AuthPage
├── Card                      # 卡片容器
│   ├── CardHeader
│   │   ├── CardTitle        # 标题：欢迎回来/创建账号
│   │   └── CardDescription  # 描述文本
│   └── CardContent
│       └── Form             # 表单
│           ├── Input (name)     # 姓名（仅注册）
│           ├── Input (email)    # 邮箱
│           ├── Input (password) # 密码
│           ├── Error Message    # 错误提示
│           └── Button (submit)  # 提交按钮
```

#### ChatPage (聊天页面)

```
ChatPage
├── Sidebar (侧边栏)           # w-64, 左侧固定
│   ├── UserInfo              # 用户信息区
│   │   ├── User Icon
│   │   └── User Name
│   ├── NewConversationBtn    # 新建会话按钮
│   ├── ScrollArea            # 会话列表
│   │   └── ConversationList  # 会话项列表
│   │       └── ConversationItem (×n)
│   └── LogoutButton          # 登出按钮
│
└── MainContent (主内容区)     # flex-1, 右侧
    ├── Header                # 顶部标题栏
    │   └── ConversationTitle
    ├── MessageArea           # 消息显示区域
    │   └── ScrollArea
    │       └── MessageList
    │           └── MessageBubble (×n)
    │               ├── Avatar
    │               └── Content
    └── InputArea             # 底部输入区
        ├── Input             # 消息输入框
        └── SendButton        # 发送按钮
```

### 文件结构规范

```
frontend/src/
├── components/               # 🧩 公共/可复用组件
│   └── ui/                   # UI 基础组件 (Radix + shadcn 风格)
│       ├── button.tsx
│       ├── card.tsx
│       ├── input.tsx
│       ├── label.tsx
│       └── scroll-area.tsx
│
├── contexts/                 # 📦 React Context 状态管理
│   └── AuthContext.tsx       # 认证状态上下文
│
├── pages/                    # 📄 页面级组件
│   ├── AuthPage.tsx          # 登录/注册页
│   └── ChatPage.tsx          # 聊天主页
│
├── services/                 # 🔌 API 服务层
│   └── api.ts                # API 客户端封装
│
├── lib/                      # 🛠️ 工具函数
│   └── utils.ts              # 通用工具 (cn 函数等)
│
├── assets/                   # 🎨 静态资源
│   └── (images, fonts, etc.)
│
├── App.tsx                   # 根组件
├── main.tsx                  # 入口文件
└── index.css                 # 全局样式
```

### 状态管理

项目采用 **React Context + useState** 的轻量状态管理方案：

| Context | 文件 | 职责 |
|---------|------|------|
| AuthContext | `contexts/AuthContext.tsx` | 用户认证状态、登录/注册/登出方法 |

#### AuthContext 接口

```typescript
interface AuthContextType {
  user: User | null;           // 当前用户信息
  isAuthenticated: boolean;    // 是否已认证
  isLoading: boolean;          // 认证状态加载中
  login: (email, password) => Promise<void>;
  register: (email, password, name) => Promise<void>;
  logout: () => void;
}
```

---

## 后端架构

### 分层架构

```
┌─────────────────────────────────────────────────────────────┐
│                       API Layer (路由层)                     │
│                     app/api/v1/*.py                         │
├─────────────────────────────────────────────────────────────┤
│                    Service Layer (服务层)                    │
│                    app/services/*.py                        │
├─────────────────────────────────────────────────────────────┤
│                    Model Layer (模型层)                      │
│                     app/models/*.py                         │
├─────────────────────────────────────────────────────────────┤
│                    Database Layer (数据层)                   │
│                      app/db/*.py                            │
└─────────────────────────────────────────────────────────────┘
```

### 目录职责

```
backend/app/
├── main.py                   # 🚀 应用入口
│                             # - FastAPI 实例创建
│                             # - 中间件配置 (CORS)
│                             # - 路由注册
│                             # - 启动事件
│
├── api/                      # 🌐 API 路由层
│   └── v1/                   # v1 版本 API
│       ├── __init__.py
│       ├── router.py         # 路由汇总
│       ├── auth.py           # 认证相关端点
│       └── chat.py           # 聊天相关端点
│
├── core/                     # ⚙️ 核心配置
│   ├── config.py             # 环境配置 (Settings)
│   ├── deps.py               # 依赖注入 (get_db, get_current_user)
│   └── security.py           # 安全相关 (JWT, 密码哈希)
│
├── db/                       # 💾 数据库配置
│   ├── base.py               # SQLAlchemy Base
│   └── session.py            # 数据库会话管理
│
├── models/                   # 📊 SQLAlchemy 模型
│   ├── __init__.py           # 模型导出
│   ├── user.py               # 用户模型
│   ├── conversation.py       # 会话模型
│   └── message.py            # 消息模型
│
├── schemas/                  # 📝 Pydantic 数据验证
│   ├── auth.py               # 认证相关 Schema
│   ├── chat.py               # 聊天相关 Schema
│   └── user.py               # 用户相关 Schema
│
└── services/                 # 🔧 业务逻辑层
    ├── auth_service.py       # 认证业务逻辑
    ├── chat_service.py       # 聊天业务逻辑
    └── dify_client.py        # Dify API 客户端
```

### 模型关系图

```
┌─────────────┐        ┌─────────────────┐        ┌─────────────┐
│    User     │ 1    N │  Conversation   │ 1    N │   Message   │
├─────────────┤────────├─────────────────┤────────├─────────────┤
│ id (PK)     │        │ id (PK)         │        │ id (PK)     │
│ email       │        │ user_id (FK)    │        │ conver_id   │
│ password_   │        │ title           │        │ sender      │
│   hash      │        │ dify_conver_id  │        │ content     │
│ name        │        │ created_at      │        │ created_at  │
│ is_active   │        │ updated_at      │        └─────────────┘
│ created_at  │        └─────────────────┘        
└─────────────┘        
```

---

## 数据流

### 用户认证流程

```
┌──────────┐    1. Register/Login    ┌──────────┐
│ Frontend │ ────────────────────────▶ Backend  │
│ AuthPage │                         │ /auth/*  │
└────┬─────┘                         └────┬─────┘
     │                                    │
     │                                    ▼
     │                            ┌─────────────┐
     │                            │AuthService  │
     │                            │ - 验证用户   │
     │                            │ - 生成 JWT  │
     │                            └──────┬──────┘
     │                                   │
     │◀──────── 2. JWT Token ────────────┘
     │
     ▼
┌─────────────┐
│ localStorage│  存储 Token
│ (token)     │
└─────────────┘
```

### 聊天消息流程

```
┌──────────────┐         ┌──────────────┐         ┌─────────────┐
│   ChatPage   │         │   Backend    │         │  Dify API   │
└──────┬───────┘         └──────┬───────┘         └──────┬──────┘
       │                        │                        │
       │ 1. POST /messages      │                        │
       │ { conversation_id,     │                        │
       │   content }            │                        │
       │───────────────────────▶│                        │
       │                        │                        │
       │                        │ 2. Call Dify API       │
       │                        │───────────────────────▶│
       │                        │                        │
       │                        │◀───────────────────────│
       │                        │ 3. AI Response         │
       │                        │                        │
       │                        │ 4. Save to DB          │
       │                        │ (user_msg + ai_msg)    │
       │                        │                        │
       │◀───────────────────────│                        │
       │ 5. Return messages     │                        │
       │                        │                        │
```

---

## 代码规范

### 通用规范

1. **文件命名**
   - 组件文件：`PascalCase.tsx` (如 `ChatPage.tsx`)
   - 工具/服务：`camelCase.ts` (如 `api.ts`)
   - Python 文件：`snake_case.py` (如 `auth_service.py`)

2. **代码注释**
   - 所有公共函数/方法必须有文档注释
   - 复杂逻辑需添加行内注释
   - API 端点使用 docstring 描述

### 前端规范

#### TypeScript 规范

```typescript
// ✅ Good: 明确的类型定义
interface User {
  id: number;
  email: string;
  name: string;
}

// ✅ Good: 函数参数类型
function handleSubmit(e: React.FormEvent): void {
  e.preventDefault();
  // ...
}

// ❌ Bad: 使用 any
function handleData(data: any) { }
```

#### 组件规范

```tsx
// ✅ Good: 导出默认组件
export default function ComponentName() {
  // 1. Hooks 放在最前面
  const [state, setState] = useState();
  const { user } = useAuth();
  
  // 2. 副作用
  useEffect(() => {}, []);
  
  // 3. 事件处理函数
  const handleClick = () => {};
  
  // 4. 渲染
  return <div>...</div>;
}
```

#### 样式规范

```tsx
// ✅ Good: 使用 TailwindCSS 类名
<div className="flex items-center gap-4 p-4 bg-card rounded-lg">

// ✅ Good: 使用 cn() 合并类名
<button className={cn(
  "px-4 py-2 rounded",
  isActive && "bg-primary text-white"
)}>

// ❌ Bad: 内联样式
<div style={{ display: 'flex' }}>
```

### 后端规范

#### API 端点规范

```python
# ✅ Good: 完整的端点定义
@router.post("/messages", response_model=MessageResponse)
def send_message(
    request: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    发送聊天消息
    
    - **conversation_id**: 会话 ID
    - **content**: 消息内容
    """
    return ChatService.send_message(db, current_user, request)
```

#### Schema 规范

```python
# ✅ Good: 分离不同用途的 Schema
class UserBase(BaseModel):
    """基础字段"""
    email: EmailStr
    name: str | None = None

class UserCreate(UserBase):
    """创建用户"""
    password: str

class UserResponse(UserBase):
    """API 响应"""
    id: int
    is_active: bool
    
    class Config:
        from_attributes = True
```

---

## 开发约定

### Git 提交规范

使用 [Conventional Commits](https://conventionalcommits.org/) 规范：

```
<type>(<scope>): <description>

[optional body]
```

#### Type 类型

| Type | 描述 |
|------|------|
| `feat` | 新功能 |
| `fix` | Bug 修复 |
| `docs` | 文档更新 |
| `style` | 代码格式 (不影响功能) |
| `refactor` | 重构 (非 feat/fix) |
| `test` | 测试相关 |
| `chore` | 构建/工具变更 |

#### 示例

```bash
feat(auth): 添加用户注册功能
fix(chat): 修复消息发送失败的问题
docs(readme): 更新安装说明
refactor(api): 重构认证服务
```

### 分支策略

```
main                    # 主分支 (稳定版本)
├── develop             # 开发分支
├── feature/xxx         # 功能分支
├── bugfix/xxx          # 修复分支
└── release/v1.x        # 发布分支
```

### 环境变量管理

#### 后端 (.env)

```env
# 数据库
DATABASE_URL=postgresql://user:pass@localhost:5432/mental_health

# JWT 密钥
SECRET_KEY=your-super-secret-key-change-in-production

# Dify API
DIFY_API_KEY=your-dify-api-key
DIFY_BASE_URL=https://api.dify.ai

# CORS (逗号分隔多个域名)
CORS_ORIGINS=["http://localhost:5173"]
```

#### 前端

```typescript
// 目前硬编码在 api.ts 中，计划迁移到环境变量
const API_BASE_URL = 'http://localhost:8000/api/v1';

// TODO: 使用 Vite 环境变量
// const API_BASE_URL = import.meta.env.VITE_API_URL;
```

---

## API 接口规范

### 基础信息

| 项目 | 值 |
|-----|-----|
| Base URL | `http://localhost:8000/api/v1` |
| 认证方式 | Bearer Token (JWT) |
| 数据格式 | JSON |

### 认证接口

| 方法 | 路径 | 描述 | 认证 |
|------|------|------|------|
| POST | `/auth/register` | 用户注册 | ❌ |
| POST | `/auth/login` | 用户登录 | ❌ |
| GET | `/auth/me` | 获取当前用户 | ✅ |

### 聊天接口

| 方法 | 路径 | 描述 | 认证 |
|------|------|------|------|
| POST | `/chat/conversations` | 创建会话 | ✅ |
| GET | `/chat/conversations` | 获取会话列表 | ✅ |
| POST | `/chat/messages` | 发送消息 | ✅ |
| GET | `/chat/conversations/{id}/messages` | 获取消息历史 | ✅ |

### 响应格式

#### 成功响应

```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "张三"
}
```

#### 错误响应

```json
{
  "detail": "错误信息描述"
}
```

---

## 数据库设计

### ER 图

```
┌─────────────────────────────────────────────────────────────────┐
│                          Database                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ┌─────────────┐     ┌─────────────────┐     ┌─────────────┐  │
│   │   users     │     │  conversations  │     │  messages   │  │
│   ├─────────────┤     ├─────────────────┤     ├─────────────┤  │
│   │ id          │──┐  │ id              │──┐  │ id          │  │
│   │ email       │  │  │ user_id    ◀────┘  │  │ conver_id ◀─┘  │
│   │ password_   │  └──▶ title           │     │ sender      │  │
│   │   hash      │     │ dify_conver_id  │     │ content     │  │
│   │ name        │     │ created_at      │     │ created_at  │  │
│   │ is_active   │     │ updated_at      │     └─────────────┘  │
│   │ created_at  │     └─────────────────┘                      │
│   └─────────────┘                                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 表结构

#### users (用户表)

| 字段 | 类型 | 约束 | 描述 |
|------|------|------|------|
| id | INT | PK, AUTO | 用户 ID |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 邮箱 |
| password_hash | VARCHAR(255) | NOT NULL | 密码哈希 |
| name | VARCHAR(100) | NULL | 用户昵称 |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | 是否激活 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

#### conversations (会话表)

| 字段 | 类型 | 约束 | 描述 |
|------|------|------|------|
| id | INT | PK, AUTO | 会话 ID |
| user_id | INT | FK(users.id), NOT NULL | 用户 ID |
| title | VARCHAR(255) | NULL | 会话标题 |
| dify_conversation_id | VARCHAR(255) | NULL, INDEX | Dify 会话 ID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMP | NOT NULL, ON UPDATE | 更新时间 |

#### messages (消息表)

| 字段 | 类型 | 约束 | 描述 |
|------|------|------|------|
| id | INT | PK, AUTO | 消息 ID |
| conversation_id | INT | FK(conversations.id), NOT NULL | 会话 ID |
| sender | ENUM('user','assistant') | NOT NULL | 发送者类型 |
| content | TEXT | NOT NULL | 消息内容 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | 创建时间 |

---

## 待办事项 (TODO)

### 高优先级

- [ ] 前端环境变量配置 (`VITE_API_URL`)
- [ ] 添加 loading 状态的骨架屏
- [ ] 添加消息发送失败的重试机制
- [ ] WebSocket 实时消息推送

### 中优先级

- [ ] 用户头像上传功能
- [ ] 会话标题自动生成
- [ ] 消息内容 Markdown 渲染
- [ ] 深色模式支持

### 低优先级

- [ ] 心理测评量表模块
- [ ] 数据统计与分析
- [ ] 多语言支持

---

## 附录

### 相关文档

- [后端 README](backend/README.md)
- [快速启动指南](backend/QUICKSTART.md)
- [API 使用示例](backend/API_EXAMPLES.md)
- [前端设置说明](frontend/SETUP.md)

### 外部资源

- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [React 官方文档](https://react.dev/)
- [Dify API 文档](https://docs.dify.ai/api)
- [TailwindCSS 文档](https://tailwindcss.com/docs)
