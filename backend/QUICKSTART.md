# 快速启动指南

## 前置准备

1. **Python 环境**: Python 3.11+
2. **数据库**: PostgreSQL 或 MySQL
3. **Dify API Key**: 从 [Dify 平台](https://dify.ai) 获取

## 一、安装与配置

### 1. 安装依赖

```bash
cd backend
pip install -r requirements.txt
```

### 2. 创建数据库

**PostgreSQL:**
```sql
CREATE DATABASE mental_health;
```

**MySQL:**
```sql
CREATE DATABASE mental_health CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. 配置环境变量

```bash
# 复制配置文件
cp .env.example .env

# 编辑 .env 文件
notepad .env  # Windows
# 或
vim .env      # Linux/Mac
```

**必须修改的配置:**

```env
# 数据库连接（根据实际情况修改）
DATABASE_URL=postgresql://user:password@localhost:5432/mental_health

# JWT 密钥（生成随机字符串）
SECRET_KEY=生成的随机密钥

# Dify API Key（必填！）
DIFY_API_KEY=你的Dify-API-Key
```

**生成安全的 SECRET_KEY:**

```bash
# 方式一：使用 openssl
openssl rand -hex 32

# 方式二：使用 Python
python -c "import secrets; print(secrets.token_hex(32))"
```

### 4. 初始化数据库

```bash
# 快速方式（开发环境）
python init_db.py
```

## 二、启动服务

```bash
# 方式一：直接运行
python -m app.main

# 方式二：使用 uvicorn（推荐）
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

启动成功后访问：
- **API 文档**: http://localhost:8000/docs
- **健康检查**: http://localhost:8000/health

## 三、测试 API

### 方式一：使用 Swagger UI

访问 http://localhost:8000/docs，在可视化界面中测试。

### 方式二：使用测试脚本

```bash
python test_api.py
```

### 方式三：使用 curl

**1. 注册用户:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123456",
    "name": "测试用户"
  }'
```

**2. 登录获取 token:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123456"
  }'
```

**3. 发送消息（替换 YOUR_TOKEN）:**
```bash
curl -X POST "http://localhost:8000/api/v1/chat/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "message": "你好，我最近有点焦虑。"
  }'
```

## 四、常见问题

### 1. 数据库连接失败

**错误提示**: `could not connect to server`

**解决方案**:
- 检查数据库服务是否启动
- 确认 `.env` 中的 `DATABASE_URL` 配置正确
- PostgreSQL 默认端口: 5432
- MySQL 默认端口: 3306

### 2. Dify API 调用失败

**错误提示**: `Dify API Error [401]`

**解决方案**:
- 检查 `.env` 中的 `DIFY_API_KEY` 是否正确
- 确认 API Key 是否有效且未过期
- 检查网络连接

### 3. JWT Token 无效

**错误提示**: `无法验证凭证`

**解决方案**:
- 确认请求头格式: `Authorization: Bearer <token>`
- 检查 token 是否过期（默认 7 天）
- 重新登录获取新 token

### 4. 导入模块错误

**错误提示**: `ModuleNotFoundError: No module named 'xxx'`

**解决方案**:
```bash
pip install -r requirements.txt
```

## 五、开发建议

### 使用虚拟环境（推荐）

```bash
# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt
```

### 生产部署

1. **使用 Gunicorn + Uvicorn Worker:**
```bash
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

2. **配置 Nginx 反向代理**

3. **启用 HTTPS**

4. **设置环境变量保护**

## 六、下一步

- ✅ 完成基础的登录和聊天功能
- 📝 根据业务需求扩展量表系统
- 🎨 对接前端界面
- 📊 添加数据分析和用户画像
- 🔒 增强安全性和权限控制
- 📈 部署到生产环境

## 获取帮助

如有问题，请查看：
- API 文档: http://localhost:8000/docs
- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [Dify API 文档](https://docs.dify.ai/api)
- [SQLAlchemy 文档](https://docs.sqlalchemy.org/)
