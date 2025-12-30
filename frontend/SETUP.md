# 前端安装和启动指南

## 一、安装依赖

```powershell
cd frontend
npm install
```

这将安装：
- React Router (路由)
- Radix UI (无障碍组件基础)
- Tailwind CSS (样式)
- Lucide React (图标)
- 其他工具库

## 二、启动开发服务器

```powershell
npm run dev
```

访问：http://localhost:5173

## 三、功能说明

### 已实现功能
- ✅ Tailwind CSS + shadcn/ui 配置
- ✅ Dark Mode（默认）
- ✅ 字体配置（Inter + JetBrains Mono）
- ⏳ 登录/注册界面（安装依赖后创建）
- ⏳ 聊天界面（安装依赖后创建）

### 目录结构
```
frontend/
├── src/
│   ├── components/       # 可复用组件
│   │   └── ui/          # shadcn/ui 组件
│   ├── lib/             # 工具函数
│   ├── pages/           # 页面组件
│   ├── services/        # API 调用
│   └── App.tsx          # 主应用
├── tailwind.config.js   # Tailwind 配置
└── components.json      # shadcn/ui 配置
```

## 四、下一步

安装依赖后，我将为你创建：
1. API 服务层（调用后端）
2. 登录/注册页面
3. 聊天主界面
4. 所需的 shadcn/ui 组件
