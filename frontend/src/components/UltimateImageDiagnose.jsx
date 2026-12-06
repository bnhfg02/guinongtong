/**
 * 终极图片诊断组件
 * 用于精确定位图片无法加载的原因
 * 
 * 显示内容：
 * 1. 原始cover_image值
 * 2. 处理后的URL
 * 3. 图片加载状态
 * 4. 错误信息
 */

import React, { useState } from 'react'

const API_BASE = import.meta.env?.VITE_API_BASE || 'http://localhost:3001'

const UltimateImageDiagnose = ({ product }) => {
  const [imageStatus, setImageStatus] = useState('pending') // pending, loading, success, error
  const [errorInfo, setErrorInfo] = useState(null)

  const rawCoverImage = product.cover_image || ''
  const processedUrl = rawCoverImage.startsWith('/') 
    ? `${API_BASE}${rawCoverImage}` 
    : rawCoverImage

  const handleLoad = () => {
    setImageStatus('success')
    console.log(`✅ 图片加载成功: ${product.name_zh}`)
  }

  const handleError = (e) => {
    setImageStatus('error')
    setErrorInfo({
      message: e.nativeEvent?.message || '未知错误',
      src: e.target.src,
    })
    console.error(`❌ 图片加载失败: ${product.name_zh}`, {
      src: processedUrl,
      error: e,
    })
  }

  return (
    <div style={{
      border: '2px solid #e5e7eb',
      borderRadius: 8,
      overflow: 'hidden',
      background: '#fff',
    }}>
      {/* 调试信息面板 */}
      <div style={{
        background: '#f3f4f6',
        padding: '8px',
        fontSize: 11,
        fontFamily: 'monospace',
        borderBottom: '1px solid #e5e7eb',
      }}>
        <div style={{ color: '#6b7280', marginBottom: 4 }}>
          📦 {product.name_zh || product.displayName || '未命名'}
        </div>
        <div style={{ color: '#374151' }}>
          <strong>原始值:</strong> {rawCoverImage ? rawCoverImage.substring(0, 40) + '...' : '(空/null)'}
        </div>
        <div style={{ color: '#374151' }}>
          <strong>处理后:</strong> {processedUrl || '(null)'}
        </div>
        <div style={{ 
          color: imageStatus === 'success' ? '#059669' : 
                 imageStatus === 'error' ? '#dc2626' : '#6b7280',
          fontWeight: 'bold',
          marginTop: 4,
        }}>
          状态: {imageStatus === 'success' ? '✅ 成功' : 
                 imageStatus === 'error' ? `❌ 失败` : 
                 imageStatus === 'loading' ? '⏳ 加载中...' : '⏸️ 待测试'}
        </div>
        {errorInfo && (
          <div style={{ color: '#dc2626', marginTop: 4 }}>
            错误: {errorInfo.message}
          </div>
        )}
      </div>

      {/* 图片区域 */}
      <div style={{
        width: '100%',
        height: 160,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: imageStatus === 'error' ? '#fef2f2' : '#f9fafb',
        position: 'relative',
      }}>
        {processedUrl && (
          <img
            src={processedUrl}
            alt={product.name_zh}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              display: imageStatus === 'success' ? 'block' : 'none',
            }}
            onLoad={handleLoad}
            onError={handleError}
            onLoadStart={() => setImageStatus('loading')}
          />
        )}

        {!processedUrl && (
          <div style={{ textAlign: 'center', color: '#9ca3af' }}>
            <div style={{ fontSize: 32 }}>🚫</div>
            <div style={{ fontSize: 12 }}>无有效URL</div>
            <div style={{ fontSize: 10, marginTop: 4 }}>
              cover_image为空或无效
            </div>
          </div>
        )}

        {imageStatus === 'loading' && (
          <div style={{ textAlign: 'center', color: '#6b7280' }}>
            <div className="ant-spin ant-spin-spinning" />
            <div style={{ fontSize: 12, marginTop: 8 }}>正在加载...</div>
          </div>
        )}

        {imageStatus === 'error' && (
          <div style={{ textAlign: 'center', color: '#dc2626' }}>
            <div style={{ fontSize: 32 }}>❌</div>
            <div style={{ fontSize: 12 }}>加载失败</div>
            <button
              onClick={() => {
                setImageStatus('pending')
                setErrorInfo(null)
              }}
              style={{
                marginTop: 8,
                padding: '4px 12px',
                fontSize: 11,
                border: '1px solid #d1d5db',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              重试
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default UltimateImageDiagnose
