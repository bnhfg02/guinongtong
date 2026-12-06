import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Spin } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import ChatWindow from '@/components/chat/ChatWindow';
import useChatStore from '@/store/useChatStore';
import useAuthStore from '@/store/useAuthStore';

const ChatPage = () => {
  const { user } = useAuthStore();
  const {
    chats,
    setChats,
    currentChat,
    setCurrentChat,
    messages,
    setMessages,
    addMessage,
    setLoading,
    loading,
  } = useChatStore();
  
  const [initError, setInitError] = useState(null);
  const isMounted = useRef(true);

  // 获取聊天列表
  const fetchChatList = useCallback(async () => {
    if (!isMounted.current) return;
    setLoading(true);
    setInitError(null);
    
    try {
      const client = (await import('@/api/client')).default;
      const res = await client.get('/api/chat/list');
      if (isMounted.current) {
        setChats(res?.data?.list || res?.list || []);
      }
    } catch (err) {
      console.warn('[ChatPage] 获取聊天列表失败:', err);
      if (isMounted.current) {
        setChats([]);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [setChats, setLoading]);

  useEffect(() => {
    isMounted.current = true;
    fetchChatList();
    
    return () => {
      isMounted.current = false;
    };
  }, [fetchChatList]);

  // 获取聊天记录
  useEffect(() => {
    if (!currentChat?.id) return;
    
    let cancelled = false;
    
    const fetchMessages = async () => {
      try {
        const client = (await import('@/api/client')).default;
        const res = await client.get(`/api/chat/messages?chatId=${currentChat.id}`);
        if (!cancelled && isMounted.current) {
          setMessages(currentChat.id, res?.data || res?.list || []);
        }
      } catch (err) {
        console.warn('[ChatPage] 获取聊天记录失败:', err);
        if (!cancelled && isMounted.current) {
          setMessages(currentChat.id, []);
        }
      }
    };

    fetchMessages();
    return () => { cancelled = true; };
  }, [currentChat?.id, setMessages]);

  // 处理聊天选择
  const handleChatSelect = (chat) => {
    setCurrentChat(chat);
  };

  // 处理发送消息
  const handleSendMessage = async (content) => {
    if (!currentChat?.id || !content?.trim()) return;

    try {
      const client = (await import('@/api/client')).default;
      const res = await client.post(`/api/chat/send?chatId=${currentChat.id}`, { content });
      if (res?.data) {
        addMessage(currentChat.id, res.data);
        fetchChatList();
      }
    } catch (err) {
      console.warn('[ChatPage] 发送消息失败:', err);
    }
  };

  // 初始加载状态
  if (loading && chats.length === 0) {
    return (
      <div style={{ 
        height: 'calc(100vh - 112px)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#fafafa'
      }}>
        <Spin size="large" tip="加载消息中..." />
      </div>
    );
  }

  return (
    <div className="chat-page" style={{ height: 'calc(100vh - 112px)' }}>
      <ChatWindow
        chats={chats}
        messages={messages[currentChat?.id] || []}
        onChatSelect={handleChatSelect}
        onSendMessage={handleSendMessage}
        currentChat={currentChat}
        loading={loading}
        currentUserId={user?.id}
      />
    </div>
  );
};

export default ChatPage;
