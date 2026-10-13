import path from "path"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // 这些依赖只在特定路由懒加载时才会被扫描到。不预声明的话，Vite 会在运行时
  // 触发「第二次依赖预构建」（提交新 deps 前先删旧的 deps_temp_*），
  // 在本机沙箱的批量删除保护下会直接把 dev server 打挂
  // （报 SAFE_DELETE_BULK_CONFIRM_REQUIRED）。预声明后统一在启动时一次构建完成。
  optimizeDeps: {
    // `ogl`（Strands 的 WebGL 渲染库）只在落地页被用到，而落地页是懒加载路由。
    // 同 canvas-confetti 的理由：不预声明会在运行时触发第二次依赖预构建。
    // `gsap` / `lenis` 同理（2026-10-13 接入滚动层，只有落地页用）。
    include: [
      'canvas-confetti',
      '@assistant-ui/react',
      'ogl',
      'gsap',
      'gsap/ScrollTrigger',
      '@gsap/react',
      'lenis',
    ],
  },
  server: {
    // ⚠️ 端口必须写死 + strictPort，不能依赖 Vite 默认的 5173 自动顺延。
    // 本机 517x 段已被其它项目占死：5173 = lumisle-gallery（它自己写了 --strictPort），
    // 5175 = ai-course-kg（vite.config.ts 里写死 port: 5175）。
    // 本项目以前不写 port，Vite 就一路顺延，真的抢到过 5175
    // （backend/.env 的 CORS_ORIGINS 里遗留的 5175 就是那次事故的痕迹）。
    // strictPort 的作用：端口被占时**直接报错退出**，而不是静默滑到别人的端口上 ——
    // 静默顺延会让人打开浏览器看到别的项目，且极难排查。
    port: 5273,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8001',
        changeOrigin: true,
        secure: false,
      },
      '/health': {
        target: 'http://localhost:8001',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // 大型第三方库独立分包，利用浏览器缓存
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-query': ['@tanstack/react-query'],
          'vendor-assistant': ['@assistant-ui/react'],
          'vendor-charts': ['recharts'],
          'vendor-motion': ['framer-motion'],
          // 滚动层（GSAP + ScrollTrigger + Lenis）只被落地页引用，
          // 独立分包后主应用路由完全不会下载它。
          'vendor-scroll': ['gsap', 'lenis'],
          'vendor-radix': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-label',
            '@radix-ui/react-progress',
            '@radix-ui/react-scroll-area',
            '@radix-ui/react-select',
            '@radix-ui/react-slot',
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
