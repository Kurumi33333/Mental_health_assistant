---
name: frontend-style-system
description: "前端视觉规范 Skill。用于配色表、语义色 token、圆角规范与 UI 样式约束。涉及 frontend/src/**/*.tsx 或 frontend/src/**/*.css 的页面/组件样式修改时使用。"
---

# Frontend Style System Skill

## Purpose

为本项目提供统一的前端视觉规范，重点约束两部分：
- 配色表（Color Palette / Semantic Tokens）
- 圆角规范（Border Radius System）

并补充输入框液态玻璃（Input Capsule Glass）规范：
- 以聊天输入框现有视觉协议作为单一真相源
- 以“可复用基础样式”优先，不把 hover/浮起动画混入基础协议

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
- 输入框液态玻璃协议参考：`frontend/src/components/chat/MessageInput.tsx`、`frontend/src/components/chat/MessageInput.module.css`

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
- `--glass-*` 变量定义在 `frontend/src/index.css`，其数值必须引用 `tokens.css` 中已生成的变量，禁止对 glass 参数硬编码色值；需要调整玻璃颜色时，先改 `tokens.json` 重新生成，再由 `index.css` 消费。
- `GlassCard` 的液态玻璃样式属于固定玻璃规则：统一复用 [`components-glass.css`](../../../frontend/src/styles/components-glass.css) 中的 `.glass-card`、`.glass-card-interactive`、`.glass-no-border`，并遵循“重质感液态玻璃”单一协议（内阴影壳层 + 对角高光 + 核心暗影），禁止在业务组件局部重复造近似协议。
- 使用 [`GlassCard`](../../../frontend/src/components/common/GlassCard.tsx) 时，`edgeHighlight` 默认视为开启（重质感液态玻璃需要边缘高光）；仅在确实需要无边拼接（如侧栏贴边拼接）时显式关闭并配合 `.glass-no-border`。排查“棕色边框/描边”时，优先检查 `edgeHighlight` 与 `.glass-card::before` / `.glass-card::after`，避免误判布局问题。
- 聊天主布局的左侧竖向导航栏与会话历史侧栏之间采用无边框拼接风格：`VerticalNav` 等相邻布局容器如需使用 `.glass-surface`，必须同时复用 `.glass-no-border` 关闭真实边框和伪元素高光边框；禁止用 `border-r-0` 单独处理，因为 `.glass-surface::before` 仍会绘制白色边缘线。
- 排查聊天历史侧栏“右侧显示不全 / 按钮显示不全 / 内容被截断”时，必须先做四层诊断：① 会话项内部是否把隐藏操作栏留在正常文档流；② 侧栏宽度 token 是否足够；③ `ScrollArea` 等滚动容器是否引入额外 gutter；④ 列表项左右 padding 是否进一步压缩正文区。禁止只修局部组件而不复查父级宽度预算。
- 对固定宽度侧栏中的会话条目，若存在“标题 + 时间 + 快捷操作”组合，优先采用“正文区预留 padding + 操作栏 overlay”协议；若 overlay 后仍裁切，下一步应回到 `frontend/tokens/tokens.json` 调整 `chat.sidebar-width`，而不是继续在条目内部增加魔法值补丁。
- 复盘规则：隐藏态元素如果仅使用 `opacity: 0`、`visibility: hidden` 或 `pointer-events: none`，默认仍可能占据布局空间；只有确认其脱离文档流，才能认定它不会影响固定宽度容器的横向预算。
- 输入框液态玻璃（Input Capsule Glass）必须以聊天输入框协议为标准：根容器优先复用 `glass-card glass-no-border glass-pill-clip` + `rounded-[var(--radius-pill)]`，并复用输入场景 token（如 `--shadow-input-capsule`、`--chat-input-max-width`、`--text-primary`、`--text-tertiary`）。
- 输入框液态玻璃基础协议默认不包含 hover/浮起动画（例如 `translateY`、hover 阴影切换）；如需动效，必须作为可选增强层，与基础协议解耦，且不可反向污染基础协议。
- 输入框液态玻璃增强层（如 `*-interactive`）默认只允许由 `:hover` 触发，不得绑定 `:focus` / `:focus-within`；键入状态必须保持液态玻璃基态，避免“输入中出现漂浮/变形/阴影突变”。
- 若需要键盘可访问反馈，必须使用不改变玻璃形态的轻量信号（例如按钮级 `focus-visible`），禁止在输入胶囊容器上叠加会破坏玻璃基态的 focus 强化。
- 新增输入区（聊天、搜索、命令栏、过滤器胶囊等）时，必须优先抽象并复用“输入框液态玻璃基础协议”；禁止在各业务模块复制近似但不一致的玻璃参数与结构。
- 当为现有布局新增玻璃 overlay、绝对定位遮罩或额外包装层时，必须先检查尺寸传递是否保持不变；不得因为新增 `relative/absolute` 包裹层破坏子节点的 `flex` 伸展、`min-w-0`、`w-full` 或 `self-stretch` 约束。
- 对 `MainLayout`、聊天线程、侧栏、滚动区这类依赖 flex 尺寸传递的容器，新增包装层后必须显式验证“内容仍占满原可用宽高、无侧边空白、无额外滚动区域”；必要时在子根节点补回 `flex-1 min-w-0 w-full self-stretch` 中的适用约束。
- 禁止在同一域组件内重复定义近似但不一致的动画参数（例如 A 用 `80ms`、B 用 `50ms`）。
- Tooltip 必须按场景选择弹出方向，不允许默认一律使用 `top`：左侧导航优先 `right`，消息正文附近避免遮挡正文，assistant 下方操作栏优先 `bottom`，user 贴边轻操作可优先 `left`。
- 高频图标按钮区（聊天操作栏、侧栏导航、输入区发送/停止、会话列表快操作）必须使用更克制的 tooltip 触发策略：允许单实例 delay/offset 覆盖，但应通过统一入口（如 `Button` / `ActionBar.Item` / `AppTooltip` 参数透传）配置，禁止在业务层分散造轮子。
- Tooltip 的 hover/focus 行为不得破坏按钮本体显隐逻辑；若操作栏本身依赖 `.group:hover` / `:focus-within` 显示，tooltip 必须与同一交互作用域兼容，避免“按钮刚出现 tooltip 抢占 hover”或“tooltip 永远不显示”的问题。
- 组件使用 `Button` 承载网格交互时，必须显式声明该场景的 focus-visible contract；不要只依赖 Button 默认焦点样式。
- Tooltip 不是唯一信息来源：图标按钮必须保留 `aria-label` 或等价可访问名称，且 tooltip 文案默认应与可访问名称一致，除非明确需要更长说明。
- 组件使用 `Button` 承载网格交互时，必须显式声明该场景的 focus-visible contract；不要只依赖 Button 默认焦点样式。
- 日期网格/热力图类组件，非当前范围单元（如非当月）必须明确 disabled 或统一 tabbable 策略，不允许隐式可聚焦导致交互不一致。

## Token 消费强制规则（禁止硬编码）

所有前端样式值必须来自 token，无一例外。

**颜色** — 禁止出现任何 hex / rgb / hsl / rgba 字面量：
```css
/* ❌ */
color: #2C3A2E;
background: rgba(251, 247, 242, 0.72);

/* ✅ */
color: var(--chat-text);
background: var(--glass-bg);
```

**间距** — 禁止魔法数字，只允许 token 档位：
```css
/* ❌ */
padding: 18px;
margin: 13px;

/* ✅ */
padding: var(--space-4);
margin: var(--space-3);
```

**圆角 / 阴影 / 动效** — 全部走 token：
```css
/* ❌ */
border-radius: 10px;
box-shadow: 0 4px 12px rgba(0,0,0,0.1);
transition: all 0.25s ease;

/* ✅ */
border-radius: var(--radius-md);
box-shadow: var(--shadow-card);
transition: var(--motion-normal) var(--easing-out);
```

**Tailwind 任意值** — 同样禁止：
```tsx
{/* ❌ */}
<div className="text-[#2C3A2E] p-[18px] rounded-[10px]">

{/* ✅ */}
<div className="text-chat-text p-4 rounded-md">
```

**新增颜色的唯一合法流程：**
1. 在 `frontend/tokens/tokens.json` 添加 token
2. 运行 `npm run token:build` 生成
3. 在组件中用 `var(--xxx)` 消费

跳过任何一步视为违规，提交前通过 `npm run token:check` 验证。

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
| `--msg-user-text` | `var(--color-white)` | 用户气泡文字 |
| `--msg-ai-bg` | `var(--bg-elevated)` | AI 气泡背景 |
| `--msg-ai-text` | `var(--text-primary)` | AI 气泡文字 |
| `--sidebar-bg` | `var(--bg-primary)` | 聊天侧栏背景 |
| `--sidebar-active` | `var(--brand-subtle)` | 侧栏激活态 |
| `--crisis-high` | `var(--color-crisis-high)` | 高风险告警 |
| `--crisis-medium` | `var(--color-crisis-mid)` | 中风险告警 |
| `--crisis-low` | `var(--color-crisis-low)` | 低风险状态 |

> crisis 色值定义在 `tokens.json` 的 `light.crisis` 分组，禁止在此处或业务组件中硬编码。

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
| `--msg-user-text` | `var(--color-white)` | 用户气泡文字 |
| `--msg-ai-bg` | `var(--bg-elevated)` | AI 气泡背景 |
| `--msg-ai-text` | `var(--text-primary)` | AI 气泡文字 |
| `--sidebar-bg` | `var(--bg-primary)` | 聊天侧栏背景 |
| `--sidebar-active` | `var(--brand-subtle)` | 侧栏激活态 |
| `--crisis-high` | `var(--color-crisis-high)` | 高风险告警 |
| `--crisis-medium` | `var(--color-crisis-mid)` | 中风险告警 |
| `--crisis-low` | `var(--color-crisis-low)` | 低风险状态 |

> crisis 色值定义在 `tokens.json` 的 `dark.crisis` 分组，禁止在此处或业务组件中硬编码。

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
- 若必须使用自定义色值，先在 `tokens.json` 声明，运行 `npm run token:build` 生成，再在组件中引用
- `frontend/src/lib/analytics-config.ts` 中的颜色、圆角、阴影必须来自 token 或 `design-system` 导出映射
- `frontend/src/lib/design-system.ts` 与 `frontend/src/index.css` 中阴影必须由 token 驱动；不得新增未映射阴影值
- `--glass-*` 变量的数值必须引用 tokens.css 中已生成变量，index.css 中禁止对玻璃参数硬编码色值
- Tooltip 配置优先走统一组件入口：优先给 `Button` / `ActionBar.Item` / `AppTooltip` 扩展 `side`、`align`、`sideOffset`、`delayDuration` 等参数透传能力，再由业务消费点按场景传参。
- 若某按钮组件已内置 tooltip 能力，禁止再在外层额外套一层 `AppTooltip`，避免形成双重 tooltip 结构、事件竞争和 DOM 包装不一致。

## Forbidden Patterns

- 在 `.tsx` 里直接硬编码 `#xxxxxx` 颜色
- 在 `.tsx` 里直接硬编码 `borderRadius: '10px'` 之类的魔法值
- 在 `.css` 里对 `--glass-*` 参数硬编码 rgba/hsl 色值
- 新增与现有语义重复的 token（例如重复定义主品牌色）
- Light/Dark 只改一套，不做另一套映射
- 在业务源码中写动效时长魔法值（例如 `duration-250`、`'250ms'`、`'0.3s'`）
- 跳过 `tokens.json` 直接在组件或 index.css 中新增颜色字面量
- 在固定宽度侧栏出现横向裁切时，只修改子组件布局却不检查父级宽度 token 与滚动条占位
- 把输入框液态玻璃基础协议与 hover 动画耦合在同一个必选类里，导致业务无法按场景禁用动效
- 在输入框液态玻璃增强层里混入 `:focus` / `:focus-within`，导致键入状态触发 hover 浮起或阴影增强
- 在多个输入组件重复手写 `.glass-card + rounded-pill + 内阴影 + 透明输入区` 但参数不一致
- 对高频图标按钮区一律使用默认 tooltip 配置而不验证遮挡关系
- 在按钮已支持 `tooltip` 参数的情况下，再外层包裹一层 `AppTooltip`
- 让 tooltip 文案与 `aria-label` / `label` 长期分叉，造成视觉提示与无障碍语义不一致
- 通过改全局 z-index 粗暴解决局部 tooltip 遮挡问题，而不先检查 `side` / `align` / `offset` / `delay` 是否更适合

## Quick Checklist (Before Submitting Frontend Changes)

- 是否全部使用语义 token 而非硬编码颜色？
- 是否使用了标准圆角档位（sm/md/lg/xl/pill/bubble）？
- 是否同时验证了 light 和 dark 模式可读性？
- 是否与现有聊天域 token（`tokens.css`）保持一致？
- 是否避免了动效魔法值并统一走 `motion token / design-system / motion utility`？
- glass 样式是否复用了 `.glass-*` 类，未在组件内重复定义？
- 输入框液态玻璃是否复用了“无 hover 的基础协议”，而非在业务组件各自拼装一套？
- 输入框在键入状态（focus/focus-within）是否保持液态玻璃基态，没有触发 `*-interactive` 的 hover 增强效果？
- 若使用了 [`GlassCard`](../../../frontend/src/components/common/GlassCard.tsx)，是否确认 `edgeHighlight` 开关与 `.glass-card::before` / `.glass-card::after` 伪元素符合预期，没有把高光描边误当成真实边框？
- 若新增了 overlay / 包装层，是否验证了 flex 子项仍保持原尺寸传递、没有出现侧边空白或多余滚动？
- 若修复的是固定宽度侧栏中的显示不全问题，是否验证了隐藏态操作栏不再占位、滚动条 gutter 已计入预算、`chat.sidebar-width` 也足以容纳最终布局？
- tooltip 是否按场景选择了合适的 `side` / `align` / `offset`，没有遮挡正文、输入区或边缘控件？
- 高频图标按钮区的 tooltip 是否验证了 hover 与 focus 行为一致，且不会与按钮栏显隐机制互相抢占？
- 是否避免了按钮内置 tooltip 与外层 `AppTooltip` 的双重包装？
- tooltip 文案是否与 `aria-label` / `label` 保持一致，未把 tooltip 当成唯一信息来源？
- 新增颜色是否走了 `tokens.json → token:build → var()` 完整流程？
- 是否通过了 `npm run token:check` 验证？
