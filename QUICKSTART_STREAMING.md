# 🚀 快速启动指南

## 改造已完成！现在可以启动系统测试流式对话功能

---

## 一、启动步骤

### 1. 数据库初始化（仅首次或需要更新时）

```bash
cd backend
python init_db.py
```

如果数据库已存在，只需添加 `updated_at` 字段：

```bash
# Windows
sqlite3 mental_health.db < migrations\add_updated_at_to_messages.sql

# Linux/Mac
sqlite3 mental_health.db < migrations/add_updated_at_to_messages.sql
```

### 2. 启动后端

```bash
cd backend
uvicorn app.main:app --reload
```

后端将运行在: `http://localhost:8000`

### 3. 启动前端

```bash
cd frontend
npm run dev
```

前端将运行在: `http://localhost:5173`

---

## 二、功能测试

### 方式1: 使用 Swagger UI（推荐用于 API 测试）

1. 访问 `http://localhost:8000/docs`
2. 点击右上角 **Authorize** 🔓 按钮
3. 输入账号密码登录
4. 测试接口：

#### 测试流式对话
- 展开 `POST /api/v1/chat/messages`
- 点击 "Try it out"
- 输入请求体：
```json
{
  "conversation_id": null,
  "message": "你好，我最近感觉有些焦虑"
}
```
- 点击 "Execute"
- 观察 SSE 流式响应

### 方式2: 使用 curl 命令

#### 1. 登录获取 token
```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=test@example.com&password=test123456"
```

响应：
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer"
}
```

#### 2. 测试流式对话
```bash
curl -N -X POST "http://localhost:8000/api/v1/chat/messages" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": null,
    "message": "你好，我想了解如何缓解焦虑"
  }'
```

观察 SSE 流式输出：
```
data: {"event":"conversation_id","conversation_id":1}

data: {"event":"message","answer":"你好"}

data: {"event":"message","answer":"，很"}

data: {"event":"message","answer":"高兴"}

data: {"event":"message","answer":"能帮"}

data: {"event":"message","answer":"助你..."}

data: {"event":"message_end","conversation_id":"dify-abc123"}
```

#### 3. 获取会话列表
```bash
curl -X GET "http://localhost:8000/api/v1/chat/conversations" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

响应：
```json
[
  {
    "id": 1,
    "user_id": 1,
    "title": "你好，我想了解如何缓解焦虑",
    "dify_conversation_id": "dify-abc123",
    "created_at": "2025-12-29T10:00:00Z",
    "updated_at": "2025-12-29T10:00:05Z"
  }
]
```

#### 4. 重命名会话
```bash
curl -X PATCH "http://localhost:8000/api/v1/chat/conversations/1" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{"title": "焦虑缓解咨询"}'
```

### 方式3: 使用前端界面

1. 访问 `http://localhost:5173`
2. 注册/登录账号
3. 开始对话
4. 观察 AI 回复的流式显示效果

---

## 三、验证清单

测试以下功能是否正常：

- [ ] 用户登录/注册
- [ ] 创建新会话（发送首条消息）
- [ ] 观察流式回复（逐字显示）
- [ ] 会话标题自动生成
- [ ] 继续已有会话
- [ ] 查看会话列表
- [ ] 查看消息历史
- [ ] 重命名会话
- [ ] Swagger UI 的 Authorize 按钮

---

## 四、常见问题

### Q1: 启动后端时报错 "未找到模块"

**解决**：安装依赖
```bash
cd backend
pip install -r requirements.txt
```

### Q2: Dify API 调用失败

**检查**：
1. `.env` 文件中的 `DIFY_API_KEY` 是否正确
2. `DIFY_BASE_URL` 是否可访问
3. Dify 应用是否已发布

### Q3: 数据库错误

**解决**：重新初始化数据库
```bash
rm mental_health.db  # 删除旧数据库
python init_db.py    # 重新创建
```

### Q4: 前端无法连接后端

**检查**：
1. 后端是否在运行（http://localhost:8000）
2. 前端 API_BASE_URL 配置是否正确
3. CORS 配置是否正确

### Q5: SSE 流式响应不工作

**检查**：
1. 使用 `curl -N` 命令测试（-N 禁用缓冲）
2. 检查 Nginx 配置是否开启了缓冲（需要禁用）
3. 浏览器是否支持 SSE（现代浏览器都支持）

---

## 五、关键文件位置

### 后端
- 主入口: `backend/app/main.py`
- 聊天 API: `backend/app/api/v1/chat.py`
- 聊天服务: `backend/app/services/chat_service.py`
- Dify 客户端: `backend/app/services/dify_client.py`

### 前端
- API 客户端: `frontend/src/services/api.ts`
- 聊天页面: `frontend/src/pages/ChatPage.tsx`

### 文档
- API 文档: `backend/STREAMING_API_GUIDE.md`
- 数据库设计: `backend/DATABASE_DESIGN.md`
- 改造总结: `backend/STREAMING_REFACTOR_SUMMARY.md`

---

## 六、性能监控

### 查看后端日志
```bash
# 后端日志会显示：
INFO: Application startup complete.
INFO: 127.0.0.1:12345 - "POST /api/v1/chat/messages HTTP/1.1" 200 OK
```

### 测试流式延迟
```bash
# 使用 time 命令测试响应时间
time curl -N -X POST "http://localhost:8000/api/v1/chat/messages" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message": "你好"}'
```

---

## 七、开发建议

### 调试流式响应

在 `chat_service.py` 中添加日志：

```python
import logging
logger = logging.getLogger(__name__)

async for event_data in dify_client.send_chat_message_stream(...):
    logger.info(f"收到 Dify 事件: {event_data}")
    # ... 处理事件
```

### 前端调试

在浏览器控制台查看 SSE 事件：

```javascript
// 在 api.ts 中添加
console.log('SSE Event:', data);
```

---

## 八、下一步

✅ 系统已就绪，可以开始使用！

**推荐操作：**
1. 先用 Swagger UI 测试所有 API
2. 再用前端界面测试用户体验
3. 查看数据库确认数据正确保存
4. 根据需求添加额外功能

**可选增强：**
- 添加消息搜索功能
- 实现会话删除
- 支持消息编辑
- 添加消息点赞/反馈
- 实现多轮对话优化

---

## 🎉 开始体验流式对话吧！

有任何问题，请查看详细文档：
- [STREAMING_API_GUIDE.md](STREAMING_API_GUIDE.md)
- [DATABASE_DESIGN.md](DATABASE_DESIGN.md)
- [STREAMING_REFACTOR_SUMMARY.md](STREAMING_REFACTOR_SUMMARY.md)
