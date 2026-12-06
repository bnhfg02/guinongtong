import React, { useEffect, useRef } from 'react'
import { Avatar } from 'antd'
import useAIStore from '@/store/useAIStore'

function TypingDots() {
  return (
    <div className="flex gap-1 px-3 py-2">
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className="w-2 h-2 rounded-full bg-gray-400"
          style={{ animation: `typing-dot 1.2s ease-in-out ${i * 0.2}s infinite` }}
        />
      ))}
    </div>
  )
}

function MessageItem({ msg }) {
  const isUser = msg.role === 'user'

  return (
    <div className={`flex gap-2 mb-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* 头像 */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-lg flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #f97316, #fbbf24)' }}>
          🍊
        </div>
      )}

      {/* 气泡 */}
      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? 'bg-green-500 text-white rounded-br-sm'
            : msg.error
            ? 'bg-red-50 text-red-600 border border-red-200'
            : 'bg-gray-100 text-gray-800 rounded-bl-sm'
        }`}>
          {msg.streaming && !msg.content ? <TypingDots /> : msg.content}
          {msg.streaming && msg.content && (
            <span className="inline-block w-0.5 h-4 bg-gray-500 ml-0.5 animate-[blink_1s_infinite]" />
          )}
        </div>
        <span className="text-xs text-gray-400 mt-1 px-1">
          {new Date(msg.timestamp).toLocaleTimeString('zh', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
          我
        </div>
      )}
    </div>
  )
}

export default function AIMessageList() {
  const { messages } = useAIStore()
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="h-full overflow-y-auto px-3 py-3 space-y-1">
      {messages.map(msg => (
        <MessageItem key={msg.id} msg={msg} />
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
