/**
 * 前端流式对话集成示例
 * 
 * 本文件展示如何在 React 组件中使用新的流式 API
 */

import { useState, useEffect } from 'react';
import { api, StreamMessageEvent } from './src/services/api';

// ==================== 示例 1: 基础流式对话 ====================

export function BasicStreamingChat() {
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [conversationId, setConversationId] = useState<number | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) return;

    setIsLoading(true);
    setResponse(''); // 清空之前的回复

    try {
      await api.sendMessageStream(
        { 
          conversation_id: conversationId, 
          message 
        },
        // onMessage 回调 - 处理每个 SSE 事件
        (event: StreamMessageEvent) => {
          switch (event.event) {
            case 'conversation_id':
              // 新会话创建，保存会话 ID
              setConversationId(event.conversation_id!);
              console.log('新会话 ID:', event.conversation_id);
              break;

            case 'message':
              // AI 回复的内容增量，累积显示
              setResponse(prev => prev + (event.answer || ''));
              break;

            case 'message_end':
              // 流结束
              console.log('流结束，Dify 会话 ID:', event.conversation_id);
              break;
          }
        },
        // onError 回调 - 错误处理
        (error: string) => {
          console.error('发送失败:', error);
          alert(`发送失败: ${error}`);
        }
      );
    } catch (error) {
      console.error('请求出错:', error);
    } finally {
      setIsLoading(false);
      setMessage(''); // 清空输入框
    }
  };

  return (
    <div>
      <div>
        <textarea 
          value={message} 
          onChange={(e) => setMessage(e.target.value)}
          placeholder="输入消息..."
        />
        <button onClick={handleSend} disabled={isLoading}>
          {isLoading ? '发送中...' : '发送'}
        </button>
      </div>
      
      {response && (
        <div style={{ whiteSpace: 'pre-wrap' }}>
          {response}
        </div>
      )}
    </div>
  );
}

// ==================== 示例 2: 完整聊天组件 ====================

interface ChatMessage {
  id?: number;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function FullStreamingChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [conversationId, setConversationId] = useState<number | undefined>(undefined);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentResponse, setCurrentResponse] = useState('');

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isStreaming) return;

    const userMessage: ChatMessage = {
      sender: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };

    // 立即显示用户消息
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsStreaming(true);
    setCurrentResponse('');

    try {
      // 创建占位的 assistant 消息
      const assistantMessageIndex = messages.length + 1;

      await api.sendMessageStream(
        { 
          conversation_id: conversationId, 
          message: inputMessage 
        },
        (event: StreamMessageEvent) => {
          if (event.event === 'conversation_id') {
            setConversationId(event.conversation_id!);
          } 
          else if (event.event === 'message') {
            // 累积 AI 回复
            setCurrentResponse(prev => prev + (event.answer || ''));
          } 
          else if (event.event === 'message_end') {
            // 流结束，将完整回复添加到消息列表
            setMessages(prev => [...prev, {
              sender: 'assistant',
              content: currentResponse,
              timestamp: new Date(),
            }]);
            setCurrentResponse('');
            setIsStreaming(false);
          }
        },
        (error: string) => {
          console.error('错误:', error);
          setMessages(prev => [...prev, {
            sender: 'assistant',
            content: `❌ 错误: ${error}`,
            timestamp: new Date(),
          }]);
          setIsStreaming(false);
          setCurrentResponse('');
        }
      );
    } catch (error) {
      console.error('发送失败:', error);
      setIsStreaming(false);
      setCurrentResponse('');
    }
  };

  return (
    <div>
      {/* 消息列表 */}
      <div style={{ height: '400px', overflowY: 'auto' }}>
        {messages.map((msg, index) => (
          <div key={index} style={{ 
            padding: '10px',
            backgroundColor: msg.sender === 'user' ? '#e3f2fd' : '#f5f5f5',
            margin: '5px',
            borderRadius: '8px'
          }}>
            <strong>{msg.sender === 'user' ? '你' : 'AI'}:</strong>
            <div>{msg.content}</div>
          </div>
        ))}

        {/* 实时显示正在生成的回复 */}
        {currentResponse && (
          <div style={{ 
            padding: '10px',
            backgroundColor: '#f5f5f5',
            margin: '5px',
            borderRadius: '8px',
            opacity: 0.8
          }}>
            <strong>AI:</strong>
            <div>{currentResponse}<span className="cursor">▊</span></div>
          </div>
        )}
      </div>

      {/* 输入框 */}
      <div style={{ marginTop: '10px' }}>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="输入消息..."
          disabled={isStreaming}
          style={{ width: '80%', padding: '10px' }}
        />
        <button 
          onClick={handleSendMessage}
          disabled={isStreaming || !inputMessage.trim()}
          style={{ padding: '10px', marginLeft: '5px' }}
        >
          {isStreaming ? '发送中...' : '发送'}
        </button>
      </div>
    </div>
  );
}

// ==================== 示例 3: 会话管理集成 ====================

export function ConversationManager() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<number | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  // 加载会话列表
  const loadConversations = async () => {
    try {
      const data = await api.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('加载会话失败:', error);
    }
  };

  // 重命名会话
  const handleRename = async (conversationId: number) => {
    if (!newTitle.trim()) return;

    try {
      await api.updateConversation(conversationId, newTitle);
      await loadConversations(); // 重新加载列表
      setIsRenaming(false);
      setNewTitle('');
    } catch (error) {
      console.error('重命名失败:', error);
    }
  };

  // 组件加载时获取会话列表
  useEffect(() => {
    loadConversations();
  }, []);

  return (
    <div>
      <h3>会话列表</h3>
      <button onClick={loadConversations}>刷新</button>
      
      <ul>
        {conversations.map(conv => (
          <li 
            key={conv.id}
            onClick={() => setSelectedConversation(conv.id)}
            style={{ 
              cursor: 'pointer',
              backgroundColor: selectedConversation === conv.id ? '#e3f2fd' : 'transparent',
              padding: '10px',
              borderBottom: '1px solid #ddd'
            }}
          >
            <div>
              <strong>{conv.title || '未命名会话'}</strong>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRenaming(true);
                  setNewTitle(conv.title);
                }}
              >
                重命名
              </button>
            </div>
            <small>
              最后更新: {new Date(conv.updated_at).toLocaleString()}
            </small>
          </li>
        ))}
      </ul>

      {/* 重命名对话框 */}
      {isRenaming && (
        <div style={{ 
          position: 'fixed', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          backgroundColor: 'white',
          padding: '20px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          borderRadius: '8px'
        }}>
          <h4>重命名会话</h4>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="输入新标题"
          />
          <div>
            <button onClick={() => handleRename(selectedConversation!)}>
              确定
            </button>
            <button onClick={() => setIsRenaming(false)}>
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== 示例 4: 使用 React Hook ====================

export function useStreamingChat(initialConversationId?: number) {
  const [conversationId, setConversationId] = useState<number | undefined>(initialConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentResponse, setCurrentResponse] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (message: string) => {
    if (!message.trim() || isStreaming) return;

    const userMsg: ChatMessage = {
      sender: 'user',
      content: message,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsStreaming(true);
    setCurrentResponse('');
    setError(null);

    try {
      await api.sendMessageStream(
        { conversation_id: conversationId, message },
        (event: StreamMessageEvent) => {
          if (event.event === 'conversation_id') {
            setConversationId(event.conversation_id);
          } else if (event.event === 'message') {
            setCurrentResponse(prev => prev + (event.answer || ''));
          } else if (event.event === 'message_end') {
            setMessages(prev => [...prev, {
              sender: 'assistant',
              content: currentResponse,
              timestamp: new Date(),
            }]);
            setCurrentResponse('');
            setIsStreaming(false);
          }
        },
        (err: string) => {
          setError(err);
          setIsStreaming(false);
        }
      );
    } catch (err: any) {
      setError(err.message);
      setIsStreaming(false);
    }
  };

  return {
    conversationId,
    messages,
    currentResponse,
    isStreaming,
    error,
    sendMessage,
  };
}

// 使用 Hook 的组件示例
export function ChatWithHook() {
  const [inputValue, setInputValue] = useState('');
  const { 
    conversationId, 
    messages, 
    currentResponse, 
    isStreaming, 
    error, 
    sendMessage 
  } = useStreamingChat();

  const handleSubmit = () => {
    sendMessage(inputValue);
    setInputValue('');
  };

  return (
    <div>
      <h3>会话 ID: {conversationId || '未创建'}</h3>
      
      {messages.map((msg, i) => (
        <div key={i}>
          <strong>{msg.sender}:</strong> {msg.content}
        </div>
      ))}

      {currentResponse && (
        <div>
          <strong>assistant:</strong> {currentResponse}▊
        </div>
      )}

      {error && <div style={{ color: 'red' }}>错误: {error}</div>}

      <input
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
        disabled={isStreaming}
      />
      <button onClick={handleSubmit} disabled={isStreaming}>
        发送
      </button>
    </div>
  );
}
