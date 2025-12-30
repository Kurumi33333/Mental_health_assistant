import { useState, useEffect, useRef, useLayoutEffect, memo } from 'react';
import { api } from '@/services/api';
import type { Conversation, Message } from '@/services/api';
import type { ConversationsListRef } from '@/components/chat/ConversationList';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowDown, Send, StopCircle } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import ConversationList from '@/components/chat/ConversationList';
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer';

// 提取消息气泡组件 - 使用 memo 优化性能
const MessageBubble = memo(({ message }: { message: Message }) => {
  const isUser = message.sender === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end"> {/* 用户消息右对齐 */}
        <div
          className="max-w-[70%] bg-white/[0.06] border border-white/[0.10] px-4 py-2.5"
          style={{ borderRadius: '16px 16px 4px 16px' }}
        >
          <div className="text-white/92 chat-message-text">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center"> {/* 助手消息居中 */}
      <div className="max-w-[80%]">
        <MarkdownRenderer
          content={message.content}
          className="text-white/90 chat-markdown"
        />
      </div>
    </div>
  );
});

MessageBubble.displayName = 'MessageBubble';

export default function ChatPage() {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [allMessages, setAllMessages] = useState<Record<number, Message[]>>({});
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingMessageIdRef = useRef<number | null>(null);
  const streamingConversationIdRef = useRef<number | null>(null);
  const streamingContentRef = useRef<string>(''); // 用 ref 存储流式内容，确保获取最新值

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const isUserScrollingRef = useRef(false);
  const conversationListRef = useRef<ConversationsListRef>(null);

  // 修复 currentMsgs 的类型问题
  const currentMsgs: Message[] = currentConversation && Array.isArray(allMessages[currentConversation.id])
    ? (allMessages[currentConversation.id] as unknown as Message[])
    : [];

  useEffect(() => {
    let isMounted = true;
    const id = currentConversation?.id;
    if (!id) return;

    // 如果本地已经有这个会话的消息了，就不要再拉或覆盖
    if (allMessages[id] !== undefined) return;

    api.getMessages(id).then(data => {
      if (isMounted) {
        setAllMessages(prev => {
          // 如果在请求过程中，本地已经先有了消息（比如用户手动发了一条），就不要用历史覆盖
          if (prev[id] && prev[id].length > 0) {
            return prev;
          }
          return { ...prev, [id]: data };
        });
      }
    }).catch(error => {
      if (isMounted) {
        console.error('加载消息失败:', error);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [currentConversation?.id]);

  // 使用 useLayoutEffect 避免闪烁，并且只在真正需要时滚动
  useLayoutEffect(() => {
    const scrollContainer = scrollAreaRef.current;
    if (scrollContainer) {
      const handleSmoothScroll = () => {
        if (!isUserScrollingRef.current) {
          requestAnimationFrame(() => {
            scrollContainer.scrollTo({
              top: scrollContainer.scrollHeight,
              behavior: 'smooth',
            });
          });
        }
      };

      handleSmoothScroll();
    }
  }, [currentMsgs, isSending]);

  useEffect(() => {
    const scrollContainer = scrollAreaRef.current;
    if (!scrollContainer) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
      const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
      const nearBottom = distanceFromBottom < 48;
      isUserScrollingRef.current = !nearBottom;
      setShowScrollToBottom(!nearBottom && currentMsgs.length > 0);
    };
    handleScroll();
    scrollContainer.addEventListener('scroll', handleScroll);
    return () => {
      scrollContainer.removeEventListener('scroll', handleScroll);
    };
  }, [currentMsgs.length]);

  // 不再需要单独的 loadMessages

  const scrollToBottom = () => {
    const scrollContainer = scrollAreaRef.current;
    if (!scrollContainer) return;
    isUserScrollingRef.current = false;
    setShowScrollToBottom(false);
    scrollContainer.scrollTo({ top: scrollContainer.scrollHeight, behavior: 'smooth' });
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsSending(false);
      streamingMessageIdRef.current = null;
      streamingConversationIdRef.current = null;
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputMessage.trim() || isSending) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    streamingContentRef.current = '';

    let conversationId = currentConversation?.id;
    if (!conversationId) {
      try {
        const newConversation = await api.createConversation();
        conversationId = newConversation.id;
        setCurrentConversation(newConversation);
        // 不用在这里 set 空数组
      } catch (error) {
        console.error("Failed to create a new conversation:", error);
        alert("无法创建新会话，请稍后再试。");
        return;
      }
    }

    const cid = conversationId!;
    const tempUserMessageId = Date.now();
    const tempUserMessage: Message = {
      id: tempUserMessageId,
      conversation_id: cid,
      sender: 'user',
      content: userMessage,
      created_at: new Date().toISOString(),
    };
    const tempAssistantMessageId = tempUserMessageId + 1;
    const tempAssistantMessage: Message = {
      id: tempAssistantMessageId,
      conversation_id: cid,
      sender: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    };
    setAllMessages((prev: Record<number, Message[]>) => {
      const updatedMessages = [...(prev[cid] || []), tempUserMessage, tempAssistantMessage];
      return { ...prev, [cid]: updatedMessages };
    });

    setIsSending(true);
    streamingMessageIdRef.current = tempAssistantMessageId;
    streamingConversationIdRef.current = cid;

    // 创建新的 AbortController 用于取消请求
    abortControllerRef.current = new AbortController();

    await api.sendMessageStream(
      { conversation_id: cid, message: userMessage },
      (event) => {
        if (event.event === 'message') {
          const newContent = event.answer || '';
          streamingContentRef.current += newContent;

          setAllMessages(prev => {
            const msgs = prev[cid] || [];
            if (streamingMessageIdRef.current == null) return prev;

            const idx = msgs.findIndex(m => m.id === streamingMessageIdRef.current);
            if (idx === -1) return prev;

            const next = [...msgs];
            next[idx] = { ...next[idx], content: streamingContentRef.current };
            return { ...prev, [cid]: next };
          });
        } else if (event.event === 'message_end') {
          setIsSending(false);
          streamingMessageIdRef.current = null;
          streamingConversationIdRef.current = null;
          abortControllerRef.current = null;
        }
      },
      (error) => {
        console.error('发送失败:', error);
        setIsSending(false);
        streamingMessageIdRef.current = null;
        streamingConversationIdRef.current = null;
        streamingContentRef.current = '';
        abortControllerRef.current = null;
      },
      abortControllerRef.current.signal
    );
  };

  const hasStreamingContent = (() => {
    const streamingId = streamingMessageIdRef.current;
    if (streamingId == null || currentConversation?.id !== streamingConversationIdRef.current) return false;

    const idx = currentMsgs.findIndex(m => m.id === streamingId);
    if (idx === -1) return false;

    return !!currentMsgs[idx]?.content.trim().length;
  })();

  return (
    <MainLayout
      showSidebar={isSidebarOpen}
      onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
      sidebar={
        <ConversationList
          ref={conversationListRef}
          currentConversation={currentConversation}
          onSelectConversation={setCurrentConversation}
        />
      }
    >
      <div className="flex flex-col h-full relative">
        {/* 消息流区域 - 滚动 */}
        <div
          ref={scrollAreaRef}
          className="flex-1 overflow-y-auto"
          style={{ overflowAnchor: 'none', paddingBottom: 112 }} // 预留输入框高度空间
        >
          <div className="max-w-[1040px] mx-auto px-6 md:px-8 py-8">
            <div className="space-y-6">
              {currentMsgs.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}

              {/* 等待 AI 响应 */}
              {isSending && !hasStreamingContent && (
                <div className="flex justify-start message-enter">
                  <div className="flex items-center gap-2.5 text-[13px] text-white/50 px-1">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms', animationDuration: '1s' }}></div>
                      <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms', animationDuration: '1s' }}></div>
                      <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms', animationDuration: '1s' }}></div>
                    </div>
                    AI 正在思考
                  </div>
                </div>
              )}
            </div>

            <div
              ref={messagesEndRef}
              className="h-6"
              style={{ overflowAnchor: 'none' }}
            />
          </div>
        </div>

        <div
          className={`absolute right-6 bottom-36 transition-opacity duration-300 ${showScrollToBottom ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="h-11 w-11 rounded-full bg-white/10 border border-white/15 text-white hover:bg-white/20"
            onClick={scrollToBottom}
          >
            <ArrowDown className="w-4 h-4" />
          </Button>
        </div>

        {/* 悬浮输入区 - 仅在消息内容区底部中央 */}
        <div className="pointer-events-none">
          <div className="absolute left-0 right-0 bottom-6 z-30 flex justify-center pointer-events-none">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-2xl px-4 md:px-0 pointer-events-auto"
              style={{ pointerEvents: 'auto' }}
            >
              <div className="flex items-end gap-3 bg-[#0b0c0f]/90 backdrop-blur-md border border-white/10 rounded-2xl px-4 py-3 shadow-2xl">
                <Textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="输入您的消息... (Enter 发送，Shift+Enter 换行)"
                  disabled={isSending}
                  className="flex-1 min-h-[52px] max-h-[160px] resize-none bg-transparent text-white"
                  rows={1}
                />
                {isSending ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    onClick={handleStopGeneration}
                    className="h-[52px] px-5 hover:bg-destructive/10 hover:text-destructive"
                    title="停止生成"
                  >
                    <StopCircle className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={!inputMessage.trim()}
                    size="lg"
                    className="h-[52px] px-5"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
