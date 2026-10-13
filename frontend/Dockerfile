# ============================================
# 第一阶段：构建 React 应用
# ============================================
FROM node:22-alpine AS builder

# 设置工作目录
WORKDIR /app

# 复制 package.json 和 lock 文件
COPY package*.json ./

# 必须安装 devDependencies：构建工具链（typescript / vite / @vitejs/plugin-react-swc /
# tailwindcss / postcss / autoprefixer）全部声明在 devDependencies 中，
# 若使用 --omit=dev（旧写法 --only=production）会导致 `npm run build` 直接失败。
RUN npm ci && npm cache clean --force

# 复制源代码
COPY . .

# 接收构建参数
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# 构建生产版本
RUN npm run build

# ============================================
# 第二阶段：使用 Nginx 服务静态文件
# ============================================
FROM nginx:1.27-alpine

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 从构建阶段复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 添加健康检查脚本
RUN apk add --no-cache curl

# 暴露端口
EXPOSE 80

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
