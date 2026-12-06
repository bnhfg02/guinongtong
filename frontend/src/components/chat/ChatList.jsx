import React from 'react';
import { List, Avatar, Badge, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

const { Text, Paragraph } = Typography;

const ChatList = ({ chats, onChatSelect, currentChatId }) => {
  const { t } = useTranslation();

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isYesterday) return t('chat.yesterday', '昨天');
    return date.toLocaleDateString([], { month: '2-digit', day: '2-digit' });
  };

  return (
    <div className="chat-list" style={{ height: '100%', borderRight: '1px solid #e8e8e8', display: 'flex', flexDirection: 'column' }}>
      {/* 标题栏 */}
      <div className="p-4 border-b" style={{ flexShrink: 0 }}>
        <h3 className="text-lg font-semibold m-0">{t('chat.title', '消息')}</h3>
      </div>
      {/* 聊天列表 */}
      <List
        className="chat-list-content"
        style={{ height: 'calc(100% - 57px)', overflow: 'auto', flex: 1 }}
        dataSource={chats}
        renderItem={(chat) => (
          <List.Item
            key={chat.id}
            onClick={() => onChatSelect(chat)}
            className={`cursor-pointer chat-item ${currentChatId === chat.id ? 'bg-blue-50' : ''}`}
            hoverable
            style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {/* 头像 + 未读角标 */}
              <Badge count={chat.unreadCount || 0} size="small" offset={[-4, 4]}>
                <Avatar
                  size={44}
                  style={{
                    backgroundColor: chat.unreadCount > 0 ? '#16a34a' : '#d9d9d9',
                    fontWeight: chat.unreadCount > 0 ? 600 : 400,
                    flexShrink: 0,
                  }}
                >
                  {(chat.otherPartyName || '?').charAt(0)}
                </Avatar>
              </Badge>

              {/* 内容区 */}
              <div style={{ marginLeft: 12, flex: 1, minWidth: 0 }}>
                {/* 第一行：名称 + 时间 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <Text
                    strong
                    style={{
                      fontSize: 14,
                      color: chat.unreadCount > 0 ? '#000' : '#333',
                      maxWidth: '60%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {chat.otherPartyName || '-'}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12, flexShrink: 0, marginLeft: 8 }}>
                    {chat.lastMessageTime || chat.last_message_time ? formatTime(chat.lastMessageTime || chat.last_message_time) : ''}
                  </Text>
                </div>
                {/* 第二行：最后消息预览 */}
                <Paragraph
                  ellipsis={{ rows: 1 }}
                  type="secondary"
                  style={{
                    fontSize: 13,
                    marginBottom: 0,
                    color: chat.unreadCount > 0 ? '#000' : '#999',
                    fontWeight: chat.unreadCount > 0 ? 500 : 400,
                  }}
                >
                  {chat.lastMessage || chat.last_message || t('chat.noMessageContent', '无消息')}
                </Paragraph>
              </div>
            </div>
          </List.Item>
        )}
        locale={{ emptyText: t('chat.noMessages', '暂无消息') }}
      />
    </div>
  );
};

export default ChatList;
