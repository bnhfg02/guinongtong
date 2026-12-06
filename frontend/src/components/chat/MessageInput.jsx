import React, { useState } from 'react';
import { Input, Button, Space, Tooltip } from 'antd';
import { SendOutlined, PictureOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

const { TextArea } = Input;

const MessageInput = ({ onSendMessage, loading }) => {
  const [message, setMessage] = useState('');
  const { t } = useTranslation();

  const handleSend = () => {
    if (message.trim()) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && e.shiftKey === false) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="message-input" style={{ borderTop: '1px solid #e8e8e8', padding: '12px 16px', background: '#fafafa' }}>
      <Space style={{ width: '100%' }} size={8}>
        <Tooltip title={t('chat.sendImage', '发送图片')}>
          <Button
            icon={<PictureOutlined />}
            size="small"
            shape="circle"
          />
        </Tooltip>
        <TextArea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={t('chat.inputPlaceholder', '输入消息...')}
          rows={1}
          autoSize={{ minRows: 1, maxRows: 4 }}
          style={{ flex: 1, resize: 'none' }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleSend}
          loading={loading}
          disabled={!message.trim()}
          style={{
            backgroundColor: message.trim() ? '#16a34a' : undefined,
            borderColor: message.trim() ? '#16a34a' : undefined,
          }}
        >
          {t('chat.send', '发送')}
        </Button>
      </Space>
    </div>
  );
};

export default MessageInput;
