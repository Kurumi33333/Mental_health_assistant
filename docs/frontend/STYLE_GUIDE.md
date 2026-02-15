# 样式规范和优化指南

## 概述

本文档定义了项目的样式规范，确保视觉一致性、深色模式支持和可维护性。

## 1. 间距规范 (4px 倍数规范)

### 规则
所有间距（padding、margin、gap）必须是 **4px 的倍数**。

### Tailwind 映射
```css
/* ✅ 推荐 - 符合 4px 倍数 */
p-0   → 0px
p-1   → 4px
p-2   → 8px
p-3   → 12px
p-4   → 16px
p-5   → 20px
p-6   → 24px
p-8   → 32px
p-10  → 40px
p-12  → 48px
p-16  → 64px
p-20  → 80px
p-24  → 96px

/* ❌ 避免使用 */
p-2.5  → 10px (不推荐，使用 p-3 = 12px)
p-3.5  → 14px (不推荐，使用 p-4 = 16px)
```

### 检查清单
- [ ] 所有卡片的 padding 使用 `p-4`、`p-6`、`p-8`
- [ ] 列表间距使用 `space-y-4`、`space-y-6`、`space-y-8`
- [ ] 网格间隙使用 `gap-4`、`gap-6`、`gap-8`
- [ ] 按钮内边距使用 `px-4 py-2`、`px-6 py-3`

## 2. 深色模式规范

### 边框色
使用透明度控制，确保在深色和浅色模式下都能正常显示：

```css
/* ✅ 推荐 - 自适应边框 */
border-black/[0.04]      dark:border-white/[0.08]   /* 极淡边框 */
border-black/[0.06]      dark:border-white/[0.10]   /* 淡边框（常用） */
border-black/[0.08]      dark:border-white/[0.12]   /* 中等边框 */
border-black/[0.10]      dark:border-white/[0.16]   /* 明显边框 */

/* ❌ 避免 - 固定颜色值 */
border-gray-200          /* 深色模式下不够明显 */
border-slate-300         /* 不够灵活 */
```

### 背景色
使用渐变和透明度创建玻璃态效果：

```css
/* ✅ 推荐 - 玻璃态背景 */
bg-gradient-to-br from-slate-50/50 to-transparent 
dark:from-slate-900/30 dark:to-transparent

/* 常用背景模式 */
bg-white/70 dark:bg-white/[0.06]           /* 主要卡片 */
bg-white/80 dark:bg-white/[0.08]           /* 强调卡片 */
bg-black/[0.03] dark:bg-white/[0.04]       /* 次要背景 */
```

### 文本颜色
使用 Tailwind CSS 变量和透明度：

```css
/* ✅ 推荐 - 自适应文本 */
text-foreground                    /* 主要文本 */
text-foreground/90                 /* 次要文本 */
text-foreground/70                 /* 三级文本 */
text-muted-foreground              /* 禁用/提示文本 */
text-primary                       /* 强调文本 */

/* 使用场景 */
.title   { @apply text-foreground font-semibold; }
.body    { @apply text-foreground/90; }
.caption { @apply text-foreground/70 text-sm; }
.hint    { @apply text-muted-foreground text-xs; }
```

### 阴影
使用条件阴影，深色模式下可选择性禁用：

```css
/* ✅ 推荐 */
shadow-sm dark:shadow-none                /* 轻微阴影 */
shadow-md dark:shadow-lg                  /* 中等阴影 */
shadow-xl dark:shadow-2xl                 /* 深阴影 */

/* 带主题色的阴影 */
hover:shadow-xl hover:shadow-primary/20
```

## 3. 组件样式规范

### 卡片组件
```tsx
// ✅ 标准卡片样式
<div className={cn(
  // 圆角
  'rounded-xl',          // 或 rounded-2xl (更圆润)
  
  // 边框
  'border border-black/[0.04] dark:border-white/[0.08]',
  
  // 背景
  'bg-gradient-to-br from-slate-50/50 to-transparent',
  'dark:from-slate-900/30 dark:to-transparent',
  
  // 阴影
  'shadow-sm dark:shadow-none',
  
  // 过渡
  'transition-all duration-500',
  
  // 悬浮效果
  'hover:shadow-xl dark:hover:shadow-lg',
  'hover:shadow-primary/20',
  'hover:-translate-y-1',
  'hover:border-primary/20 dark:hover:border-primary/30'
)}>
  {/* 内容 */}
</div>
```

### 按钮样式
```tsx
// ✅ 主要按钮
<Button className={cn(
  'rounded-xl py-6',                              // 圆角 + 间距（4px倍数）
  'bg-primary/10 text-primary',                   // 浅色背景 + 强调色文字
  'border border-primary/20',                     // 边框
  'hover:bg-primary hover:text-primary-foreground',  // 悬浮效果
  'transition-all duration-500',                  // 平滑过渡
  'shadow-none hover:shadow-xl hover:shadow-primary/20'  // 阴影效果
)}>

// ✅ 次要按钮
<Button variant="outline" className="rounded-xl">

// ✅ 图标按钮
<button className="btn-ghost-icon">
  <Icon className="w-4 h-4" />
</button>
```

### 输入框样式
```tsx
<input className={cn(
  'rounded-xl',                                   // 圆角
  'border border-black/[0.06] dark:border-white/[0.10]',  // 边框
  'bg-white/70 dark:bg-white/[0.04]',            // 背景
  'px-4 py-3',                                    // 内边距（4px倍数）
  'text-foreground placeholder:text-muted-foreground',  // 文字颜色
  'focus:border-primary/40 focus:ring-2 focus:ring-primary/20',  // 聚焦效果
  'transition-all duration-200'
)} />
```

## 4. 动画和过渡规范

### 过渡时长
```css
/* 标准时长 */
duration-200    /* 快速交互（按钮、输入框） */
duration-300    /* 中等交互（卡片悬浮、下拉菜单） */
duration-500    /* 慢速交互（页面切换、大型动画） */

/* ✅ 使用场景 */
.button { @apply transition-all duration-200; }
.card   { @apply transition-all duration-500; }
.modal  { @apply transition-opacity duration-300; }
```

### 缓动函数
```css
ease-out       /* 退出动画 */
ease-in        /* 进入动画 */
ease-in-out    /* 进出动画 */
```

### Framer Motion 动画
```tsx
// ✅ 标准淡入动画
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.3, ease: 'easeOut' }}
>

// ✅ 卡片入场动画
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ 
    duration: 0.4, 
    ease: 'easeOut',
    delay: index * 0.05  // 阶梯延迟
  }}
>
```

## 5. 滚动优化

### 滚动条样式
```css
/* 隐藏滚动条但保留滚动功能 */
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

/* 使用场景 */
<div className="overflow-y-auto scrollbar-hide">
```

### 平滑滚动
```css
/* ✅ 在可滚动容器上使用 */
.scroll-smooth {
  scroll-behavior: smooth;
}

/* 示例 */
<div className="overflow-y-auto scroll-smooth">
```

### 滚动性能优化
```tsx
// ✅ 使用 will-change 提升性能
<div className="overflow-y-auto will-change-transform">

// ✅ 虚拟化长列表
import { useVirtualizer } from '@tanstack/react-virtual';
```

## 6. 响应式设计规范

### 断点
```css
/* Tailwind 默认断点 */
sm:   640px   /* 手机横屏 */
md:   768px   /* 平板 */
lg:   1024px  /* 小笔记本 */
xl:   1280px  /* 桌面 */
2xl:  1536px  /* 大屏幕 */

/* ✅ 移动优先 */
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
```

### 常用响应式模式
```tsx
// ✅ 网格布局
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

// ✅ 弹性布局
<div className="flex flex-col md:flex-row gap-4">

// ✅ 隐藏/显示
<div className="hidden md:block">桌面端显示</div>
<div className="md:hidden">移动端显示</div>

// ✅ 间距调整
<div className="p-4 md:p-6 lg:p-8">
```

## 7. 可访问性规范

### 聚焦状态
```css
/* ✅ 确保所有交互元素有明显的聚焦样式 */
focus:outline-none 
focus:ring-2 
focus:ring-primary/50 
focus:ring-offset-2
```

### 颜色对比度
- 确保文本和背景的对比度至少为 **4.5:1**（WCAG AA 标准）
- 使用工具检查：[WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

### 语义化 HTML
```tsx
// ✅ 使用正确的语义化标签
<button>点击</button>          // 而不是 <div onClick={...}>
<nav>...</nav>                 // 导航
<main>...</main>              // 主要内容
<article>...</article>        // 文章/卡片
```

## 8. 性能优化规范

### CSS 优化
```css
/* ✅ 使用 transform 而不是 top/left */
.hover\:translate-y-1 { transform: translateY(4px); }

/* ✅ 使用 will-change 提示浏览器优化 */
.transition-transform { will-change: transform; }

/* ❌ 避免频繁变化的属性 */
transition: width, height  /* 会触发重排 */
```

### 类名合并
```tsx
// ✅ 使用 cn() 工具合并类名
import { cn } from '@/lib/utils';

<div className={cn(
  'base-class',
  condition && 'conditional-class',
  className  // 允许外部覆盖
)}>
```

## 9. 常见组件样式示例

### 统计卡片
```tsx
<Card className={cn(
  'rounded-xl border-black/[0.04] dark:border-white/[0.08]',
  'bg-gradient-to-br from-slate-50/50 to-transparent',
  'dark:from-slate-900/30 dark:to-transparent',
  'shadow-sm dark:shadow-none',
  'transition-all duration-500',
  'hover:shadow-xl hover:-translate-y-1'
)}>
  <CardContent className="p-6">
    {/* 内容 */}
  </CardContent>
</Card>
```

### 图表容器
```tsx
<div className={cn(
  'rounded-2xl border border-black/[0.04] dark:border-white/[0.08] p-6',
  'bg-gradient-to-br from-slate-50/50 to-transparent',
  'dark:from-slate-900/30 dark:to-transparent',
  'shadow-sm dark:shadow-none'
)}>
  {/* 图表内容 */}
</div>
```

### 骨架屏
```tsx
<div className="space-y-4">
  <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/3 animate-pulse" />
  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2 animate-pulse" />
</div>
```

## 10. 样式审查清单

在提交代码前，请检查：

- [ ] 所有间距是 4px 的倍数
- [ ] 所有组件都有深色模式样式
- [ ] 边框使用透明度而非固定颜色
- [ ] 文本颜色使用 CSS 变量（foreground、muted-foreground 等）
- [ ] 所有交互元素有悬浮和聚焦状态
- [ ] 动画使用 transform 而非 position
- [ ] 过渡时长合理（200ms-500ms）
- [ ] 响应式断点覆盖主要设备尺寸
- [ ] 滚动容器有平滑滚动效果
- [ ] 可访问性（ARIA 标签、键盘导航）

## 11. 工具和资源

### VS Code 插件
- **Tailwind CSS IntelliSense**: 自动补全和语法高亮
- **PostCSS Language Support**: CSS 语法支持
- **Prettier**: 代码格式化

### 在线工具
- [Tailwind CSS 官方文档](https://tailwindcss.com/docs)
- [shadcn/ui 组件库](https://ui.shadcn.com/)
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Can I Use](https://caniuse.com/): 检查 CSS 属性浏览器支持

### 调试技巧
```tsx
// 临时添加边框查看布局
<div className="border-2 border-red-500">

// 查看所有元素边界
document.querySelectorAll('*').forEach(el => el.style.outline = '1px solid red');
```

## 总结

遵循这些规范可以确保：
- ✅ **视觉一致性**: 统一的间距、圆角、阴影
- ✅ **深色模式完美支持**: 自适应的颜色和边框
- ✅ **流畅的动画**: 合理的过渡时长和缓动函数
- ✅ **优秀的性能**: 使用 transform 和 will-change
- ✅ **可访问性**: 语义化 HTML 和键盘导航
- ✅ **可维护性**: 统一的命名和结构

请将此文档作为日常开发的参考指南！
