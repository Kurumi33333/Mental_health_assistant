import { type FC } from 'react';
import { ThreadPrimitive } from '@assistant-ui/react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import {
  WarmChatIcon,
  WarmLeafIcon,
  WarmNoteIcon,
  WarmTrendIcon,
} from '@/components/common';

/**
 * 空对话的「建议提问」卡片。
 *
 * ⚠️ 这里替换掉了原来的**圆形漂浮气泡**（`WelcomeBubbleItem` + `useWelcomeBubblePhysics`）。
 * 原因：圆形装不下整句话。气泡半径 72–78px → 直径约 150px，扣掉 `px-4` 内边距后
 * 文字区只有约 112px 宽，而 `--font-size-chat-bubble` 是 **22px** ——
 * 一行只放得下 5 个汉字，长问题必然被 `-webkit-line-clamp: 3` 截成
 * 「我最近感 / 到有些焦 / 虑，该怎…」。把圆放大到装得下，又会在 375px 窄屏上严重重叠。
 * 物理漂浮本身是巧思，但**形状与内容不匹配**，所以整体换成可读的卡片列表。
 *
 * 图标按序号轮换 —— 问题文本来自后端，无法按语义映射，固定轮换至少保证视觉有节奏。
 */

const SUGGESTION_ICONS = [WarmChatIcon, WarmNoteIcon, WarmTrendIcon, WarmLeafIcon];

interface WelcomeSuggestionCardProps {
  question: string;
  index: number;
}

export const WelcomeSuggestionCard: FC<WelcomeSuggestionCardProps> = ({ question, index }) => {
  const Icon = SUGGESTION_ICONS[index % SUGGESTION_ICONS.length];

  return (
    <ThreadPrimitive.Suggestion prompt={question} autoSend asChild>
      <button
        type="button"
        className={cn(
          'group/sug flex h-full w-full items-start gap-3.5 rounded-[var(--radius-lg)] border border-border bg-card p-4 text-left shadow-card',
          MOTION_FOUNDATION.css.transitions.default,
          'hover:border-[color:var(--border-emphasis)] hover:shadow-card-hover',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        )}
      >
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--surface-bg)]">
          <Icon className="h-4 w-4 text-[color:var(--severity-low-ink)]" strokeWidth={1.6} />
        </span>

        <span className="min-w-0 flex-1 text-token-body leading-[1.7] text-[color:var(--text-primary)]">
          {question}
        </span>

        <ArrowUpRight
          className="mt-1 h-4 w-4 flex-shrink-0 text-[color:var(--text-tertiary)] transition-transform motion-duration-normal motion-ease-out group-hover/sug:-translate-y-0.5 group-hover/sug:translate-x-0.5"
          strokeWidth={1.75}
          aria-hidden
        />
      </button>
    </ThreadPrimitive.Suggestion>
  );
};

export default WelcomeSuggestionCard;
