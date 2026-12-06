import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useChatStore = create(
  persist(
    (set, get) => ({
      // 聊天列表
      chats: [],
      // 当前选中的聊天
      currentChat: null,
      // 当前聊天的消息记录
      messages: {},
      // 加载状态
      loading: false,
      // 错误信息
      error: null,
      // 未读消息计数
      unreadCount: 0,

      // 设置聊天列表
      setChats: (chats) => set({ chats }),

      // 设置当前聊天
      setCurrentChat: (chat) => set({ currentChat: chat }),

      // 设置消息记录
      setMessages: (chatId, messages) => set(state => ({
        messages: {
          ...state.messages,
          [chatId]: messages
        }
      })),

      // 添加新消息
      addMessage: (chatId, message) => set(state => ({
        messages: {
          ...state.messages,
          [chatId]: [...(state.messages[chatId] || []), message]
        }
      })),

      // 更新消息状态
      updateMessageStatus: (chatId, messageId, status) => set(state => ({
        messages: {
          ...state.messages,
          [chatId]: (state.messages[chatId] || []).map(msg => 
            msg.id === messageId ? { ...msg, status } : msg
          )
        }
      })),

      // 设置加载状态
      setLoading: (loading) => set({ loading }),

      // 设置错误信息
      setError: (error) => set({ error }),

      // 更新未读消息计数
      setUnreadCount: (count) => set({ unreadCount: count }),

      // 标记聊天为已读
      markAsRead: (chatId) => set(state => ({
        chats: state.chats.map(chat => 
          chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
        )
      })),

      // 清空状态
      clearChatState: () => set({
        chats: [],
        currentChat: null,
        messages: {},
        loading: false,
        error: null,
        unreadCount: 0
      })
    }),
    {
      name: 'guinongtong-chat',
      partialize: (state) => ({
        currentChat: state.currentChat,
        unreadCount: state.unreadCount
      })
    }
  )
)

export default useChatStore