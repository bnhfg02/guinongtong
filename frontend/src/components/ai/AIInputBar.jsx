import React, { useState, useRef } from 'react'
import { Input, Button } from 'antd'
import { SendOutlined, AudioOutlined } from '@ant-design/icons'
import useAIStore from '@/store/useAIStore'

export default function AIInputBar({ onSend }) {
  const [input, setInput] = useState('')
  const { isStreaming } = useAIStore()

  const handleSend = () => {
    if (!input.trim() || isStreaming) return
    onSend(input.trim())
    setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="px-3 py-3 border-t border-gray-100 flex gap-2 items-end">
      <Input.TextArea
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入问题，或直接说你想做什么..."
        autoSize={{ minRows: 1, maxRows: 3 }}
        disabled={isStreaming}
        style={{ borderRadius: 12, fontSize: 13 }}
        className="flex-1"
      />
      <Button
        type="primary"
        icon={<SendOutlined />}
        onClick={handleSend}
        disabled={!input.trim() || isStreaming}
        loading={isStreaming}
        style={{
          background: 'linear-gradient(135deg, #16a34a, #22c55e)',
          border: 'none',
          borderRadius: 10,
          height: 36,
          width: 36,
          minWidth: 36,
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      />
    </div>
  )
}
