# 流式聊天系统 API 文档

## 概述

本系统将 Dify 作为**流式对话引擎**，所有会话管理、标题生成、消息存储都在本地完成。

## 核心改造点

- ✅ 支持 SSE 流式响应
- ✅ 本地管理会话列表和标题
- ✅ 自动生成会话标题（首条消息前20字符）
- ✅ 支持手动重命名会话
- ✅ 完整的消息历史存储
- ✅ OAuth2 标准认证（兼容 Swagger UI）

---

## 一、认证接口

### 1. 用户登录

**端点：** `POST /api/v1/auth/login`

**请求格式：** `application/x-www-form-urlencoded`（OAuth2 标准）

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=user@example.com&password=yourpassword"
```

**响应：**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer"
}
```

### 2. 获取当前用户信息

**端点：** `GET /api/v1/auth/me`

```bash
curl -X GET "http://localhost:8000/api/v1/auth/me" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 二、会话管理接口

### 1. 获取会话列表

**端点：** `GET /api/v1/chat/conversations`

**说明：** 返回当前用户的所有会话，按 `updated_at` 倒序排列

```bash
curl -X GET "http://localhost:8000/api/v1/chat/conversations" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**响应：**
```json
[
  {
    "id": 1,
    "user_id": 2,
    "title": "你好，我想了解一下...",
    "dify_conversation_id": "abc123-def456",
    "created_at": "2025-12-29T10:00:00Z",
    "updated_at": "2025-12-29T10:05:00Z"
  }
]
```

### 2. 创建新会话（可选）

**端点：** `POST /api/v1/chat/conversations`

**说明：** 通常不需要单独调用，发送首条消息时会自动创建会话

```bash
curl -X POST "http://localhost:8000/api/v1/chat/conversations" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "我的新会话"}'
```

### 3. 重命名会话

**端点：** `PATCH /api/v1/chat/conversations/{conversation_id}`

**说明：** 手动修改会话标题

```bash
curl -X PATCH "http://localhost:8000/api/v1/chat/conversations/1" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "心理健康咨询"}'
```

**响应：**
```json
{
  "id": 1,
  "user_id": 2,
  "title": "心理健康咨询",
  "dify_conversation_id": "abc123-def456",
  "created_at": "2025-12-29T10:00:00Z",
  "updated_at": "2025-12-29T10:10:00Z"
}
```

---

## 三、消息接口（核心）

### 1. 发送消息（流式 SSE）

**端点：** `POST /api/v1/chat/messages`

**说明：** 这是推荐的主接口，支持 SSE 流式响应

**请求：**
```bash
curl -N -X POST "http://localhost:8000/api/v1/chat/messages" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": null,
    "message": "你好，我最近感觉有些焦虑"
  }'
```

**请求体参数：**
- `conversation_id`: 会话 ID（可选）
  - `null` 或不传：创建新会话
  - 传入已有 ID：继续该会话
- `message`: 用户消息内容（必填）

**SSE 响应事件：**

#### 事件 1: conversation_id（新会话时）
```
data: {"event":"conversation_id","conversation_id":1}
```

#### 事件 2: message（AI 回复流）
```
data: {"event":"message","answer":"你好"}

data: {"event":"message","answer":"，我"}

data: {"event":"message","answer":"理解"}

data: {"event":"message","answer":"你的感受..."}
```

#### 事件 3: message_end（流结束）
```
data: {"event":"message_end","conversation_id":"dify-abc123"}
```

#### 事件 4: error（错误）
```
data: {"event":"error","message":"AI 服务调用失败: 超时"}
```

### 2. 发送消息（阻塞式）

**端点：** `POST /api/v1/chat/messages/blocking`

**说明：** 兼容旧版的阻塞式接口，等待完整回复后返回

```bash
curl -X POST "http://localhost:8000/api/v1/chat/messages/blocking" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": 1,
    "message": "继续聊天"
  }'
```

**响应：**
```json
{
  "conversation_id": 1,
  "dify_conversation_id": "abc123-def456",
  "user_message": {
    "id": 10,
    "conversation_id": 1,
    "sender": "user",
    "content": "继续聊天",
    "created_at": "2025-12-29T10:05:00Z"
  },
  "assistant_message": {
    "id": 11,
    "conversation_id": 1,
    "sender": "assistant",
    "content": "当然可以，请继续说...",
    "created_at": "2025-12-29T10:05:02Z"
  }
}
```

### 3. 获取会话消息历史

**端点：** `GET /api/v1/chat/conversations/{conversation_id}/messages`

**说明：** 查询指定会话的所有历史消息

```bash
curl -X GET "http://localhost:8000/api/v1/chat/conversations/1/messages" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**响应：**
```json
[
  {
    "id": 1,
    "conversation_id": 1,
    "sender": "user",
    "content": "你好",
    "created_at": "2025-12-29T10:00:00Z"
  },
  {
    "id": 2,
    "conversation_id": 1,
    "sender": "assistant",
    "content": "你好！很高兴为你服务...",
    "created_at": "2025-12-29T10:00:02Z"
  }
]
```

---

## 四、前端集成示例

### TypeScript 示例（流式）

```typescript
import { api } from './services/api';

async function sendMessage(message: string, conversationId?: number) {
  let currentConversationId = conversationId;
  let fullResponse = '';

  await api.sendMessageStream(
    { 
      conversation_id: conversationId, 
      message 
    },
    // onMessage 回调
    (event) => {
      switch (event.event) {
        case 'conversation_id':
          currentConversationId = event.conversation_id;
          console.log('新会话 ID:', currentConversationId);
          break;
        
        case 'message':
          fullResponse += event.answer || '';
          // 更新 UI 显示累积的回复
          updateUI(fullResponse);
          break;
        
        case 'message_end':
          console.log('流结束');
          // 保存消息到本地状态
          saveMessage(currentConversationId, fullResponse);
          break;
      }
    },
    // onError 回调
    (error) => {
      console.error('发送失败:', error);
      showError(error);
    }
  );
}
```

### JavaScript 原生示例

```javascript
async function sendMessage(message, conversationId = null) {
  const response = await fetch('http://localhost:8000/api/v1/chat/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      conversation_id: conversationId,
      message: message
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        
        if (data.event === 'message') {
          console.log('收到回复:', data.answer);
        }
      }
    }
  }
}
```

---

## 五、时序图

### 首次对话流程

```
用户                    前端                    后端                    Dify API
 |                       |                       |                       |
 |-- 输入消息 ----------->|                       |                       |
 |                       |-- POST /messages ---->|                       |
 |                       |   conversation_id=null|                       |
 |                       |                       |                       |
 |                       |                       |-- 创建会话 ----------->|
 |                       |                       |   (无 conversation_id)|
 |                       |                       |                       |
 |                       |<-- SSE: conversation_id=1                     |
 |                       |                       |                       |
 |                       |                       |<----- 流式回复 --------|
 |                       |<-- SSE: message ------|                       |
 |                       |<-- SSE: message ------|                       |
 |                       |<-- SSE: message_end --|                       |
 |                       |                       |                       |
 |                       |                       |-- 保存消息到本地 DB -->|
 |                       |                       |-- 更新 dify_conversation_id
 |                       |                       |-- 生成标题 ----------->|
 |<-- 显示完整回复 -------|                       |                       |
```

### 继续对话流程

```
用户                    前端                    后端                    Dify API
 |                       |                       |                       |
 |-- 输入消息 ----------->|                       |                       |
 |                       |-- POST /messages ---->|                       |
 |                       |   conversation_id=1   |                       |
 |                       |                       |                       |
 |                       |                       |-- 查询会话 ---------->|
 |                       |                       |-- 获取 dify_conversation_id
 |                       |                       |                       |
 |                       |                       |-- 调用 Dify --------->|
 |                       |                       |  (带 conversation_id) |
 |                       |                       |                       |
 |                       |                       |<----- 流式回复 --------|
 |                       |<-- SSE: message ------|                       |
 |                       |<-- SSE: message ------|                       |
 |                       |<-- SSE: message_end --|                       |
 |                       |                       |                       |
 |                       |                       |-- 保存到本地 DB ------>|
 |<-- 显示完整回复 -------|                       |                       |
```

---

## 六、错误处理

### 常见错误码

| 状态码 | 说明 | 处理建议 |
|--------|------|----------|
| 401 | 未授权（token 无效/过期） | 重新登录 |
| 404 | 会话不存在 | 刷新会话列表 |
| 422 | 请求参数错误 | 检查请求体格式 |
| 502 | Dify API 调用失败 | 提示用户重试 |

### SSE 错误事件

```json
{
  "event": "error",
  "message": "AI 服务调用失败: 超时"
}
```

---

## 七、性能优化建议

1. **流式响应**：前端使用 SSE 接口，提供更好的用户体验
2. **会话列表缓存**：本地缓存会话列表，减少请求次数
3. **消息分页**：历史消息较多时，考虑分页加载
4. **错误重试**：网络错误时自动重试（指数退避）

---

## 八、环境配置

### 后端配置（.env）

```env
# Dify API 配置
DIFY_API_KEY=app-xxxxxxxxxxxx
DIFY_BASE_URL=https://api.dify.ai
DIFY_TIMEOUT=60

# 数据库配置
DATABASE_URL=sqlite:///./mental_health.db

# JWT 配置
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=10080
```

---

## 九、Swagger UI 测试

访问 `http://localhost:8000/docs`

1. 点击右上角 **Authorize** 按钮
2. 输入用户名（邮箱）和密码
3. 点击 Authorize
4. 所有接口自动携带 token，可直接测试

---

## 十、总结

### 核心优势

✅ **本地优先**：会话列表、标题、消息都存本地，不依赖 Dify  
✅ **流式体验**：SSE 实时推送，逐字显示 AI 回复  
✅ **标题自动生成**：首条消息智能提取标题  
✅ **灵活扩展**：轻松切换到其他 AI 服务  
✅ **标准认证**：OAuth2 兼容 Swagger UI  

### Dify 只负责

- 生成 AI 回复（流式）
- 维持对话记忆（conversation_id）

### 本地系统负责

- 会话列表展示
- 标题生成和管理
- 消息持久化存储
- 用户认证和授权
