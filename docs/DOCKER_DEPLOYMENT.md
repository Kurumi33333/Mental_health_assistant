# Docker 部署指南

本项目使用 Docker Compose 进行容器化部署，包含前端（Nginx + React）、后端（FastAPI）和数据库（PostgreSQL）三个服务。

## 📋 目录结构

```
Mental_health_assistant/
├── docker-compose.yml          # Docker Compose 编排文件
├── .env.example                # 环境变量模板
├── backend/
│   ├── Dockerfile             # 后端镜像构建文件
│   └── .dockerignore          # 后端构建忽略文件
└── frontend/
    ├── Dockerfile             # 前端镜像构建文件
    ├── nginx.conf             # Nginx 配置文件
    └── .dockerignore          # 前端构建忽略文件
```

## 🚀 快速开始

### 1. 前置要求

确保已安装以下软件：
- Docker (>= 20.10)
- Docker Compose (>= 2.0)

### 2. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，修改以下关键配置：
# - POSTGRES_PASSWORD: 数据库密码
# - SECRET_KEY: JWT 密钥（使用 openssl rand -hex 32 生成）
# - DIFY_API_KEY: Dify AI API 密钥
```

### 3. 启动所有服务

```bash
# 构建并启动所有服务（首次运行或代码更新后）
docker-compose up -d --build

# 后续启动（无需重新构建）
docker-compose up -d
```

### 4. 访问应用

- **前端页面**: http://localhost
- **后端 API**: http://localhost:8000
- **API 文档**: http://localhost:8000/docs

## 📊 服务说明

### 数据库服务 (db)

- **镜像**: postgres:16-alpine
- **端口**: 5432
- **持久化**: postgres_data 卷
- **健康检查**: 每 10 秒检查一次
- **自动重启**: 始终重启

### 后端服务 (backend)

- **基础镜像**: python:3.12-slim
- **端口**: 8000
- **依赖**: 等待数据库健康检查通过
- **健康检查**: 每 30 秒检查 /health 端点
- **自动重启**: 始终重启
- **环境变量**: 
  - DATABASE_URL: 自动连接到 db 服务
  - SECRET_KEY: JWT 加密密钥
  - DIFY_API_KEY: AI 服务密钥

### 前端服务 (frontend)

- **构建**: Node.js 20 多阶段构建
- **服务**: Nginx 1.27-alpine
- **端口**: 80
- **功能**:
  - 提供 React 静态文件
  - 反向代理 `/api` 请求到后端
  - Gzip 压缩
  - SPA 路由支持
- **健康检查**: 每 30 秒检查根路径
- **自动重启**: 始终重启

## 🔧 常用命令

### 查看服务状态

```bash
# 查看所有服务状态
docker-compose ps

# 查看服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db
```

### 停止和重启

```bash
# 停止所有服务
docker-compose stop

# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
```

### 数据管理

```bash
# 查看数据卷
docker volume ls | grep mental_health

# 数据库备份
docker exec mental_health_db pg_dump -U postgres mental_health > backup.sql

# 数据库恢复
docker exec -i mental_health_db psql -U postgres mental_health < backup.sql
```

### 清理和重置

```bash
# 停止并删除所有容器
docker-compose down

# 停止并删除所有容器和数据卷（⚠️ 会删除数据库数据）
docker-compose down -v

# 删除所有镜像
docker-compose down --rmi all
```

## 🔍 健康检查

所有服务都配置了健康检查：

- **数据库**: `pg_isready` 检查
- **后端**: HTTP GET `/health`
- **前端**: HTTP GET `/`

可通过以下命令查看健康状态：

```bash
docker-compose ps
```

## 🛡️ 安全配置

### 生产环境建议

1. **修改默认密码**
   ```bash
   # 生成强密码
   openssl rand -base64 32
   ```

2. **生成安全的 JWT 密钥**
   ```bash
   openssl rand -hex 32
   ```

3. **限制端口暴露**
   - 生产环境建议移除数据库的端口映射
   - 仅暴露前端 80/443 端口

4. **使用 HTTPS**
   - 配置 SSL 证书
   - 修改 nginx.conf 添加 HTTPS 支持

5. **更新 CORS 配置**
   - 修改 `.env` 中的 CORS_ORIGINS 为实际域名

## 📈 监控和日志

### 查看容器资源使用

```bash
docker stats
```

### 查看详细日志

```bash
# 实时查看所有日志
docker-compose logs -f --tail=100

# 查看错误日志
docker-compose logs --tail=50 | grep -i error
```

## 🐛 故障排查

### 后端无法连接数据库

```bash
# 检查数据库是否健康
docker-compose ps db

# 查看数据库日志
docker-compose logs db

# 重启数据库
docker-compose restart db
```

### 前端无法访问后端 API

1. 检查后端服务状态
   ```bash
   docker-compose ps backend
   docker-compose logs backend
   ```

2. 测试后端健康检查
   ```bash
   curl http://localhost:8000/health
   ```

3. 检查 Nginx 配置
   ```bash
   docker exec mental_health_frontend cat /etc/nginx/conf.d/default.conf
   ```

### 容器不断重启

```bash
# 查看容器退出原因
docker-compose ps
docker-compose logs --tail=50 <service-name>

# 查看详细错误信息
docker inspect <container-id>
```

## 🔄 更新应用

```bash
# 1. 拉取最新代码
git pull

# 2. 重新构建并启动
docker-compose up -d --build

# 3. 查看更新日志
docker-compose logs -f
```

## 📦 数据备份策略

建议定期备份数据库：

```bash
#!/bin/bash
# backup.sh - 数据库备份脚本

BACKUP_DIR="./backups"
mkdir -p $BACKUP_DIR

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_$TIMESTAMP.sql"

docker exec mental_health_db pg_dump -U postgres mental_health > $BACKUP_FILE

# 保留最近 7 天的备份
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete

echo "备份完成: $BACKUP_FILE"
```

## 🌐 生产部署清单

- [ ] 修改 .env 中的所有密码和密钥
- [ ] 配置 HTTPS 证书
- [ ] 设置防火墙规则
- [ ] 配置数据库自动备份
- [ ] 设置日志轮转
- [ ] 配置监控告警
- [ ] 更新 CORS 为生产域名
- [ ] 限制数据库端口暴露
- [ ] 配置 CI/CD 自动部署

## 📞 技术支持

如遇到问题，请查看：
1. 服务日志: `docker-compose logs`
2. 健康检查状态: `docker-compose ps`
3. 容器详细信息: `docker inspect <container-name>`

## 📝 附录

### 环境变量说明

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| POSTGRES_DB | 数据库名 | mental_health |
| POSTGRES_USER | 数据库用户 | postgres |
| POSTGRES_PASSWORD | 数据库密码 | postgres |
| SECRET_KEY | JWT 加密密钥 | - |
| DIFY_API_KEY | Dify API 密钥 | - |
| CORS_ORIGINS | 允许的跨域源 | localhost |

### 端口说明

| 服务 | 容器端口 | 主机端口 |
|------|----------|----------|
| frontend | 80 | 80 |
| backend | 8000 | 8000 |
| db | 5432 | 5432 |
