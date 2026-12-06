/**
 * 🎯 极简版商品图片组件 - 彻底修复所有显示问题
 * 
 * 设计原则：
 * - ✅ 最简化的逻辑，减少出错可能
 * - ✅ 不依赖复杂的状态管理
 * - ✅ 直接使用原生<img>标签 + CSS控制
 * - ✅ 保证在任何情况下都能显示图片或fallback
 */

import React from 'react'
import { Spin } from 'antd'
import { LoadingOutlined } from '@ant-design/icons'

const API_BASE = import.meta.env?.VITE_API_BASE || 'http://localhost:3001'

const OptimizedProductImage = ({
  src,
  alt = '商品图片',
  width = '100%',
  height = 200,
  objectFit = 'cover',
  fallbackIcon = null,
  fallbackText = null,
  style = {},
  className = '',
  showLoading = true,
  lazy = true,
  onClick,
}) => {
  // 🔴 核心修复：直接解析URL，不做过度处理
  const resolvedSrc = (() => {
    if (!src || typeof src !== 'string') return ''
    const trimmed = src.trim()
    if (!trimmed) return ''
    if (trimmed.startsWith('data:')) return ''  // 过滤base64
    if (trimmed.startsWith('blob:')) return ''   // 过滤blob
    // 补全基础路径
    if (trimmed.startsWith('/')) {
      return `${API_BASE.replace(/\/+$/, '')}${trimmed}`
    }
    return trimmed
  })()

  // 判断是否有有效图片
  const hasValidImage = !!resolvedSrc && resolvedSrc.length > 10

  // 如果没有有效图片，直接返回fallback（不渲染img）
  if (!hasValidImage) {
    return (
      <div
        style={{
          width,
          height: typeof height === 'number' ? `${height}px` : height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 50%, #bbf7d0 100%)',
          borderRadius: 8,
          overflow: 'hidden',
          ...style,
        }}
        className={className}
      >
        {fallbackIcon && (
          <span style={{ fontSize: typeof height === 'number' ? Math.min(height * 0.3, 64) : 48, opacity: 0.6 }}>
            {fallbackIcon}
          </span>
        )}
      </div>
    )
  }

  // ✅ 有有效图片时：始终渲染img标签，不隐藏！
  return (
    <div
      style={{
        width,
        height: typeof height === 'number' ? `${height}px` : height,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#f9fafb',
        borderRadius: 8,
        ...style,
      }}
      className={className}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {/* 🔴 关键修复：图片始终可见，不依赖onLoad事件来决定是否显示 */}
      <img
        src={resolvedSrc}
        alt={alt}
        loading={lazy ? 'lazy' : 'eager'}
        decoding="async"
        style={{
          width: '100%',
          height: '100%',
          objectFit: objectFit,
          objectPosition: 'center',
          // ✅ 始终显示，不隐藏！
          display: 'block',
          opacity: 1,
          visibility: 'visible',
        }}
        // 错误时降级为fallback（但不影响其他正常图片）
        onError={(e) => {
          console.warn('[OptimizedImage] 图片加载失败:', resolvedSrc.substring(0, 50))
          e.target.style.display = 'none'
          e.target.nextSibling.style.display = 'flex'
        }}
      />
      
      {/* Fallback层：默认隐藏，仅当图片加载失败时显示 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'none',  // 默认隐藏
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
        }}
        className="image-fallback"
      >
        {fallbackIcon && (
          <span style={{ fontSize: 48, opacity: 0.6 }}>
            {fallbackIcon}
          </span>
        )}
        {fallbackText && (
          <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 8 }}>
            {fallbackText}
          </div>
        )}
      </div>
    </div>
  )
}

export default OptimizedProductImage
