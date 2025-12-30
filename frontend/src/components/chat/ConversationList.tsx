import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { api } from '@/services/api';
import type { Conversation } from '@/services/api';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquarePlus } from 'lucide-react';
import Header from '@/components/layout/Header';
import ChatItem from '@/components/chat/ChatItem';

interface ConversationsListProps {
  currentConversation: Conversation | null;
  onSelectConversation: (conversation: Conversation) => void;
  onConversationsChange?: (conversations: Conversation[]) => void;
  onCreateConversation?: () => void;
}

export interface ConversationsListRef {
  refresh: () => Promise<void>;
}

const ConversationsList = forwardRef<ConversationsListRef, ConversationsListProps>(({  
  currentConversation, 
  onSelectConversation,
  onConversationsChange,
  onCreateConversation
}, ref) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadConversations = async () => {
    setIsLoading(true);
    try {
      const data = await api.getConversations();
      setConversations(data);
      
      // 如果没有当前会话且有会话列表，自动选择第一个
      if (data.length > 0 && !currentConversation) {
        onSelectConversation(data[0]);
      }
      
      // 确保在选择会话后再通知父组件
      onConversationsChange?.(data);
    } catch (error) {
      console.error('加载会话列表失败:', error);
      onConversationsChange?.([]);
    } finally {
      setIsLoading(false);
    }
  };

  // 暴露刷新方法给父组件
  useImperativeHandle(ref, () => ({
    refresh: loadConversations
  }));

  useEffect(() => {
    loadConversations();
  }, []);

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
      // 如果删除的是当前会话，切换到第一个会话
      if (currentConversation?.id === conversationId) {
        if (updatedConversations.length > 0) {
          onSelectConversation(updatedConversations[0]);
        } else {
          onSelectConversation(null as any);
        }
      }
    } catch (error: any) {
      console.error('删除会话失败:', error);
    }
  };

  return (
    <div className="w-[260px] bg-[#171717] flex flex-col">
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
        <h2 className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">
          你的聊天
        </h2>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2">
          {isLoading ? (
            <div className="text-center text-white/40 py-8 text-[13px]">加载中...</div>
          ) : conversations.length === 0 ? (
            <div className="text-center text-white/40 py-8 text-[13px]">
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
