---
name: liquid-glass-patterns
description: Reuse the project's existing liquid glass card patterns, hover effects, and mouse spotlight tracking for frontend glass UI work. Use when implementing or refactoring glass cards, spotlight hover, GlassCard-based surfaces, or liquid glass interactions in frontend/src/**/*.tsx and frontend/src/**/*.css.
---

# Liquid Glass Patterns

## When to use

- 为前端新增或重构液态玻璃卡片、胶囊容器、统计卡、分析卡
- 需要复用当前项目已有的玻璃 hover 动效、浮起反馈、鼠标高光追踪
- 需要排查 `frontend/src/components/common/GlassCard.tsx` 的棕色描边、伪元素高光、spotlight 叠层问题

## When NOT to use

- 只是普通表单、基础按钮、文本排版，不需要液态玻璃表现
- 只是改字体、文案、数据逻辑，不涉及玻璃视觉层
- 需要创建一套全新玻璃协议；此时应先评估是否应该直接扩展 `../frontend-style-system/SKILL.md` 约束，而不是绕开现有实现另起一套

## Source of truth

- 玻璃卡片组件入口：`frontend/src/components/common/GlassCard.tsx`
- 液态玻璃样式真相源：`frontend/src/styles/components-glass.css`
- spotlight / tilt 鼠标追踪 Hook：`frontend/src/hooks/useGlassCardSpotlight.ts`
- 玻璃变量与色阶映射：`frontend/src/styles/theme.css`

优先级规则：

1. 先复用 `frontend/src/components/common/GlassCard.tsx`
2. 再复用 `.glass-card` / `.glass-card-interactive` / `.glass-no-border` / `.glass-card-spotlight`（全局已统一为重质感液态玻璃协议）
3. 需要鼠标高光追踪时，接入 `frontend/src/hooks/useGlassCardSpotlight.ts`
4. 不要在业务组件里重复实现近似的渐变、高光、内阴影、伪元素描边、hover 玻璃反馈

## Inputs required

- 目标组件或页面文件路径
- 该元素是“普通玻璃卡片”还是“带 spotlight 追踪的玻璃卡片”
- 是否需要显式保留轮廓高光；默认应视为不需要

## Workflow

1. 先判断容器类型。
   - 普通液态玻璃卡片：直接用 `frontend/src/components/common/GlassCard.tsx`
   - 需要 hover 浮起 + 鼠标高光追踪：在 `GlassCard` 上叠加 `.glass-card-spotlight`，并接入 `frontend/src/hooks/useGlassCardSpotlight.ts`

2. 默认关闭轮廓描边。
   - `GlassCard` 的 `edgeHighlight` 默认已开启（重质感液态玻璃需要边缘高光）
   - 只有确实需要无描边拼接（例如贴边拼接容器）时，才显式关闭
   - 若出现“棕色边框”，先检查 `.glass-card::before` / `.glass-card::after` 与 `edgeHighlight`，再判断是否应改为 `.glass-no-border`

3. 为交互卡片选择合适协议。
   - 普通 hover：复用 `.glass-card-interactive`
   - spotlight hover：复用 `.glass-card-spotlight`
   - 明确不要把两套近似但冲突的 hover 逻辑混写在业务组件里

4. 需要鼠标高光追踪时，直接复用 Hook。
   - 从 `frontend/src/hooks/useGlassCardSpotlight.ts` 取得 `handlePointerMove` 与 `handlePointerLeave`
   - 绑定到卡片根节点
   - 不要在业务组件里重新写 `getBoundingClientRect()`、`--glass-spotlight-x`、`--glass-tilt-rotate-x` 这一套逻辑

5. 输入框/胶囊容器不要误用卡片协议。
   - 聊天输入框这类胶囊容器优先看 `frontend/src/components/chat/MessageInput.tsx` 与其当前根节点类组合
   - 如果只是输入容器，不要为了“更像玻璃”而随意把所有输入框都改成 `.glass-card`

## Recommended patterns

### A. 普通液态玻璃卡片

- 复用 `frontend/src/components/common/GlassCard.tsx`
- 使用默认 `.glass-card`
- 默认保持 `edgeHighlight` 开启

### B. Spotlight 卡片

- 在 `GlassCard` 上添加 `.glass-card-spotlight`
- 接入 `frontend/src/hooks/useGlassCardSpotlight.ts`
- 参考现有实现：`frontend/src/components/common/StatCard.tsx`、`frontend/src/components/assessment/AssessmentCard.tsx`、`frontend/src/components/analytics/BaseChart.tsx`、`frontend/src/components/analytics/EmotionHeatmapMiniCard.tsx`

## Forbidden patterns

- 在业务组件重新手写一份玻璃渐变、伪元素高光、内阴影、hover 浮起协议
- 不经评估就直接覆写 `.glass-card` / `.glass-card-spotlight` 的局部变量或伪元素行为
- 在业务组件里复制 `frontend/src/hooks/useGlassCardSpotlight.ts` 的鼠标坐标计算逻辑
- 将“棕色边框”先归因到容器布局，而不先检查 `edgeHighlight` 与伪元素高光链路

## Examples

- 量表卡复用：`frontend/src/components/assessment/AssessmentCard.tsx`
- 统计卡复用：`frontend/src/components/common/StatCard.tsx`
- 数据分析图表卡复用：`frontend/src/components/analytics/BaseChart.tsx`
- 热力图分析卡复用：`frontend/src/components/analytics/EmotionHeatmapMiniCard.tsx`

## Troubleshooting

- 出现棕色描边：先检查 `.glass-no-border` 是否生效，再检查 `.glass-card::before` / `.glass-card::after`
- hover 效果不一致：检查是否同时混用了 `.glass-card-interactive` 和业务层自定义 transform
- 鼠标高光不跟随：检查是否真的绑定了 `handlePointerMove` / `handlePointerLeave`
- 触屏设备效果异常：确认没有绕开 `frontend/src/hooks/useGlassCardSpotlight.ts` 里的 pointerType 与 reduced-motion 保护
