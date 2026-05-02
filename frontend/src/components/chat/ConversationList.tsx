import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import Header from '@/components/layout/Header';
import ChatItem from '@/components/chat/ChatItem';
import { EmptyState, LoadingState } from '@/components/common';
import { MessageSquare } from 'lucide-react';
import type { Conversation } from '@/services/api';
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
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const groups: Record<'今天' | '昨天' | '更早', Conversation[]> = {
      今天: [],
      昨天: [],
      更早: [],
    };

    filtered.forEach((conv) => {
      const date = new Date(conv.created_at);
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
        <Button
          variant="cta"
          onClick={onCreateConversation}
          className={styles.newButton}
        >
          新建聊天
        </Button>
      </div>

      <div className={styles.searchWrap}>
        <div className={`input-capsule-shell ${styles.searchShell}`}>
          <div className={`glass-card glass-no-border rounded-[var(--radius-pill)] glass-pill-clip input-capsule ${styles.searchBox}`}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`input-capsule-field ${styles.searchInput}`}
              placeholder="搜索会话"
            />
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2 overflow-hidden">
          {isLoading ? (
            <LoadingState className="py-4" />
          ) : !hasConversation ? (
            <EmptyState icon={MessageSquare} title="暂无会话" description="点击上方按钮开始新对话" />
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
                    <AnimatePresence initial={false}>
                      {items.map((conv) => (
                        <motion.div
                          key={conv.id}
                          variants={CHAT_UX.conversationListMotion.item}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                        >
                          <ChatItem
                            id={conv.id}
                            title={conv.title || `会话 ${conv.id}`}
                            timestamp={conv.created_at}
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


