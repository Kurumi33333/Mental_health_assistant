# 心理健康助手 - AI 咨询平台

基于 Dify 的智能心理咨询平台，提供 24/7 在线心理健康支持服务。

## 📋 项目简介

本项目是一个完整的 AI 心理咨询系统，由以下部分组成：

- **后端**: FastAPI + SQLAlchemy + PostgreSQL + Dify API
- **前端**: React + TypeScript + Vite（已上线聊天主流程，持续迭代）

## 🏗️ 项目结构

```
Mental_health_assistant/
├── backend/              # 后端服务
│   ├── app/
│   │   ├── main.py      # FastAPI 应用入口
│   │   ├── core/        # 核心配置（JWT、数据库等）
│   │   ├── models/      # SQLAlchemy 模型
│   │   ├── schemas/     # Pydantic Schemas
│   │   ├── services/    # 业务逻辑层（含 Dify 客户端）
│   │   └── api/         # API 路由
│   ├── requirements.txt
│   ├── README.md
│   └── QUICKSTART.md    # 快速启动指南
│
└── frontend/            # 前端应用
    ├── src/
    ├── package.json
    └── README.md
```

## ✨ 核心功能

### 已实现（后端 + 前端核心）

- ✅ 用户注册与登录（JWT 认证）
- ✅ 会话管理（创建、列表）
- ✅ AI 对话（SSE 流式 + Dify Provider 边界）
- ✅ 消息历史存储与查询
- ✅ 完整的 RESTful API
- ✅ 前端聊天主链路（欢迎态、流式消息、停止生成、建议问题）
- ✅ 中断一致性（停止后忽略迟到 token、首 token 前停止有明确反馈）

### 持续迭代（当前主线）

- 🛡️ 稳定性优先：每批次必须通过前后端回归门禁
- 🔌 可外包能力优先走 Dify：停止生成、建议问题等统一经 Provider
- 🎯 体验增强后置：在不引入第二状态通道前提下做前端体验升级

### 规划中能力

- 📝 心理测评量表系统
- 📊 用户画像与情绪分析
- 💬 实时聊天（WebSocket）
- 📈 数据统计与可视化
- 👨‍⚕️ 专业咨询师管理后台

## 🧭 前端演进目标（对标 OpenWebUI 级别）

达成顺序固定为：**先稳系统，再扩展 Dify 外包能力，最后做体验跃迁**。

### 阶段 A：稳定性达标（Gate First）

- 目标：核心聊天链路在成功/失败/中断三类场景可重复通过。
- 验收门槛：
    - 后端：`pytest backend/tests/test_api.py -q` 通过
    - 前端：`npm run build`（frontend）通过
    - 手工：按 `REGRESSION_CHECKLIST.md` 完成回归

### 阶段 B：能力外包收敛（Provider First）

- 目标：可外包能力优先交给 Dify，业务层不直连模型 HTTP。
- 范围：stop generation、suggested questions、后续可扩展的检索/工具调用能力。
- 约束：保持单一聊天状态源，不新增平行通道。

### 阶段 C：OpenWebUI 级前端体验（UX Upgrade）

- 目标：在稳定基线下逐步靠近 OpenWebUI 级体验，而非一次性重构。
- 里程碑：
    - 信息架构：会话管理、消息操作、输入区交互一致性
    - 体验细节：动效参数化、可访问性（reduced motion）、错误可理解性
    - 可扩展性：配置驱动的运行时策略，支持后续功能无痛扩展

> 说明：本项目采用“小步快跑 + 强门禁”策略，不追求一次性大改版。

## 🚀 快速开始

### 后端服务

详细说明见 [backend/QUICKSTART.md](backend/QUICKSTART.md)

```bash
# 1. 进入后端目录
cd backend

# 2. 安装依赖
pip install -r requirements.txt

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入数据库和 Dify API Key

# 4. 初始化数据库
python init_db.py

# 5. 启动服务
python -m app.main
```

访问 API 文档: http://localhost:8000/docs
（启用 SQLAdmin 后）访问管理面板: http://localhost:8000/sqladmin

### 前端应用

```bash
cd frontend
npm install
npm run dev
```

## 📚 文档

- [后端 README](backend/README.md) - 后端架构说明
- [快速启动指南](backend/QUICKSTART.md) - 环境配置与部署
- [API 使用示例](backend/API_EXAMPLES.md) - 完整的 API 调用示例
- [Dify API 文档](https://docs.dify.ai/api) - Dify 官方文档

## 🛠️ 技术栈

### 后端

- **框架**: FastAPI 0.109+
- **数据库**: PostgreSQL / MySQL
- **ORM**: SQLAlchemy 2.0
- **认证**: JWT + bcrypt
- **AI 服务**: Dify API
- **HTTP 客户端**: httpx

### 前端

- **框架**: React 18
- **语言**: TypeScript
- **构建工具**: Vite
- **状态管理**: Hook + assistant-ui runtime（单一聊天状态源）
- **UI 组件**: TailwindCSS + 组件化动效封装（持续完善）

## 📦 安装依赖

### Python 依赖

```bash
cd backend
pip install -r requirements.txt
```

主要依赖:
- fastapi
- uvicorn
- sqlalchemy
- psycopg2-binary (PostgreSQL)
- python-jose (JWT)
- passlib (密码哈希)
- httpx (HTTP 客户端)

### Node.js 依赖

```bash
cd frontend
npm install
```

## 🔧 配置说明

### 环境变量 (.env)

```env
# 数据库
DATABASE_URL=postgresql://user:password@localhost:5432/mental_health

# JWT
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# Dify
DIFY_API_KEY=your-dify-api-key
DIFY_BASE_URL=https://api.dify.ai

# SQLAdmin
SQLADMIN_ENABLED=false
SQLADMIN_BASE_URL=/sqladmin
SQLADMIN_SESSION_SECRET=your-sqladmin-session-secret
SQLADMIN_HTTPS_ONLY=false

# 校园隐私合规（RBAC / Analytics）
CN_CAMPUS_PRIVACY_ENABLED=true
CN_RBAC_DEFAULT_DETAIL_LEVEL=aggregate
CN_DETAIL_MIN_STUDENT_COUNT=5
CN_ANALYTICS_RETENTION_DAYS=365
CN_RETENTION_DELETE_ENABLED=false
```

## 🔐 校园隐私合规（RBAC）说明

- **最小必要访问**：`/api/v1/teacher/overview` 与 `/api/v1/admin/overview` 默认仅返回聚合统计（`detail_level=aggregate`）。
- **分级展示**：
  - 教师端仅支持 `aggregate/masked`，不允许实名级别；
  - 管理员端支持 `aggregate/masked/identified`，但当样本人数低于 `CN_DETAIL_MIN_STUDENT_COUNT` 时强制降级为聚合。
- **数据保留与删除**：
  - 统计默认仅使用 `CN_ANALYTICS_RETENTION_DAYS` 范围内的测评数据；
  - `CN_RETENTION_DELETE_ENABLED=true` 时，会在统计读取路径执行过期数据删除。
- **前端披露位置**：教师看板、管理员中心、数据分析页均展示合规提示文案。
- **后端主要落点**：
  - `backend/app/services/privacy_compliance_service.py`
  - `backend/app/services/teacher_service.py`
  - `backend/app/services/admin_service.py`
  - `backend/app/services/assessment_service.py`

## 🧪 测试

```bash
# 后端 API 回归（建议）
cd backend
pytest tests/test_api.py -q

# 前端构建门禁
cd ../frontend
npm run token:check
npm run build
```

> `npm run token:check` 现已包含 token 漂移检查 + 前端样式一致性门禁（圆角/阴影/动效旧写法回退拦截）。

## 📝 API 端点

### 认证

- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/auth/me` - 获取当前用户

### 聊天

- `POST /api/v1/chat/conversations` - 创建会话
- `GET /api/v1/chat/conversations` - 会话列表
- `POST /api/v1/chat/messages` - 发送消息
- `GET /api/v1/chat/conversations/{id}/messages` - 消息历史

### RBAC 分析看板合同（冻结）

管理员 `/api/v1/admin/overview` 与教师 `/api/v1/teacher/overview` 共享以下核心字段：

- `contract_version`：当前为 `rbac-analytics-v1`
- `semantics`：固定语义声明（`latest_valid_record`、窗口聚合、风险计数、覆盖率定义）
- `window_days`：聚合窗口天数（教师端固定 30；管理员端由 `days` 参数指定）
- `risk_band_counts`：`high | medium | low | unknown`
- `coverage`：`covered_students`、`total_students`、`coverage_rate`
- `students[]`：每个学生基于**最新有效测评**（`result_level` 非空）计算 `risk_bucket`

冻结语义：

1. 学生状态记录：按 `completed_at` 倒序选择“最新有效测评”（无效记录不会覆盖有效状态）。
2. 30 天聚合：统计窗口内（`completed_at >= now - 30 days`）的**有效测评数**。
3. 风险阈值：`high={severe, moderately_severe, high, 重度}`，`medium={moderate, 中度}`，`low={mild, minimal, 轻度, 低}`；未命中阈值记为 `unknown`。
4. 覆盖率：`students_with_latest_valid_record / total_students`。

详细说明见 [API_EXAMPLES.md](backend/API_EXAMPLES.md)

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

开发流程：
1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

MIT License

## 🔗 相关链接

- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [Dify 官网](https://dify.ai/)
- [SQLAlchemy 文档](https://docs.sqlalchemy.org/)
- [React 官方文档](https://react.dev/)

## 📞 联系方式

如有问题或建议，欢迎通过以下方式联系：

- 提交 GitHub Issue
- Email: [你的邮箱]

---

**注意**: 本项目仅供学习和研究使用，不能替代专业的心理咨询服务。如遇严重心理问题，请寻求专业心理咨询师或医生的帮助。
