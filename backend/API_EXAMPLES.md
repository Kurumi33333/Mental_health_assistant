# API 使用示例

本文档提供完整的 API 调用示例，方便前端开发对接。

## 基础信息

- **Base URL**: `http://localhost:8000/api/v1`
- **认证方式**: JWT Bearer Token
- **请求格式**: JSON
- **响应格式**: JSON

## 一、认证 API

### 1. 用户注册

**端点**: `POST /auth/register`

**请求体**:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "张三"
}
```

**成功响应** (201):
```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "张三",
  "is_active": true,
  "created_at": "2025-12-28T10:00:00Z"
}
```

**错误响应** (400):
```json
{
  "detail": "该邮箱已被注册"
}
```

---

### 2. 用户登录

**端点**: `POST /auth/login`

**请求体**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**成功响应** (200):
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**错误响应** (401):
```json
{
  "detail": "邮箱或密码错误"
}
```

---

### 3. 获取当前用户信息

**端点**: `GET /auth/me`

**请求头**:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**成功响应** (200):
```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "张三",
  "is_active": true,
  "created_at": "2025-12-28T10:00:00Z"
}
```

---

## 二、聊天 API

### 4. 创建会话

**端点**: `POST /chat/conversations`

**请求头**:
```
Authorization: Bearer <token>
```

**请求体**:
```json
{
  "title": "我的第一次咨询"
}
```
> title 可选，默认为 "新对话"

**成功响应** (201):
```json
{
  "id": 1,
  "user_id": 1,
  "title": "我的第一次咨询",
  "dify_conversation_id": null,
  "created_at": "2025-12-28T10:00:00Z",
  "updated_at": "2025-12-28T10:00:00Z"
}
```

---

### 5. 获取会话列表

**端点**: `GET /chat/conversations`

**请求头**:
```
Authorization: Bearer <token>
```

**成功响应** (200):
```json
[
  {
    "id": 1,
    "user_id": 1,
    "title": "我的第一次咨询",
    "dify_conversation_id": "abc123",
    "created_at": "2025-12-28T10:00:00Z",
    "updated_at": "2025-12-28T10:05:00Z"
  },
  {
    "id": 2,
    "user_id": 1,
    "title": "新对话",
    "dify_conversation_id": "def456",
    "created_at": "2025-12-28T11:00:00Z",
    "updated_at": "2025-12-28T11:02:00Z"
  }
]
```

---

### 6. 发送消息（核心接口）

**端点**: `POST /chat/messages`

**请求头**:
```
Authorization: Bearer <token>
```

**请求体**:

*场景一：开始新对话（不提供 conversation_id）*
```json
{
  "message": "你好，我最近有点焦虑。"
}
```

*场景二：在已有会话中继续对话*
```json
{
  "conversation_id": 1,
  "message": "我该怎么缓解？"
}
```

**成功响应** (200):
```json
{
  "conversation_id": 1,
  "dify_conversation_id": "abc123-xyz789",
  "user_message": {
    "id": 1,
    "conversation_id": 1,
    "sender": "user",
    "content": "你好，我最近有点焦虑。",
    "created_at": "2025-12-28T10:00:00Z"
  },
  "assistant_message": {
    "id": 2,
    "conversation_id": 1,
    "sender": "assistant",
    "content": "你好，我理解你现在的感受。焦虑是一种常见的情绪反应...",
    "created_at": "2025-12-28T10:00:02Z"
  }
}
```

**错误响应** (404):
```json
{
  "detail": "会话不存在或无权访问"
}
```

**错误响应** (502):
```json
{
  "detail": "AI 服务调用失败: Dify API 请求超时"
}
```

---

### 7. 获取消息历史

**端点**: `GET /chat/conversations/{conversation_id}/messages`

**请求头**:
```
Authorization: Bearer <token>
```

**路径参数**:
- `conversation_id`: 会话 ID（整数）

**成功响应** (200):
```json
[
  {
    "id": 1,
    "conversation_id": 1,
    "sender": "user",
    "content": "你好，我最近有点焦虑。",
    "created_at": "2025-12-28T10:00:00Z"
  },
  {
    "id": 2,
    "conversation_id": 1,
    "sender": "assistant",
    "content": "你好，我理解你现在的感受。焦虑是一种常见的情绪反应...",
    "created_at": "2025-12-28T10:00:02Z"
  },
  {
    "id": 3,
    "conversation_id": 1,
    "sender": "user",
    "content": "我该怎么缓解？",
    "created_at": "2025-12-28T10:01:00Z"
  },
  {
    "id": 4,
    "conversation_id": 1,
    "sender": "assistant",
    "content": "以下是一些有效的缓解焦虑的方法...",
    "created_at": "2025-12-28T10:01:03Z"
  }
]
```

---

## 三、前端集成示例

### JavaScript/TypeScript (使用 fetch)

```typescript
// 配置
const API_BASE_URL = 'http://localhost:8000/api/v1';
let accessToken = '';

// 1. 登录
async function login(email: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  
  const data = await response.json();
  accessToken = data.access_token;
  
  // 保存到 localStorage
  localStorage.setItem('access_token', accessToken);
  
  return data;
}

// 2. 发送消息
async function sendMessage(message: string, conversationId?: number) {
  const response = await fetch(`${API_BASE_URL}/chat/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      message,
      conversation_id: conversationId || null,
    }),
  });
  
  return response.json();
}

// 3. 获取会话列表
async function getConversations() {
  const response = await fetch(`${API_BASE_URL}/chat/conversations`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
}

// 4. 获取消息历史
async function getMessages(conversationId: number) {
  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/messages`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    }
  );
  
  return response.json();
}
```

### React Hook 示例

```typescript
import { useState, useEffect } from 'react';

function useChat() {
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // 加载会话列表
  useEffect(() => {
    loadConversations();
  }, []);
  
  const loadConversations = async () => {
    const data = await getConversations();
    setConversations(data);
  };
  
  // 加载消息历史
  const loadMessages = async (conversationId: number) => {
    const data = await getMessages(conversationId);
    setMessages(data);
    setCurrentConversation(conversationId);
  };
  
  // 发送消息
  const send = async (message: string) => {
    setLoading(true);
    try {
      const response = await sendMessage(message, currentConversation);
      
      // 更新消息列表
      setMessages(prev => [
        ...prev,
        response.user_message,
        response.assistant_message,
      ]);
      
      // 更新当前会话 ID
      if (!currentConversation) {
        setCurrentConversation(response.conversation_id);
        loadConversations(); // 刷新会话列表
      }
      
      return response;
    } finally {
      setLoading(false);
    }
  };
  
  return {
    conversations,
    messages,
    loading,
    send,
    loadMessages,
  };
}
```

---

## 四、错误处理

### 常见 HTTP 状态码

| 状态码 | 说明 | 场景 |
|--------|------|------|
| 200 | 成功 | 正常响应 |
| 201 | 已创建 | 注册、创建会话 |
| 400 | 请求错误 | 参数不合法、邮箱已存在 |
| 401 | 未授权 | 密码错误、token 无效 |
| 403 | 禁止访问 | 账户被禁用 |
| 404 | 未找到 | 会话不存在 |
| 422 | 验证错误 | 请求体格式错误 |
| 502 | 网关错误 | Dify API 调用失败 |

### 前端错误处理示例

```typescript
async function apiCall(url: string, options: RequestInit) {
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '请求失败');
    }
    
    return response.json();
  } catch (error) {
    console.error('API 调用失败:', error);
    
    // 根据错误类型处理
    if (error.message.includes('token')) {
      // Token 失效，跳转到登录页
      window.location.href = '/login';
    } else {
      // 显示错误提示
      alert(error.message);
    }
    
    throw error;
  }
}
```

---

## 五、最佳实践

1. **Token 管理**
   - 登录后保存 token 到 localStorage
   - 每次请求自动添加 Authorization 头
   - Token 过期时自动跳转登录页

2. **加载状态**
   - 发送消息时显示加载动画
   - 禁用输入框防止重复提交

3. **错误提示**
   - 友好的错误提示信息
   - 网络错误重试机制

4. **性能优化**
   - 会话列表分页加载
   - 消息历史懒加载
   - 考虑使用 WebSocket 实时通信

5. **安全性**
   - 不在前端存储敏感信息
   - HTTPS 加密传输
   - 定期刷新 token
