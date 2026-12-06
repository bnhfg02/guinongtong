import axios from 'axios'
import useAuthStore from '../store/useAuthStore'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || 'http://localhost:3001',
  timeout: 15000,
  withCredentials: true,
})

let retryCount = 0
const MAX_RETRY = 3

// Mock 数据提供器（预览模式使用）
const getMockResponse = (url) => {
  const isMock = import.meta.env.VITE_ENABLE_MOCK === 'true'
  if (!isMock) return null

  // 上传接口的 mock 响应（返回假的 URL）
  if (url.includes('/api/upload/')) {
    return { 
      code: 200, 
      data: { 
        url: `https://picsum.photos/400/300?random=${Date.now()}`,
        filename: 'mock-image.jpg'
      }, 
      message: 'success' 
    }
  }

  // 通用 mock 响应
  const mockResponses = {
    '/api/products': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/orders': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/chat/unread-count': { code: 200, data: { count: 0 }, message: 'success' },
    '/api/chat/list': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/chat/messages': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/chat/': { code: 200, data: { id: null }, message: 'success' },
    '/api/inquiries': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/market/products': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/market/procurement': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/procurement': { code: 200, data: { list: [], total: 0 }, message: 'success' },
    '/api/logistics/track': { code: 200, data: { tracks: [] }, message: 'success' },
    '/api/analytics/dashboard': { code: 200, data: { stats: {} }, message: 'success' },
    '/api/analytics/trade-flow': { code: 200, data: { data: [] }, message: 'success' },
    '/api/analytics/monthly-export': { code: 200, data: { data: [] }, message: 'success' },
    '/api/analytics/price-trend': { code: 200, data: { data: [] }, message: 'success' },
    '/api/analytics/demand-heatmap': { code: 200, data: { data: [] }, message: 'success' },
    '/api/users/profile': { code: 200, data: {}, message: 'success' },
    '/api/ai/chat': { code: 200, data: { reply: '预览模式下 AI 对话不可用' }, message: 'success' },
    '/api/ai/material': { code: 200, data: { content: '' }, message: 'success' },
    '/api/health': { code: 200, data: { status: 'ok' }, message: 'success' },
  }

  // 精确匹配
  for (const [path, response] of Object.entries(mockResponses)) {
    if (url.includes(path)) return response
  }

  // 通用匹配（未匹配的 API 返回空数据）
  if (url.startsWith('/api/')) {
    return { code: 200, data: null, message: 'success' }
  }

  return null
}

const getTokenFromStorage = () => {
  // 优先从 Zustand store 获取最新状态（最准确）
  try {
    const token = useAuthStore.getState().token
    if (token) {
      return token
    }
  } catch (e) {
    console.warn('[API] 从 Zustand 取 token 失败:', e)
  }

  // 如果 store 取不到，降级到 localStorage
  try {
    const stored = localStorage.getItem('guinongtong-auth')
    if (stored) {
      const parsed = JSON.parse(stored)
      // 兼容 Zustand persist 的存储结构 (state.token)
      return parsed.state?.token || parsed.token || null
    }
  } catch (e) {
    console.warn('[API] Failed to get token from storage:', e)
  }
  return null
}

client.interceptors.request.use(config => {
  const token = getTokenFromStorage()
  let lang = 'zh'
  try {
    const langStore = localStorage.getItem('guinongtong-language')
    lang = langStore ? JSON.parse(langStore).language : 'zh'
  } catch {
    lang = 'zh'
  }

  // 调试：看看能不能拿到 token
  const authStoreRaw = localStorage.getItem('guinongtong-auth')
  console.log('[API] 调试: localStorage 中的 auth 存储:', authStoreRaw)
  console.log('[API] 调试: 取到的 token:', token ? token.substring(0, 30) + '...' : null)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
    console.log('[API] ✅ 已添加 Authorization 头')
  } else {
    console.warn('[API] ⚠️ 没有找到 token')
  }
  config.params = { ...config.params, lang }
  
  console.log(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`, {
    hasData: !!config.data,
    timeout: config.timeout
  })
  
  return config
})

const clearAuthStorage = () => {
  try {
    localStorage.removeItem('guinongtong-auth')
    localStorage.removeItem('guinongtong-language')
  } catch (e) {
    console.warn('[API] Failed to clear auth storage:', e)
  }
  // 避免使用 window.location.href 强制跳转，让 React 路由处理
  // window.location.href = '/login'
}

client.interceptors.response.use(
  res => {
    retryCount = 0
    console.log(`[API-SUCCESS] ${res.config.url}`, res.status)
    return res.data
  },
  async err => {
    const originalRequest = err.config
    
    console.error('[API-ERROR] 详细信息:', {
      url: originalRequest?.url,
      method: originalRequest?.method,
      message: err.message,
      code: err.code,
      hasResponse: !!err.response,
      hasRequest: !!err.request,
      status: err.response?.status,
      responseData: err.response?.data
    })

    if (err.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      // clearAuthStorage() // 演示模式下禁用，因为没有真实 token
      return Promise.reject(err.response?.data || err)
    }

    if ((err.code === 'ECONNABORTED' || err.code === 'ECONNREFUSED' || 
         err.message?.includes('Network Error') || err.message?.includes('timeout')) &&
        retryCount < MAX_RETRY && !originalRequest._retry) {
      
      retryCount++
      console.warn(`[API-RETRY] 第${retryCount}次重试 ${originalRequest?.url} (最多${MAX_RETRY}次)`)
      
      await new Promise(resolve => setTimeout(resolve, 1000 * retryCount))
      
      return client(originalRequest)
    }

    // 网络错误时，检查是否可以使用 mock 数据
    if (!err.response && err.request) {
      const mockData = getMockResponse(originalRequest?.url)
      if (mockData) {
        console.warn(`[API-MOCK] 使用 mock 数据替代 ${originalRequest?.url}`)
        return mockData
      }
      
      const networkError = new Error('网络连接失败')
      networkError.code = 'NETWORK_ERROR'
      networkError.details = {
        baseURL: originalRequest?.baseURL,
        url: originalRequest?.url,
        timeout: originalRequest?.timeout,
        possibleCauses: [
          '后端服务未启动',
          '网络连接中断',
          '防火墙阻止',
          'CORS跨域失败',
          '服务器无响应'
        ]
      }
      return Promise.reject(networkError)
    }
    
    return Promise.reject(err.response?.data || err)
  }
)

export const checkServerHealth = async () => {
  try {
    const response = await client.get('/health', { timeout: 5000 })
    return { success: true, data: response }
  } catch (error) {
    console.error('[HEALTH-CHECK] 服务器健康检查失败:', error)
    return { 
      success: false, 
      error: error.message || '无法连接到服务器',
      details: error.details || {}
    }
  }
}

export default client
