import React from 'react'

export default function AIAvatar({ size = 60, onClick, className = '', status = 'idle' }) {
  // status: 'idle' | 'thinking' | 'speaking'
  const animationClass = {
    idle: 'animate-[bounce-gentle_3s_ease-in-out_infinite]',
    thinking: 'animate-pulse',
    speaking: 'animate-[bounce-gentle_0.8s_ease-in-out_infinite]',
  }[status]

  return (
    <div
      onClick={onClick}
      className={`relative cursor-pointer select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* 光晕圆圈 */}
      <div className="absolute inset-0 rounded-full animate-[pulse-ring_2s_ease-out_infinite]"
        style={{ background: 'rgba(34,197,94,0.3)' }} />

      {/* 主体圆圈 */}
      <div
        className={`relative rounded-full flex items-center justify-center shadow-lg ${animationClass}`}
        style={{
          width: size, height: size,
          background: 'linear-gradient(135deg, #f97316 0%, #fb923c 40%, #fbbf24 100%)',
          fontSize: size * 0.5,
        }}
      >
        🍊
      </div>

      {/* 小绿点（在线状态） */}
      <div className="absolute bottom-1 right-1 w-3 h-3 rounded-full bg-green-400 border-2 border-white" />
    </div>
  )
}
