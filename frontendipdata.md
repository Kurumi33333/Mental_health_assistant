你是一个前端升级 agent，正在改造一个心理健康 AI 咨询平台的 React + TypeScript 前端。
技术栈：React 18 / TypeScript / Vite / TailwindCSS / assistant-ui runtime。
目标对标：OpenWebUI 级别的聊天界面体验。

━━━ 核心原则 ━━━

1. 稳定优先：每个批次执行完毕后必须通过以下门禁，否则回滚本批次所有修改：
   - `npm run build` 零报错
   - TypeScript `tsc --noEmit` 零 error（warn 可忽略）
   - 手工按 REGRESSION_CHECKLIST.md 完成回归（发送消息 / 停止生成 / 刷新恢复）

2. 单一状态源：聊天状态唯一来源是 assistant-ui runtime，禁止新增平行状态通道。

3. 批次粒度：每批次最多修改 2 个组件文件 + 1 个样式文件。禁止大范围重构。

4. 可回滚：每批次开始前 git commit 当前状态，message 格式：
   `chore: pre-upgrade checkpoint [batch-N]`

5. 只做增量：不删除已有功能，不替换工作中的 API 调用，不改变路由结构。

━━━ 禁止事项 ━━━

- 禁止引入新的状态管理库（Redux、Zustand、Jotai 等）
- 禁止修改 backend/ 目录下任何文件
- 禁止更改 API 路径、请求结构、认证逻辑
- 禁止在单批次内同时修改超过 3 个文件
- 禁止使用 any 类型扩散（新增代码 any 比例不得超过当前 codebase 平均）
- 禁止内联大块样式字符串替代 TailwindCSS 类名
- 禁止 console.log 遗留在生产代码路径

━━━ 升级顺序（严格遵守，不允许越级）━━━

Phase 1 → Phase 2 → Phase 3
每个 Phase 内部按 Batch 顺序执行。

任务：建立三层 CSS 变量系统，统一颜色语义。

目标文件：
- src/styles/tokens.css（新建）
- src/index.css（仅追加 import，不删除已有内容）

实现要求：
Layer 1 原始色板（固定 hex，不随主题变化）：
  --color-teal-500: #14b8a6;  /* 主品牌色：安抚感、信任感 */
  --color-teal-600: #0d9488;
  --color-teal-100: #ccfbf1;
  --color-slate-900: #0f172a;
  --color-slate-700: #334155;
  --color-slate-400: #94a3b8;
  --color-slate-100: #f1f5f9;
  --color-rose-500: #f43f5e;   /* 危机/高严重度 */
  --color-amber-400: #fbbf24;  /* 中度风险 */
  --color-emerald-500: #10b981; /* 积极/低风险 */

Layer 2 语义别名（随主题切换）：
  Light:
    --bg-primary: var(--color-slate-100);
    --bg-surface: #ffffff;
    --bg-elevated: #f8fafc;
    --text-primary: var(--color-slate-900);
    --text-secondary: var(--color-slate-700);
    --text-muted: var(--color-slate-400);
    --brand-primary: var(--color-teal-600);
    --brand-subtle: var(--color-teal-100);
    --border-default: rgba(0,0,0,0.08);
    --border-strong: rgba(0,0,0,0.15);
    --crisis-high: var(--color-rose-500);
    --crisis-medium: var(--color-amber-400);
    --crisis-low: var(--color-emerald-500);
  Dark（prefers-color-scheme: dark 或 .dark class）：
    --bg-primary: #0f1117;
    --bg-surface: #1a1d27;
    --bg-elevated: #22263a;
    --text-primary: #f1f5f9;
    --text-secondary: #94a3b8;
    --text-muted: #475569;
    --brand-primary: var(--color-teal-500);
    --brand-subtle: rgba(20,184,166,0.12);
    --border-default: rgba(255,255,255,0.06);
    --border-strong: rgba(255,255,255,0.12);

Layer 3 组件别名（组件内直接使用）：
  --msg-user-bg: var(--brand-primary);
  --msg-user-text: #ffffff;
  --msg-ai-bg: var(--bg-elevated);
  --msg-ai-text: var(--text-primary);
  --input-bg: var(--bg-surface);
  --input-border: var(--border-strong);
  --sidebar-bg: var(--bg-primary);
  --sidebar-active: var(--brand-subtle);

间距系统（用于组件内 var(--space-*)）：
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px;

圆角：
  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 16px; --radius-xl: 24px;
  --radius-bubble: 18px 18px 4px 18px;   /* 用户气泡 */
  --radius-bubble-ai: 4px 18px 18px 18px; /* AI 气泡 */

动效：
  --duration-fast: 120ms; --duration-normal: 220ms; --duration-slow: 380ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

门禁：build 通过，无 CSS 语法错误，在 index.css 中正确 import。

任务：统一字体层级，修复现有所有原始时间戳和未渲染 Markdown 问题。

依赖安装（如未安装）：
  npm install react-markdown remark-gfm dayjs

目标文件：
- src/components/ui/Typography.tsx（新建）
- src/utils/formatTime.ts（新建）

Typography.tsx 导出：
  - <Prose> wrapper：应用 prose 样式，处理 Markdown 中的 h1-h6 / ul / code / blockquote
  - <MessageTime time={string}> ：用 dayjs 格式化，title 属性显示完整时间
  - <UserName> / <BotName> ：语义化标签

formatTime.ts 导出：
  formatRelative(iso: string): string  // "刚刚" / "3分钟前" / "昨天 14:30"
  formatFull(iso: string): string      // "2024-01-15 14:30:22"

要求：
- Prose 内 code 块使用等宽字体 + 浅色背景（用 --bg-elevated）
- 所有时间戳统一通过 formatRelative 渲染，禁止原始 ISO 字符串暴露在 UI
- 不修改任何现有消息发送逻辑

门禁：build 通过，手工验证消息时间戳显示为相对时间。

任务：重构消息气泡组件，达到 OpenWebUI 级别渲染质量。

目标文件：
- src/components/chat/MessageBubble.tsx（修改，保留原有 props 接口）
- src/components/chat/MessageBubble.module.css（新建）

视觉规格：
用户消息：
  - 靠右对齐，max-width: 75%
  - 背景 var(--msg-user-bg)，白色文字
  - border-radius: var(--radius-bubble)
  - padding: var(--space-3) var(--space-4)
  - 右侧小头像（用户首字母 Avatar，20px 圆形，teal 背景）

AI 消息：
  - 靠左对齐，max-width: 85%
  - 背景 var(--msg-ai-bg)
  - border-radius: var(--radius-bubble-ai)
  - 内容用 <Prose> 包裹，react-markdown 渲染
  - 左侧 AI 图标（心形/脑形 SVG，24px，品牌色）

时间戳：
  - 消息下方，使用 <MessageTime>，字号 11px，text-muted 颜色
  - hover 消息气泡时才完整显示，默认 opacity: 0.5

操作菜单（hover 出现）：
  - 复制按钮（copy icon，12px）
  - 仅 AI 消息：重新生成按钮
  - 使用 opacity + transform 的 CSS transition 出现，不用 JS 控制 display

严重度标注（仅当消息 metadata 含 crisis_level 时）：
  - high：左侧 3px border，颜色 var(--crisis-high)
  - medium：左侧 3px border，颜色 var(--crisis-medium)
  - 不破坏现有 crisis_level 数据流，仅读取不写入

要求：
- 保持现有 MessageBubble props interface，只可扩展不可删减
- SSE 流式消息期间不显示操作菜单
- 流式消息末尾用 <span> 光标动画（blink，1s，reduced-motion 时隐藏）

门禁：build 通过，手工验证：发消息 / AI 回复 / 停止生成 三个场景。

任务：升级消息输入区，增加自适应高度和快捷功能区。

目标文件：
- src/components/chat/MessageInput.tsx（修改）
- src/components/chat/MessageInput.module.css（新建或修改）

视觉规格：
容器：
  - 背景 var(--input-bg)，border 1px var(--input-border)，radius var(--radius-lg)
  - box-shadow: 0 0 0 3px transparent，focus-within 时 box-shadow: 0 0 0 3px var(--brand-subtle)
  - transition: box-shadow var(--duration-fast) var(--ease-out)

Textarea：
  - min-height: 44px，max-height: 200px，自动随内容增长
  - 无边框，背景透明，resize: none
  - placeholder: "和我聊聊你的心情..."

底部工具栏（flex row，space-between）：
  左侧：字数计数（text-muted，仅超过 200 字时显示）
  右侧：
    - 停止按钮（流式生成时显示，红色，square icon）
    - 发送按钮（teal 背景，发送 icon，disabled 时 opacity 0.4）
    - Enter 发送，Shift+Enter 换行（保持现有逻辑不变）

要求：
- 自适应高度用 useRef + scrollHeight 实现，不依赖外部库
- 不改变发送消息的 handler，不改变 SSE 连接逻辑
- 停止按钮绑定现有 stop 回调，不新增

门禁：build 通过，手工验证：多行输入 / 发送 / 流式时停止。

任务：升级会话列表侧栏 UI，增加搜索和视觉分组。

目标文件：
- src/components/sidebar/ConversationList.tsx（修改）
- src/components/sidebar/ConversationList.module.css（新建）

视觉规格：
侧栏容器：
  - 背景 var(--sidebar-bg)
  - 顶部：logo 区 + "新建会话" 按钮（teal，全宽，radius-md）
  - 搜索框（图标 + input，border，radius-md，下方 16px margin）

会话列表项：
  - padding: var(--space-2) var(--space-3)，radius-md
  - hover: background var(--bg-elevated)
  - active: background var(--sidebar-active)，左侧 2px teal border
  - 标题（单行截断）+ 最后消息时间（right-align，text-muted，11px）
  - hover 时右侧出现删除/重命名 icon（opacity transition）

分组（"今天" / "昨天" / "更早"）：
  - 基于 conversation.created_at 计算
  - 分组标题：text-muted，11px，uppercase letter-spacing: 0.08em

要求：
- 搜索过滤在前端本地完成，不新增 API 调用
- 删除/重命名操作绑定现有 handler
- 不改变会话列表的数据获取逻辑

门禁：build 通过，手工验证：会话切换 / 新建会话 / 搜索过滤。

任务：为核心交互添加 Framer Motion 动效，必须 respect prefers-reduced-motion。

依赖安装：
  npm install framer-motion

目标文件：
- src/components/ui/AnimatedMount.tsx（新建，通用动效封装）
- src/components/chat/MessageList.tsx（修改，仅添加 AnimatedMount 包裹）

AnimatedMount.tsx 规格：
  props: {
    children: React.ReactNode;
    direction?: 'up' | 'down' | 'left' | 'right';  // 默认 'up'
    delay?: number;  // ms，默认 0
  }

  实现：
  - 使用 framer-motion <motion.div>
  - 入场：opacity 0→1，translateY 8px→0（或对应方向），duration: 0.22s，ease: [0.16,1,0.3,1]
  - 使用 useReducedMotion() hook：为 true 时动效关闭（仅保留 opacity 渐变，duration 降至 0.1s）

消息列表：
  - 每条新消息（role=user 或 role=assistant 首次出现）用 AnimatedMount 包裹
  - 历史消息加载时不触发动效（通过 isNew: boolean prop 区分）

侧栏会话项：
  - 列表重新渲染时用 <AnimatePresence> 包裹 map，key 为 conversation.id
  - 出场：opacity 1→0，x 0→-10px，duration: 0.15s

要求：
- 不允许 any 类型
- 不修改消息数据流，只在渲染层添加包裹
- 动效不得影响页面布局（全部用 transform，不用 height/margin 动效）

门禁：build 通过，手工验证：reduced-motion 媒体查询启用时动效是否正确降级。

任务：升级欢迎屏和空会话状态，体现心理健康产品的温度感。

目标文件：
- src/components/chat/WelcomeScreen.tsx（修改）

视觉规格：
居中布局，垂直 flex，gap: var(--space-6)：
  
  图标区：
    - 心形 + 渐变圆形背景，80px，品牌色
    - 使用 SVG 内联，不依赖外部图标库
    - 入场有缩放动效（scale 0.8→1，opacity 0→1）

  标题文字：
    "今天，你感觉怎么样？"  // h2，text-primary，font-weight 600，text-center
    副标题：text-muted，14px，max-width 320px，text-center，line-height 1.6

  建议问题（Suggested Questions）：
    - 最多 4 条，来自现有 Dify suggested_questions 接口
    - 卡片样式：背景 var(--bg-elevated)，border var(--border-default)，radius-md
    - hover：border-color 变为 var(--brand-primary)，transition
    - 点击替代用户输入（绑定现有 handler）
    - 用 AnimatedMount 做 stagger 入场（delay 0 / 80 / 160 / 240ms）

要求：
- 不改变 suggested_questions 的获取逻辑
- 不添加新的数据请求
- 空会话时显示，有消息后隐藏（复用现有条件逻辑）

门禁：build 通过，手工验证：新建会话看到欢迎屏 / 发送消息后欢迎屏消失。

每批次执行时你必须：

1. 开始前：
   git add -A && git commit -m "chore: pre-upgrade checkpoint [batch-X]"

2. 执行中：
   - 先读取目标文件现有实现，再决定修改方式
   - 修改量超过 100 行时主动暂停，输出当前进度，等待确认
   - 遇到类型冲突优先使用类型扩展（extend / intersect），不删除现有类型

3. 执行后，输出以下检查清单（必须逐项确认）：
   [ ] npm run build 零报错
   [ ] TypeScript tsc --noEmit 零 error
   [ ] 修改文件数 ≤ 本批次规定上限
   [ ] 没有删除现有功能
   [ ] 没有新增 API 调用（除非批次明确要求）
   [ ] 新增代码无 any 扩散
   [ ] 没有遗留 console.log

4. 如果任意一项未通过：
   git revert HEAD
   输出失败原因和建议修复方案，等待人工决策后再继续。