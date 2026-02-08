import { useState, useEffect, useRef, forwardRef, useImperativeHandle, useCallback } from 'react';
import { api } from '@/services/api';
import type { Conversation } from '@/services/api';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquarePlus } from 'lucide-react';
import Header from '@/components/layout/Header';
import ChatItem from '@/components/chat/ChatItem';
import { LoadingState } from '@/components/common';

interface ConversationsListProps {
  currentConversation: Conversation | null;
  onSelectConversation: (conversation: Conversation) => void;
  onConversationsChange?: (conversations: Conversation[]) => void;
  onCreateConversation?: () => void;
  onDeleteConversation?: (conversationId: number) => void;
}

export interface ConversationsListRef {
  refresh: () => Promise<void>;
}

const ConversationsList = forwardRef<ConversationsListRef, ConversationsListProps>(({
  currentConversation,
  onSelectConversation,
  onConversationsChange,
  onCreateConversation,
  onDeleteConversation
}, ref) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // 用 ref 记录是否已经执行过自动选择，防止每次加载列表都重置
  const hasInitializedRef = useRef(false);

  // 加载会话列表 - 移除 currentConversation 依赖，避免切换会话时重复请求
  const loadConversations = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getConversations();
      setConversations(data);
      onConversationsChange?.(data);
    } catch (error) {
      console.error('加载会话列表失败:', error);
      onConversationsChange?.([]);
    } finally {
      setIsLoading(false);
    }
  }, [onConversationsChange]);

  // 暴露刷新方法给父组件
  useImperativeHandle(ref, () => ({
    refresh: loadConversations
  }), [loadConversations]);

  // 初始加载
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // 自动选择逻辑：仅在首次获取到数据且当前无选中会话时触发
  useEffect(() => {
    if (!hasInitializedRef.current && conversations.length > 0) {
      if (!currentConversation) {
        onSelectConversation(conversations[0]);
      }
      hasInitializedRef.current = true;
    }
  }, [conversations, currentConversation, onSelectConversation]);

  const handleCreateConversation = () => {
    if (onCreateConversation) {
      onCreateConversation();
    }
  };

  const handleDeleteConversation = async (conversationId: number) => {
    try {
      await api.deleteConversation(conversationId);
      const updatedConversations = conversations.filter(conv => conv.id !== conversationId);
      setConversations(updatedConversations);
      onConversationsChange?.(updatedConversations);
      // 通知父组件清理该会话的消息数据
      onDeleteConversation?.(conversationId);
      // 如果删除的是当前会话，切换到第一个会话
      if (currentConversation?.id === conversationId) {
        if (updatedConversations.length > 0) {
          onSelectConversation(updatedConversations[0]);
        } else {
          onSelectConversation(null as unknown as Conversation);
        }
      }
    } catch (error) {
      console.error('删除会话失败:', error);
    }
  };

  const handleRenameConversation = async (conversationId: number, newTitle: string) => {
    try {
      await api.updateConversation(conversationId, newTitle);
      // 更新本地状态
      setConversations(prev => 
        prev.map(conv => 
          conv.id === conversationId ? { ...conv, title: newTitle } : conv
        )
      );
    } catch (error) {
      console.error('重命名会话失败:', error);
    }
  };

  return (
    <div className="w-[260px] flex flex-col">
      <Header />

      <div className="px-2 pb-3">
        <Button
          onClick={handleCreateConversation}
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
                timestamp={new Date(conv.created_at).toLocaleDateString('zh-CN', {
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
                isActive={currentConversation?.id === conv.id}
                onClick={() => onSelectConversation(conv)}
                onDelete={handleDeleteConversation}
                onRename={handleRenameConversation}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
});

ConversationsList.displayName = 'ConversationsList';

export default ConversationsList;
