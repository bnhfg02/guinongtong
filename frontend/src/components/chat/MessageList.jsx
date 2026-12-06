import React, { useEffect, useRef } from 'react';
import { List, Avatar, Typography, Space, Tooltip } from 'antd';
import { CheckOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

const MessageList = ({ messages, currentUserId }) => {
  const messagesEndRef = useRef(null);
  const { t } = useTranslation();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="message-list" style={{ height: 'calc(100% - 120px)', overflow: 'auto', padding: '16px' }}>
      <List
        dataSource={messages}
        renderItem={(message) => {
          const isSelf = message.senderId === currentUserId || message.sender_id === currentUserId;
          return (
            <List.Item className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`} style={{ border: 'none', padding: '8px 0' }}>
              <div className={`max-w-[70%] ${isSelf ? 'text-right' : 'text-left'}`}>
                {!isSelf && (
                  <div className="flex items-center mb-1">
                    <Avatar size={28} style={{ backgroundColor: '#16a34a', marginRight: '8px' }}>
                      {(message.senderName || '?').charAt(0)}
                    </Avatar>
                    <Text className="text-xs text-gray-500">{message.senderName}</Text>
                  </div>
                )}
                <div
                  className={`inline-block p-3 rounded-lg ${
                    isSelf ? 'bg-blue-500 text-white rounded-tr-sm' : 'bg-white text-gray-800 rounded-tl-sm'
                  }`}
                  style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.08)' }}
                >
                  <Text style={{ color: isSelf ? '#fff' : undefined }}>{message.content}</Text>
                </div>
                <div className="flex items-center mt-1">
                  <Text className="text-xs text-gray-400">
                    {message.timestamp ? message.timestamp.slice(11, 16) : ''}
                  </Text>
                  {isSelf && (
                    <Tooltip title={message.status === 'read' ? t('chat.read', '已读') : t('chat.sent', '已发送')}>
                      <Space size={4} className="ml-2">
                        {message.status === 'read' ? (
                          <CheckCircleOutlined style={{ color: '#1677ff', fontSize: 14 }} />
                        ) : (
                          <CheckOutlined style={{ color: '#bfbfbf', fontSize: 14 }} />
                        )}
                      </Space>
                    </Tooltip>
                  )}
                </div>
              </div>
            </List.Item>
          );
        }}
        locale={{ emptyText: t('chat.startChatting', '开始聊天吧！') }}
      />
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
