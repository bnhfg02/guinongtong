import React, { useState, useEffect } from 'react';
import { Layout, Button, Typography, Empty, Spin } from 'antd';
import { ArrowLeftOutlined, UserOutlined, MessageOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import ChatList from './ChatList';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { useTranslation } from 'react-i18next';

const { Header, Content } = Layout;
const { Title } = Typography;

const ChatWindow = ({
  chats,
  messages,
  onChatSelect,
  onSendMessage,
  currentChat,
  loading,
  currentUserId,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleBack = () => {
    // 根据当前用户角色导航回对应页面
    const path = window.location.pathname.startsWith('/buyer') ? '/buyer' : '/farmer';
    navigate(path);
  };

  // 加载状态
  if (loading && !currentChat) {
    return (
      <Layout style={{ height: '100vh' }}>
        <Layout.Sider width={300} theme="light" style={{ borderRight: '1px solid #e8e8e8' }}>
          <ChatList
            chats={chats}
            onChatSelect={onChatSelect}
            currentChatId={currentChat?.id}
          />
        </Layout.Sider>
        <Layout>
          <div className="h-full flex items-center justify-center">
            <Spin size="large" tip="加载中..." />
          </div>
        </Layout>
      </Layout>
    );
  }

  return (
    <Layout style={{ height: '100vh' }}>
      <Layout.Sider width={300} theme="light" style={{ borderRight: '1px solid #e8e8e8' }}>
        <ChatList
          chats={chats}
          onChatSelect={onChatSelect}
          currentChatId={currentChat?.id}
        />
      </Layout.Sider>
      <Layout>
        {currentChat ? (
          <>
            <Header style={{ padding: '0 24px', background: '#fff', borderBottom: '1px solid #e8e8e8' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Button
                    type="text"
                    icon={<ArrowLeftOutlined />}
                    onClick={handleBack}
                    style={{ marginRight: '16px' }}
                  />
                  <div className="flex items-center">
                    <UserOutlined style={{ fontSize: '24px', marginRight: '12px', color: '#16a34a' }} />
                    <div>
                      <Title level={5} style={{ margin: 0 }}>{currentChat.otherPartyName}</Title>
                      <div className="text-xs text-gray-400">{currentChat.otherPartyRole}</div>
                    </div>
                  </div>
                </div>
              </div>
            </Header>
            <Content style={{ padding: 0, margin: 0, height: 'calc(100vh - 64px)' }}>
              <MessageList
                messages={messages}
                currentUserId={currentUserId}
              />
              <MessageInput
                onSendMessage={onSendMessage}
                loading={loading}
              />
            </Content>
          </>
        ) : (
          <div className="h-full flex items-center justify-center" style={{ background: '#fafafa' }}>
            <Empty
              image={<MessageOutlined style={{ fontSize: 64, color: '#d9d9d9' }} />}
              description={
                <div style={{ marginTop: 16 }}>
                  <p style={{ color: '#8c8c8c', fontSize: 16, marginBottom: 8 }}>
                    {chats.length === 0 ? '暂无消息' : '请选择一个聊天会话'}
                  </p>
                  {chats.length === 0 && (
                    <p style={{ color: '#bfbfbf', fontSize: 14 }}>
                      开始与农户/采购商沟通吧
                    </p>
                  )}
                </div>
              }
            />
          </div>
        )}
      </Layout>
    </Layout>
  );
};

export default ChatWindow;
