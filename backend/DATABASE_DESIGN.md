# 数据库迁移文档

## 一、数据库表结构

### 1. conversations（会话表）

存储用户的所有会话记录，会话由本地系统管理。

```sql
CREATE TABLE conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title VARCHAR(255),                      -- 会话标题（本地管理）
    dify_conversation_id VARCHAR(255),       -- Dify 返回的会话 ID
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_dify_conversation_id (dify_conversation_id)
);
```

**字段说明：**
- `id`: 本地会话 ID（主键）
- `user_id`: 关联的用户 ID
- `title`: 会话标题，由本地生成（取首条消息前20字符）
- `dify_conversation_id`: Dify API 返回的会话 ID，用于维持对话上下文
- `created_at`: 创建时间
- `updated_at`: 更新时间（每次新消息时更新，用于排序）

### 2. messages（消息表）

存储所有的聊天消息记录（用户消息和 AI 回复）。

```sql
CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL,
    sender VARCHAR(20) NOT NULL,              -- 'user' 或 'assistant'
    content TEXT NOT NULL,                    -- 消息内容
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    INDEX idx_conversation_id (conversation_id)
);
```

**字段说明：**
- `id`: 本地消息 ID（主键）
- `conversation_id`: 关联的会话 ID
- `sender`: 消息发送者，枚举值：`user`（用户）/ `assistant`（AI助手）
- `content`: 消息文本内容
- `created_at`: 创建时间
- `updated_at`: 更新时间

### 3. users（用户表）

用户认证和授权信息。

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    
    INDEX idx_email (email)
);
```

## 二、迁移步骤

### 方式 1: 使用 SQL 脚本（已有数据库）

如果数据库已存在，只需为 `messages` 表添加 `updated_at` 字段：

```bash
# SQLite
sqlite3 your_database.db < migrations/add_updated_at_to_messages.sql

# PostgreSQL
psql -U username -d database_name -f migrations/add_updated_at_to_messages.sql

# MySQL
mysql -u username -p database_name < migrations/add_updated_at_to_messages.sql
```

### 方式 2: 使用 Python 脚本初始化

如果是全新数据库，运行初始化脚本：

```bash
cd backend
python init_db.py
```

这将自动创建所有表结构。

## 三、ORM 模型定义

### Conversation 模型

文件：`backend/app/models/conversation.py`

```python
class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    title = Column(String(255), nullable=True)
    dify_conversation_id = Column(String(255), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    user = relationship("User", back_populates="conversations")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")
```

### Message 模型

文件：`backend/app/models/message.py`

```python
class SenderType(str, enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"

class Message(Base):
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"))
    sender = Column(SQLEnum(SenderType), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    conversation = relationship("Conversation", back_populates="messages")
```

## 四、数据流说明

### 1. 新建会话流程

```
前端 -> POST /api/v1/chat/messages (conversation_id=null)
     -> 后端创建新会话记录（title=null）
     -> 保存用户消息
     -> 调用 Dify API（无 conversation_id）
     -> Dify 返回新的 conversation_id
     -> 更新本地会话的 dify_conversation_id
     -> 根据首条消息生成标题并更新
     -> 保存 AI 回复
     -> 返回会话 ID 和流式内容
```

### 2. 继续对话流程

```
前端 -> POST /api/v1/chat/messages (conversation_id=123)
     -> 后端查询会话记录
     -> 获取 dify_conversation_id
     -> 保存用户消息
     -> 调用 Dify API（带 conversation_id）
     -> 流式返回 AI 回复
     -> 保存 AI 回复
     -> 更新会话 updated_at
```

### 3. 会话列表查询

```
前端 -> GET /api/v1/chat/conversations
     -> 后端查询本地 conversations 表
     -> 按 updated_at 倒序排列
     -> 返回会话列表（不调用 Dify）
```

## 五、关键设计说明

### 1. 为什么不依赖 Dify 的会话列表？

- **性能**：本地查询更快，不需要网络请求
- **灵活性**：可以自定义标题、排序、筛选等功能
- **稳定性**：不受 Dify 服务状态影响
- **扩展性**：未来可以轻松切换到其他 AI 服务

### 2. 为什么保留 dify_conversation_id？

- 维持对话上下文记忆
- Dify 需要通过 conversation_id 关联历史消息
- 如果需要，可以在 Dify Studio 中查看对应的会话

### 3. 标题生成策略

- 首次对话时，取用户首条消息的前 20 个字符
- 去除多余空格和换行符
- 用户可以通过 PATCH 接口手动修改标题
- 不使用 Dify 的 `auto_generate_name` 功能

## 六、注意事项

1. **时区处理**：所有时间字段使用 `TIMESTAMP WITH TIME ZONE`
2. **级联删除**：删除用户时，自动删除其会话和消息
3. **索引优化**：为外键和查询频繁的字段添加索引
4. **字段长度**：标题限制 255 字符，内容使用 TEXT 类型
5. **枚举类型**：sender 字段使用枚举保证数据一致性
