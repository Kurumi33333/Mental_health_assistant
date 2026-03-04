import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquarePlus } from 'lucide-react';
import Header from '@/components/layout/Header';
import ChatItem from '@/components/chat/ChatItem';
import { LoadingState } from '@/components/common';
import { formatDate } from '@/lib/helpers';
import type { Conversation } from '@/services/api';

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
  return (
    <div className="w-[260px] flex flex-col">
      <Header />

      <div className="px-2 pb-3">
        <Button
          onClick={onCreateConversation}
          variant="secondary"
          className="w-full justify-start"
        >
          <MessageSquarePlus className="w-4 h-4 mr-2" />
          新建聊天
        </Button>
      </div>

      <div className="px-3 py-2">
        <h2 className="text-[11px] font-semibold text-foreground/45 uppercase tracking-wider">
          你的聊天
        </h2>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2">
          {isLoading ? (
            <LoadingState className="py-4" />
          ) : conversations.length === 0 ? (
            <div className="text-center text-foreground/35 py-8 text-[13px]">
              暂无会话
            </div>
          ) : (
            conversations.map((conv) => (
              <ChatItem
                key={conv.id}
                id={conv.id}
                title={conv.title || `会话 ${conv.id}`}
                timestamp={formatDate(conv.created_at, 'relative')}
                isActive={currentConversation?.id === conv.id}
                onClick={() => onSelectConversation(conv)}
                onDelete={onDeleteConversation}
                onRename={onRenameConversation}
                onPin={onPinConversation}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}


