---
name: frontend-style-system
description: "前端视觉规范 Skill。用于配色表、语义色 token、圆角规范与 UI 样式约束。涉及 frontend/src/**/*.tsx 或 frontend/src/**/*.css 的页面/组件样式修改时使用。"
---

# Frontend Style System Skill

## Purpose

为本项目提供统一的前端视觉规范，重点约束两部分：
- 配色表（Color Palette / Semantic Tokens）
- 圆角规范（Border Radius System）

凡涉及前端页面、组件、样式、动效容器外观相关改动，必须先遵循本 Skill。

## When To Use

在以下场景必须使用本 Skill：
- 修改 `frontend/src/**/*.tsx` 中的视觉样式（className、style）
- 修改 `frontend/src/**/*.css` 中的颜色、边框、阴影、背景
- 新建组件（卡片、按钮、输入框、弹窗、聊天气泡等）
- 重构 UI 视觉层级

## Source Of Truth

颜色与圆角 token 的权威来源如下：
- 真相源：`frontend/tokens/tokens.json`
- 生成产物：`frontend/src/generated/tokens.css`、`frontend/src/generated/tokens.ts`
- 全局样式层：`frontend/src/index.css`（仅消费 token，不重复定义基础语义 token）

语义使用优先级：
- 基础 UI（按钮、卡片、输入、边框）优先使用 `--primary` / `--background` / `--border` 等语义 token
- 聊天域（消息气泡、侧栏、输入容器）优先使用 `--bg-*`、`--msg-*`、`--sidebar-*` 等聊天别名 token

变量有效性规则：
- 在 `.tsx/.css` 中引用 `var(--xxx)` 前，必须确认 `--xxx` 已在 `frontend/src/generated/tokens.css` 中声明。
- 常见映射：`--text-tertiary` 用于弱化文本；`--bg-hover` 用于悬停背景。
- 严禁引入未声明变量名（如 `--text-muted`、`--hover-bg`）。
- 阴影必须使用 `--shadow-*` 变量或 `TOKENS.light/dark['shadow-*']` 映射，不允许在业务层新增 `rgba/hsla` 阴影字面量。

颜色字面量白名单：
- 允许：`frontend/tokens/tokens.json`（真相源定义）
- 条件允许：data URI（如噪点纹理）中的内嵌值
- 禁止：其余 `src/**/*.ts(x)|css` 中新增 `#hex` / `rgb(a)` / `hsl(a)` 颜色字面量

优先级与覆盖规则：
- 默认禁止使用 `!important`。
- 仅第三方库覆写允许使用 `!important`，且必须在相邻注释中写明原因与影响范围。
- Markdown 与基础排版优先通过选择器范围与层级解决冲突，不通过堆叠 `!important` 解决。

动效规则（单一真相源）：
- 动效时长与缓动只允许来自：
	- `frontend/src/generated/tokens.css` 中的 `--motion-*` 变量；
	- `frontend/src/lib/design-system.ts` 的 `TRANSITIONS` / `MOTION`；
	- `frontend/src/lib/motion-config.ts` / `frontend/src/lib/chat-ux-config.ts` 的集中配置；
	- `frontend/src/index.css` 的 `motion-duration-*` / `motion-ease-out` 工具类。
- 禁止在 `src/**/*.ts(x)` 中新增动效魔法值：
	- `duration-150|200|250|300|400`
	- `transitionDuration: '250ms'` / ``transitionDuration: `${x}ms` ``
	- `animationDuration: '300ms'` / ``animationDuration: `${x}ms` ``
- 允许：
	- `style={{ transitionDuration: TRANSITIONS.default }}`
	- `style={{ animationDuration: MOTION.duration.slow }}`
	- `transition={{ duration: FRAMER_MOTION.chat.mount.duration, ease: FRAMER_MOTION.easing.standard }}`
	- `className="... motion-duration-normal motion-ease-out ..."`

复用与一致性规则（防重复定义）：
- 同一视觉域（例如 analytics 卡片组、聊天消息列表）的入场动画协议必须复用同一来源：
	- delay step 统一从集中配置读取（如 `FRAMER_MOTION.stagger.*`）；
	- duration/ease 统一从 `MOTION` / `TRANSITIONS` / `FRAMER_MOTION` 读取。
- 全站毛玻璃效果必须复用 `frontend/src/index.css` 的统一玻璃协议：`--glass-*` 变量与 `.glass-*` 语义类（如 `.glass-surface`、`.glass-pill`）；禁止在业务组件重复定义 `background/backdrop-filter/box-shadow` 的玻璃参数。
- 禁止在同一域组件内重复定义近似但不一致的动画参数（例如 A 用 `80ms`、B 用 `50ms`）。
- 组件使用 `Button` 承载网格交互时，必须显式声明该场景的 focus-visible contract；不要只依赖 Button 默认焦点样式。
- 日期网格/热力图类组件，非当前范围单元（如非当月）必须明确 disabled 或统一 tabbable 策略，不允许隐式可聚焦导致交互不一致。

## Color Palette Table

### A. Light Mode Palette (from index.css :root)

#### Core Semantic Tokens

| Token | Light Value | Usage |
|---|---|---|
| `--background` | `40 20% 98%` | 页面主背景 |
| `--foreground` | `160 15% 20%` | 主文字 |
| `--card` | `0 0% 100%` | 卡片背景 |
| `--card-foreground` | `160 15% 20%` | 卡片文字 |
| `--primary` | `146 30% 50%` | 主操作色 |
| `--primary-foreground` | `0 0% 100%` | 主操作反色文字 |
| `--secondary` | `40 10% 92%` | 次级容器/按钮 |
| `--accent` | `146 30% 94%` | 轻强调背景 |
| `--muted` | `40 10% 94%` | 弱化背景 |
| `--destructive` | `0 60% 60%` | 危险操作 |
| `--border` | `146 10% 85%` | 边框 |
| `--input` | `146 10% 85%` | 输入框边框 |
| `--ring` | `146 30% 70%` | 聚焦环 |

#### Chat Domain Tokens

| Token | Light Value | Usage |
|---|---|---|
| `--msg-user-bg` | `var(--brand-primary)` | 用户气泡背景 |
| `--msg-user-text` | `#ffffff` | 用户气泡文字 |
| `--msg-ai-bg` | `var(--bg-elevated)` | AI 气泡背景 |
| `--msg-ai-text` | `var(--text-primary)` | AI 气泡文字 |
| `--sidebar-bg` | `var(--bg-primary)` | 聊天侧栏背景 |
| `--sidebar-active` | `var(--brand-subtle)` | 侧栏激活态 |
| `--crisis-high` | `#f43f5e` | 高风险告警 |
| `--crisis-medium` | `#fbbf24` | 中风险告警 |
| `--crisis-low` | `#10b981` | 低风险状态 |

### B. Dark Mode Palette (from index.css .dark)

#### Core Semantic Tokens

| Token | Dark Value | Usage |
|---|---|---|
| `--background` | `240 5% 7%` | 页面主背景 |
| `--foreground` | `220 15% 96%` | 主文字 |
| `--card` | `240 6% 10%` | 卡片背景 |
| `--card-foreground` | `220 15% 96%` | 卡片文字 |
| `--primary` | `158 64% 52%` | 主操作色 |
| `--primary-foreground` | `220 20% 8%` | 主操作反色文字 |
| `--secondary` | `240 6% 12%` | 次级容器/按钮 |
| `--accent` | `240 6% 13%` | 轻强调背景 |
| `--muted` | `240 6% 12%` | 弱化背景 |
| `--destructive` | `0 60% 60%` | 危险操作 |
| `--border` | `240 6% 18%` | 边框 |
| `--input` | `240 6% 18%` | 输入框边框 |
| `--ring` | `158 64% 52%` | 聚焦环 |

#### Chat Domain Tokens

| Token | Dark Value | Usage |
|---|---|---|
| `--msg-user-bg` | `var(--brand-primary)` | 用户气泡背景 |
| `--msg-user-text` | `#ffffff` | 用户气泡文字 |
| `--msg-ai-bg` | `var(--bg-elevated)` | AI 气泡背景 |
| `--msg-ai-text` | `var(--text-primary)` | AI 气泡文字 |
| `--sidebar-bg` | `var(--bg-primary)` | 聊天侧栏背景 |
| `--sidebar-active` | `var(--brand-subtle)` | 侧栏激活态 |
| `--crisis-high` | `#f43f5e` | 高风险告警 |
| `--crisis-medium` | `#fbbf24` | 中风险告警 |
| `--crisis-low` | `#10b981` | 低风险状态 |

## Border Radius Specification

### A. Global Radius Scale

| Token | Value | Typical Usage |
|---|---|---|
| `--radius-sm` | `8px` (`0.5rem`) | 标签、小按钮、小输入项 |
| `--radius-md` | `12px` (`0.75rem`) | 默认按钮、输入框、小面板 |
| `--radius-lg` | `16px` (`1rem`) | 卡片、抽屉、弹窗主体 |
| `--radius-xl` | `24px` (`1.5rem`) | 强调容器、Hero 区块 |
| `--radius-pill` | `9999px` | 胶囊按钮、状态胶囊 |
| `--radius-bubble` | `20px` (`1.25rem`) | 对话气泡 |

### B. Component Radius Rules

- 页面级容器：优先 `--radius-lg` 到 `--radius-xl`
- 卡片：默认 `--radius-lg`
- 按钮与输入框：默认 `--radius-md`
- 标签与紧凑操作：`--radius-sm`
- 聊天气泡：必须使用 `--radius-bubble` + 对称尾角策略
- 禁止在同一组件树混用过多圆角等级（最多 2 档）

## Implementation Rules

- 颜色必须优先使用语义 token，不直接写 hex/hsl/rgb 到业务组件
- 圆角必须优先使用 `var(--radius-*)`，不要写固定像素值（除非修复遗留兼容问题）
- Tailwind 场景优先使用语义类（如 `bg-card`、`text-foreground`、`border-border`、`rounded-lg`）
- 若必须使用自定义色值，先在 token 文件声明，再在组件中引用
- `frontend/src/lib/analytics-config.ts` 中的颜色、圆角、阴影必须来自 token 或 `design-system` 导出映射
- `frontend/src/lib/design-system.ts` 与 `frontend/src/index.css` 中阴影必须由 token 驱动；不得新增未映射阴影值

## Forbidden Patterns

- 在 `.tsx` 里直接硬编码 `#xxxxxx` 颜色
- 在 `.tsx` 里直接硬编码 `borderRadius: '10px'` 之类的魔法值
- 新增与现有语义重复的 token（例如重复定义主品牌色）
- Light/Dark 只改一套，不做另一套映射
- 在业务源码中写动效时长魔法值（例如 `duration-250`、`'250ms'`、`'0.3s'`）

## Quick Checklist (Before Submitting Frontend Changes)

- 是否全部使用语义 token 而非硬编码颜色？
- 是否使用了标准圆角档位（sm/md/lg/xl/pill/bubble）？
- 是否同时验证了 light 和 dark 模式可读性？
- 是否与现有聊天域 token（`tokens.css`）保持一致？
- 是否避免了动效魔法值并统一走 `motion token / design-system / motion utility`？
