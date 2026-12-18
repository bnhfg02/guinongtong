import React, { useEffect, useRef } from 'react'
import { CloseOutlined, MinusOutlined } from '@ant-design/icons'
import useAIStore from '@/store/useAIStore'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import AIAvatar from './AIAvatar'
import AIMessageList from './AIMessageList'
import AIInputBar from './AIInputBar'
import AIQuickActions from './AIQuickActions'
import { useAIChat } from '@/hooks/useAIChat'

export default function AIChatPanel() {
  const { setOpen, messages, isStreaming } = useAIStore()
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const { sendMessage } = useAIChat()

  // 首次打开时，发送欢迎消息
  useEffect(() => {
    if (messages.length === 0) {
      const welcome = user?.role === 'farmer'
        ? `你好，${user?.nickname || '农民朋友'}！我是桂柑柑 🍊，你的专属助农小助手。\n\n你可以问我：\n• 怎么上架农产品\n• 现在什么农产品好卖\n• 跨境物流怎么选\n• 怎么申请绿色认证\n\n有什么需要帮忙的吗？`
        : `Hello! I'm 桂柑柑 🍊, your ASEAN trade assistant!\n\nI can help you:\n• Find quality agricultural products from Guangxi\n• Calculate customs duties & logistics costs\n• Track your orders\n• Analyze market trends\n\nHow can I assist you today?`

      useAIStore.getState().addMessage({
        role: 'assistant',
        content: welcome,
        id: 'welcome-' + Date.now()
      })
    }
  }, [])

  return (
    <div
      className="bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100"
      style={{ width: 'min(380px, calc(100vw - 32px))', height: 'min(580px, calc(100dvh - 32px))' }}
    >
      {/* 头部（可拖拽区域） */}
      <div
        className="ai-drag-handle flex items-center gap-3 px-4 py-3 cursor-grab active:cursor-grabbing"
        style={{ background: 'linear-gradient(135deg, #166534, #22c55e)' }}
      >
        <AIAvatar size={36} status={isStreaming ? 'speaking' : 'idle'} />
        <div className="flex-1">
          <div className="text-white font-bold text-sm">桂柑柑 AI 助手</div>
          <div className="text-green-200 text-xs">
            {isStreaming ? '正在回复...' : '在线 · 7×24小时服务'}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setOpen(false)}
            className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
          >
            <MinusOutlined style={{ fontSize: 12 }} />
          </button>
          <button
            onClick={() => setOpen(false)}
            className="w-7 h-7 rounded-full bg-white/20 hover:bg-red-400 flex items-center justify-center text-white transition-colors"
          >
            <CloseOutlined style={{ fontSize: 12 }} />
          </button>
        </div>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-hidden">
        <AIMessageList />
      </div>

      {/* 快捷操作 */}
      <AIQuickActions onSelect={sendMessage} />

      {/* 输入栏 */}
      <AIInputBar onSend={sendMessage} />
    </div>
  )
}
