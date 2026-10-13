import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShinyButton } from '@/components/ui/shiny-button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { GooeyInput } from '@/components/ui/gooey-input';
import Header from '@/components/layout/Header';
import ChatItem from '@/components/chat/ChatItem';
import { EmptyState, WarmChatIcon } from '@/components/common';
import type { Conversation } from '@/types/chat';
import { CHAT_UX } from '@/lib/chat-ux-config';
import styles from './ConversationList.module.css';

/**
 * ConversationList — 纯受控展示组件
 *
 * 所有数据 & 操作均由父组件（useChatState）提供，
 * 本组件不持有任何会话状态，不发起 API 请求。
 */
interface ConversationsListProps {
  /** 会话列表 */
  conversations: Conversation[];
  /** 是否正在加载 */
  isLoading: boolean;
  /** 当前选中的会话 */
  currentConversation: Conversation | null;
  /** 选中某个会话 */
  onSelectConversation: (conversation: Conversation | null) => void;
  /** 新建聊天（仅清空选中，不调 API） */
  onCreateConversation: () => void;
  /** 删除会话 */
  onDeleteConversation: (conversationId: number) => Promise<void>;
  /** 重命名会话 */
  onRenameConversation: (conversationId: number, newTitle: string) => Promise<void>;
  /** 置顶会话 */
  onPinConversation: (conversationId: number) => void;
}

export default function ConversationList({
  conversations,
  isLoading,
  currentConversation,
  onSelectConversation,
  onCreateConversation,
  onDeleteConversation,
  onRenameConversation,
  onPinConversation,
}: ConversationsListProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const groupedConversations = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(todayStart.getDate() - 1);

    const keyword = searchTerm.trim().toLowerCase();

    const filtered = conversations
      .filter((conv) => {
        if (!keyword) return true;
        const title = (conv.title || `会话 ${conv.id}`).toLowerCase();
        return title.includes(keyword);
      })
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

    const groups: Record<'今天' | '昨天' | '更早', Conversation[]> = {
      今天: [],
      昨天: [],
      更早: [],
    };

    filtered.forEach((conv) => {
      const date = new Date(conv.updated_at);
      if (Number.isNaN(date.getTime())) {
        groups.更早.push(conv);
        return;
      }

      if (date >= todayStart) {
        groups.今天.push(conv);
      } else if (date >= yesterdayStart) {
        groups.昨天.push(conv);
      } else {
        groups.更早.push(conv);
      }
    });

    return groups;
  }, [conversations, searchTerm]);

  const hasConversation = Object.values(groupedConversations).some((items) => items.length > 0);

  return (
    <div className={styles.sidebar}>
      <Header />

      <div className={styles.headerBlock}>
        <GooeyInput
          value={searchTerm}
          onValueChange={setSearchTerm}
          placeholder="搜索会话"
          className="flex-1 min-w-0"
        />
        <ShinyButton
          onClick={onCreateConversation}
          className={`${styles.newButton} h-10 rounded-full`}
        >
          新建聊天
        </ShinyButton>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2 overflow-hidden">
          {isLoading ? (
            /*
             * 加载期**不给任何形状占位**，只留一条屏幕阅读器播报。
             *
             * 原先是 6 条 40px 单行骨架，但真实会话卡是 67px 双行（标题 + 日期）
             * 且上面还有 23px 的分组标题 —— 骨架整体比真实内容高约 115px，
             * 数据到达时列表会明显「缩一下」，看起来像一帧位移。
             *
             * 与其把骨架逐项对齐真实尺寸（维护成本高、结构一变又会错位），
             * 不如让内容自己淡入 —— 与全站「LoadingState → 内容淡入」一致。
             * 实际入场编排（`CHAT_UX.conversationListMotion`）：
             *   分组容器 opacity 0→1（when: beforeChildren）
             *   → 分组标题 opacity 0→1 + x -6→0
             *   → 各会话卡 opacity 0→1 + x -10→0，按 staggerChildren 0.06 依次进入
             *
             * ⚠️ 这套编排依赖祖先链上**没有** `AnimatePresence initial={false}`：
             *    它会经 PresenceContext 把整棵子树的入场动画静默按掉。
             *    见 components/layout/PageTransition.tsx 的长注释。
             *    症状是「数据一到就整块砸出来」——曾经就是这样，且只在硬刷新时发作。
             *
             * chunk 尚未到达的那一段仍由 ChatPage 的 Suspense 兜底负责。
             *
             * ⚠️ 这里**刻意不用 `StateSwap`**（其他「加载/空/内容」三态都用了它）：
             *    StateSwap 内部是 `AnimatePresence mode="wait"`，新内容必须等旧内容
             *    **退场动画跑完**才挂载。而本处「旧内容」是一条不可见的 sr-only 文案，
             *    为它等一个退场时长纯属白等 —— 数据一到，会话列表就会比现在晚 120~220ms
             *    才出现，而会话列表正是 /chat 的主内容。
             *    判定准则：**旧状态没有视觉体积时不要用 StateSwap**。
             *    「列表 → 空态」这一侧本来就没有退场动画，属于既有行为，本次不动。
             */
            <span className="sr-only" role="status">
              正在加载会话列表…
            </span>
          ) : !hasConversation ? (
            <EmptyState icon={WarmChatIcon} title="暂无会话" description="点击上方按钮开始新对话" />
          ) : (
            (['今天', '昨天', '更早'] as const).map((group) => {
              const items = groupedConversations[group];
              if (items.length === 0) return null;

              return (
                <div key={group}>
                  <motion.div
                    variants={CHAT_UX.conversationListMotion.group}
                    initial="hidden"
                    animate="visible"
                  >
                    <motion.div variants={CHAT_UX.conversationListMotion.header} className={styles.groupHeader}>{group}</motion.div>
                    {/*
                      ⚠️ 列表项**不要**再写 `initial="hidden" animate="visible" exit="exit"`。
                      这三个都是「变体标签」（字符串），而 framer-motion 用
                      `isControllingVariants()`（见 motion-dom 的 is-controlling-variants.mjs）判断
                      「这个组件自己管自己的变体」—— 一旦命中，它就**不继承**父级的变体上下文，
                      于是 group 上的 `staggerChildren: 0.06` / `when: 'beforeChildren'`
                      对它完全失效（那套编排只作用于「继承型」子节点）。

                      改成：入场交给父级继承（只留 `variants`），退场用**对象**形式的 `exit`。
                      对象不是变体标签（is-variant-label.mjs: `typeof v === 'string' || Array.isArray(v)`），
                      因此不会把组件变成"自管型"，退场动画照常生效
                      （`exit={{...}}` 本来就是官方用法）。
                      另外注意：父级 group 变体里**没有** `exit`，所以 `exit` 必须显式给，
                      不能指望从父级继承。

                      上一层的 <AnimatePresence> 也**不能**带 initial={false} ——
                      它会经 PresenceContext 把子项的入场一并按掉（同 PageTransition 那处，
                      只是范围小一层）。
                    */}
                    <AnimatePresence>
                      {items.map((conv) => (
                        <motion.div
                          key={conv.id}
                          variants={CHAT_UX.conversationListMotion.item}
                          exit={CHAT_UX.conversationListMotion.item.exit}
                        >
                          <ChatItem
                            id={conv.id}
                            title={conv.title || `会话 ${conv.id}`}
                            timestamp={conv.updated_at}
                            isActive={currentConversation?.id === conv.id}
                            onClick={() => onSelectConversation(conv)}
                            onDelete={onDeleteConversation}
                            onRename={onRenameConversation}
                            onPin={onPinConversation}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}


