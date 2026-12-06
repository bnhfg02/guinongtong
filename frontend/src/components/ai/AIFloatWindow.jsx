import React, { useRef, useState, useEffect } from 'react'
import Draggable from 'react-draggable'
import useAIStore from '@/store/useAIStore'
import useAuthStore from '@/store/useAuthStore'
import AIAvatar from './AIAvatar'
import AIChatPanel from './AIChatPanel'

export default function AIFloatWindow() {
  const { isOpen, toggleOpen } = useAIStore()
  const { user } = useAuthStore()
  const nodeRef = useRef(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null

  return (
    <Draggable
      nodeRef={nodeRef}
      bounds="body"
      handle=".ai-drag-handle"
      defaultPosition={{ x: window.innerWidth - 100, y: window.innerHeight - 160 }}
    >
      <div
        ref={nodeRef}
        className="fixed z-[9999] select-none"
        style={{ position: 'fixed' }}
      >
        {isOpen ? (
          <AIChatPanel />
        ) : (
          <div className="ai-drag-handle">
            <AIAvatar
              size={64}
              onClick={toggleOpen}
              status="idle"
            />
            {/* 提示气泡 */}
            <div className="absolute -top-10 -left-16 bg-white rounded-xl px-3 py-1 shadow-lg text-xs text-gray-700 whitespace-nowrap opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
              👋 有问题找我！
            </div>
          </div>
        )}
      </div>
    </Draggable>
  )
}
