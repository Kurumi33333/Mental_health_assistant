/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        full: "var(--radius-pill)",
      },
      // 阴影必须走主题映射，不要用「方括号内联 CSS 变量」的写法。
      // 原因：方括号写法会被 Tailwind 判定为阴影**颜色**，生成的选择器只赋值阴影颜色变量，
      // 而占位变量从未被定义，最终 box-shadow 渲染为空 —— 浏览器不报错，肉眼极易忽略。
      // 用 shadow-card-hover 这类语义类名，才能拿到真正的 box-shadow 值。
      boxShadow: {
        soft: "var(--shadow-soft)",
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        "action-card-hover": "var(--shadow-action-card-hover)",
        "button-hover-glow": "var(--shadow-button-hover-glow)",
        "cta-hover-glow": "var(--shadow-cta-hover-glow)",
        "hover-glow": "var(--shadow-hover-glow)",
        "message-user": "var(--shadow-message-user)",
        "stat-indicator": "var(--shadow-stat-indicator)",
        toast: "var(--shadow-toast)",
        tooltip: "var(--shadow-tooltip)",
      },
      fontFamily: {
        sans: ['var(--font-ui)'],
        ui: ['var(--font-ui)'],
        content: ['var(--font-content)'],
        chat: ['var(--font-chat)'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
