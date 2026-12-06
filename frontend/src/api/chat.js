import client from './client'

// 获取聊天列表
export const getChatList = () => client.get('/api/chat/list')

// 获取聊天记录
export const getChatMessages = (chatId, params = {}) => client.get(`/api/chat/${chatId}/messages`, { params })

// 发送消息
export const sendMessage = (chatId, content) => client.post(`/api/chat/${chatId}/message`, { content })

// 标记聊天为已读
export const markChatAsRead = (chatId) => client.post(`/api/chat/${chatId}/read`)

// 创建新聊天
export const createChat = (data) => client.post('/api/chat', data)

// 获取未读消息计数
export const getUnreadCount = () => client.get('/api/chat/unread-count')