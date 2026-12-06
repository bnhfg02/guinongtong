/**
 * ═════════════════════════════════════════════════════
 * 桂农智联 GuiNongZhiLian・ASEAN - 跨浏览器兼容性工具库
 * 版本: 2.0.0 | 兼容性优化版
 * 
 * 功能列表:
 * - 浏览器检测与特性检测
 * - 响应式断点管理
 * - 触摸设备检测与优化
 * - Web API Polyfill封装
 * - 网络状态监控
 * - 性能监控
 * - 错误处理与日志
 * ═════════════════════════════════════════════════════
 */

// ═══ 浏览器和设备信息 ═══

export const BrowserCompat = {
  /**
   * 检测浏览器类型和版本
   */
  getBrowserInfo() {
    const ua = navigator.userAgent
    let browser = 'Unknown'
    let version = '0'
    
    if (ua.indexOf('Firefox') > -1) {
      browser = 'Firefox'
      version = ua.match(/Firefox\/(\d+\.?\d*)/)?.[1] || '0'
    } else if (ua.indexOf('Edg') > -1) {
      browser = 'Edge'
      version = ua.match(/Edg\/(\d+\.?\d*)/)?.[1] || '0'
    } else if (ua.indexOf('Chrome') > -1) {
      browser = 'Chrome'
      version = ua.match(/Chrome\/(\d+\.?\d*)/)?.[1] || '0'
    } else if (ua.indexOf('Safari') > -1) {
      browser = 'Safari'
      version = ua.match(/Version\/(\d+\.?\d*)/)?.[1] || '0'
    } else if (ua.indexOf('MSIE') > -1 || ua.indexOf('Trident') > -1) {
      browser = 'IE'
      version = ua.match(/(?:MSIE|rv)[:\s](\d+\.?\d*)/)?.[1] || '0'
    }
    
    return {
      name: browser,
      version: parseFloat(version),
      userAgent: ua,
      platform: navigator.platform,
      language: navigator.language,
      languages: navigator.languages,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
      isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua),
      isIOS: /iPad|iPhone|iPod/.test(navigator.platform) || 
              (navigator.maxTouchPoints && navigator.maxTouchPoints > 2 && /MacIntel/.test(navigator.platform)),
      isAndroid: /Android/i.test(ua),
      isWeChat: /MicroMessenger/i.test(ua),
      isAlipay: /AlipayClient/i.test(ua),
    }
  },

  /**
   * 检测是否支持特定特性
   */
  supports(feature) {
    const features = {
      // ES2020+ 特性
      optionalChaining: () => { try { return eval('({})?.a === undefined') } catch(e) { return false } },
      nullishCoalescing: () => { try { return eval('null ?? "fallback"') === "fallback" } catch(e) { return false } },
      
      // Web API
      fetch: () => typeof fetch !== 'undefined',
      intersectionObserver: () => 'IntersectionObserver' in window,
      resizeObserver: () => 'ResizeObserver' in window,
      mutationObserver: () => 'MutationObserver' in window,
      
      // CSS 特性
      cssGrid: () => CSS.supports && CSS.supports('display', 'grid'),
      flexboxGap: () => CSS.supports && CSS.supports('gap', '10px'),
      backdropFilter: () => CSS.supports && CSS.supports('backdrop-filter', 'blur(10px)'),
      stickyPosition: () => CSS.supports && CSS.supports('position', 'sticky'),
      
      // 多媒体
      webSpeech: () => !!(window.SpeechRecognition || window.webkitSpeechRecognition),
      webAudio: () => !!(window.AudioContext || window.webkitAudioContext),
      mediaDevices: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      getUserMedia: () => !!(navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mediaDevices?.getUserMedia),
      
      // 存储
      localStorage: this._checkStorage('localStorage'),
      sessionStorage: this._checkStorage('sessionStorage'),
      indexedDB: () => 'indexedDB' in window,
      
      // 网络
      serviceWorker: () => 'serviceWorker' in navigator,
      webSocket: () => 'WebSocket' in window,
      eventSource: () => 'EventSource' in window,
      
      // 其他
      requestAnimationFrame: () => typeof requestAnimationFrame !== 'undefined',
      cancelAnimationFrame: () => typeof cancelAnimationFrame !== 'undefined',
      customElements: () => 'customElements' in window,
      shadowDOM: () => 'ShadowRoot' in window,
      clipboard: () => 'clipboard' in navigator,
      notifications: () => 'Notification' in window,
      geolocation: () => 'geolocation' in navigator,
      vibration: () => 'vibrate' in navigator,
      fullscreen: () => document.fullscreenEnabled || document.webkitFullscreenEnabled,
      pointerEvents: () => 'PointerEvent' in window,
      touchEvents: () => 'ontouchstart' in window,
      gestureEvents: () => 'ongesturestart' in window,
    }
    
    const featureFn = features[feature]
    if (!featureFn) {
      console.warn(`[BrowserCompat] Unknown feature: ${feature}`)
      return false
    }
    
    try {
      return featureFn()
    } catch (error) {
      console.error(`[BrowserCompat] Error checking feature ${feature}:`, error)
      return false
    }
  },

  _checkStorage(type) {
    try {
      const storage = window[type]
      const testKey = '__storage_test__'
      storage.setItem(testKey, testKey)
      storage.removeItem(testKey)
      return true
    } catch (e) {
      return false
    }
  },

  /**
   * 获取所有支持的特性
   */
  getAllFeatures() {
    const featureNames = [
      'optionalChaining', 'nullishCoalescing',
      'fetch', 'intersectionObserver', 'resizeObserver', 'mutationObserver',
      'cssGrid', 'flexboxGap', 'backdropFilter', 'stickyPosition',
      'webSpeech', 'webAudio', 'mediaDevices', 'getUserMedia',
      'localStorage', 'sessionStorage', 'indexedDB',
      'serviceWorker', 'webSocket', 'eventSource',
      'requestAnimationFrame', 'cancelAnimationFrame',
      'customElements', 'shadowDOM', 'clipboard', 'notifications',
      'geolocation', 'vibration', 'fullscreen', 'pointerEvents', 'touchEvents', 'gestureEvents',
    ]
    
    const result = {}
    featureNames.forEach(name => {
      result[name] = this.supports(name)
    })
    
    return result
  },
}

// ═══ 响应式断点管理 ═══

export const Responsive = {
  breakpoints: {
    xs: 320,
    sm: 480,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
  },

  /**
   * 获取当前屏幕尺寸对应的断点名称
   */
  getCurrentBreakpoint() {
    const width = window.innerWidth
    
    if (width < this.breakpoints.sm) return 'xs'
    if (width < this.breakpoints.md) return 'sm'
    if (width < this.breakpoints.lg) return 'md'
    if (width < this.breakpoints.xl) return 'lg'
    if (width < this.breakpoints['2xl']) return 'xl'
    return '2xl'
  },

  /**
   * 检查当前屏幕是否匹配指定断点
   */
  matches(breakpoint) {
    const width = window.innerWidth
    const breakpointWidth = this.breakpoints[breakpoint]
    
    if (!breakpointWidth) {
      console.warn(`[Responsive] Invalid breakpoint: ${breakpoint}`)
      return false
    }
    
    return width >= breakpointWidth
  },

  /**
   * 是否为移动设备（< 768px）
   */
  isMobile() {
    return window.innerWidth < this.breakpoints.md
  },

  /**
   * 是否为平板设备（768px - 1023px）
   */
  isTablet() {
    const width = window.innerWidth
    return width >= this.breakpoints.md && width < this.breakpoints.lg
  },

  /**
   * 是否为桌面设备（≥ 1024px）
   */
  isDesktop() {
    return window.innerWidth >= this.breakpoints.lg
  },

  /**
   * 监听窗口大小变化
   */
  onResize(callback, debounceMs = 100) {
    let timeoutId = null
    
    const handler = () => {
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        callback({
          width: window.innerWidth,
          height: window.innerHeight,
          breakpoint: this.getCurrentBreakpoint(),
          isMobile: this.isMobile(),
          isTablet: this.isTablet(),
          isDesktop: this.isDesktop(),
        })
      }, debounceMs)
    }
    
    window.addEventListener('resize', handler)
    
    // 返回取消监听的函数
    return () => {
      window.removeEventListener('resize', handler)
      if (timeoutId) clearTimeout(timeoutId)
    }
  },

  /**
   * 使用媒体查询监听（更高效）
   */
  mediaQuery(query, callback) {
    if (!window.matchMedia) {
      console.warn('[Responsive] matchMedia not supported')
      return () => {}
    }
    
    const mql = window.matchMedia(query)
    
    const handler = (e) => callback(e.matches)
    
    try {
      mql.addEventListener('change', handler)
    } catch (e) {
      // Safari旧版不支持addEventListener
      mql.addListener(handler)
    }
    
    // 初始调用
    handler(mql)
    
    // 返回取消监听的函数
    return () => {
      try {
        mql.removeEventListener('change', handler)
      } catch (e) {
        mql.removeListener(handler)
      }
    }
  },
}

// ═══ 触摸设备和交互优化 ═══

export const TouchUtils = {
  /**
   * 是否为触摸设备
   */
  isTouchDevice() {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      navigator.msMaxTouchPoints > 0
    )
  },

  /**
   * 是否支持指针事件（推荐用于触摸处理）
   */
  hasPointerEvents() {
    return 'PointerEvent' in window
  },

  /**
   * 获取触摸事件类型映射
   */
  getEventType(action) {
    if (this.hasPointerEvents()) {
      switch (action) {
        case 'down': return 'pointerdown'
        case 'move': return 'pointermove'
        case 'up': return 'pointerup'
        case 'cancel': return 'pointercancel'
        case 'enter': return 'pointerenter'
        case 'leave': return 'pointerleave'
        default: return action
      }
    } else if (this.isTouchDevice()) {
      switch (action) {
        case 'down': return 'touchstart'
        case 'move': return 'touchmove'
        case 'up': return 'touchend'
        case 'cancel': return 'touchcancel'
        default: return action
      }
    }
    
    // 默认使用鼠标事件
    return `mouse${action.charAt(0).toUpperCase()}${action.slice(1)}`
  },

  /**
   * 统一的事件绑定（自动选择最佳事件类型）
   */
  bind(element, handlers, options = {}) {
    if (!element) return () => {}
    
    const eventMap = {
      start: [this.getEventType('down'), 'mousedown'],
      move: [this.getEventType('move'), 'mousemove'],
      end: [this.getEventType('up'), 'mouseup'],
      cancel: [this.getEventType('cancel'), 'mouseleave'],
    }
    
    const boundHandlers = []
    
    Object.entries(handlers).forEach(([action, handler]) => {
      const events = eventMap[action]
      if (events && typeof handler === 'function') {
        events.forEach(eventType => {
          element.addEventListener(eventType, handler, options)
          boundHandlers.push({ eventType, handler })
        })
      }
    })
    
    // 返回取消绑定的函数
    return () => {
      boundHandlers.forEach(({ eventType, handler }) => {
        element.removeEventListener(eventType, handler, options)
      })
    }
  },

  /**
   * 防止双击缩放（iOS）
   */
  preventZoomOnDoubleTap(element) {
    let lastTouchEnd = 0
    
    element.addEventListener('touchend', (e) => {
      const now = Date.now()
      if (now - lastTouchEnd <= 300) {
        e.preventDefault()
      }
      lastTouchEnd = now
    }, false)
  },

  /**
   * 触觉反馈（如果支持）
   */
  vibrate(pattern = 10) {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern)
      } catch (e) {
        console.warn('[TouchUtils] Vibration failed:', e)
      }
    }
  },
}

// ═══ Web API 封装（带Polyfill支持）═══

export class SafeAPI {
  /**
   * 安全的fetch请求（带超时、重试、错误处理）
   */
  static async fetch(url, options = {}, retries = 2, timeout = 15000) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)
    
    try {
      const response = await window.fetch(url, {
        ...options,
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      return response
    } catch (error) {
      clearTimeout(timeoutId)
      
      if (retries > 0 && error.name !== 'AbortError') {
        console.warn(`[SafeAPI] Retrying... (${retries} attempts left)`)
        await new Promise(resolve => setTimeout(resolve, 1000))
        return this.fetch(url, options, retries - 1, timeout)
      }
      
      throw error
    }
  }

  /**
   * 安全的JSON解析
   */
  static parseJSON(text, fallback = null) {
    try {
      return JSON.parse(text)
    } catch (e) {
      console.error('[SafeAPI] JSON parse error:', e)
      return fallback
    }
  }

  /**
   * 安全的localStorage操作
   */
  static storage = {
    get(key, fallback = null) {
      try {
        const item = localStorage.getItem(key)
        return item ? JSON.parse(item) : fallback
      } catch (e) {
        console.error('[SafeAPI] localStorage get error:', e)
        return fallback
      }
    },
    
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value))
        return true
      } catch (e) {
        console.error('[SafeAPI] localStorage set error:', e)
        return false
      }
    },
    
    remove(key) {
      try {
        localStorage.removeItem(key)
        return true
      } catch (e) {
        console.error('[SafeAPI] localStorage remove error:', e)
        return false
      }
    },
    
    clear() {
      try {
        localStorage.clear()
        return true
      } catch (e) {
        console.error('[SafeAPI] localStorage clear error:', e)
        return false
      }
    },
  }

  /**
   * Intersection Observer（带Polyfill）
   */
  static createIntersectionObserver(callback, options = {}) {
    if ('IntersectionObserver' in window) {
      return new IntersectionObserver(callback, options)
    }
    
    // Fallback：直接执行回调
    console.warn('[SafeAPI] IntersectionObserver not supported, using fallback')
    return {
      observe: () => {},
      unobserve: () => {},
      disconnect: () => {},
    }
  }

  /**
   * Resize Observer（带Polyfill）
   */
  static createResizeObserver(callback) {
    if ('ResizeObserver' in window) {
      return new ResizeObserver(callback)
    }
    
    // Fallback：使用window resize事件
    console.warn('[SafeAPI] ResizeObserver not supported, using fallback')
    let lastWidth = window.innerWidth
    let lastHeight = window.innerHeight
    
    const checkSize = () => {
      if (window.innerWidth !== lastWidth || window.innerHeight !== lastHeight) {
        lastWidth = window.innerWidth
        lastHeight = window.innerHeight
        callback([{ contentRect: { width: lastWidth, height: lastHeight } }])
      }
    }
    
    window.addEventListener('resize', checkSize)
    
    return {
      observe: () => { checkSize() },
      unobserve: () => {},
      disconnect: () => { window.removeEventListener('resize', checkSize) },
    }
  }
}

// ═══ 网络状态监控 ═══

export const NetworkMonitor = {
  listeners: [],
  
  /**
   * 开始监控网络状态
   */
  startMonitoring(callback) {
    const updateStatus = () => {
      const status = this.getStatus()
      callback(status)
    }
    
    // 初始状态
    updateStatus()
    
    // 监听在线/离线事件
    window.addEventListener('online', updateStatus)
    window.addEventListener('offline', updateStatus)
    
    // 如果支持Network Information API
    if (navigator.connection) {
      navigator.connection.addEventListener('change', updateStatus)
    }
    
    const cleanup = () => {
      window.removeEventListener('online', updateStatus)
      window.removeEventListener('offline', updateStatus)
      if (navigator.connection) {
        navigator.connection.removeEventListener('change', updateStatus)
      }
    }
    
    this.listeners.push(cleanup)
    return cleanup
  },

  /**
   * 获取当前网络状态
   */
  getStatus() {
    const connection = navigator.connection
    
    return {
      online: navigator.onLine,
      effectiveType: connection?.effectiveType || 'unknown',
      downlink: connection?.downlink || null,
      rtt: connection?.rtt || null,
      saveData: connection?.saveData || false,
      type: connection?.type || 'unknown',
    }
  },

  /**
   * 停止所有监控
   */
  stopAll() {
    this.listeners.forEach(cleanup => cleanup())
    this.listeners = []
  },
}

// ═══ 性能监控 ═══

export const PerformanceMonitor = {
  metrics: {},
  
  /**
   * 标记性能开始点
   */
  mark(name) {
    if (performance && performance.mark) {
      performance.mark(`${name}-start`)
    }
    this.metrics[name] = { start: Date.now() }
  },

  /**
   * 标记性能结束点并记录耗时
   */
  end(name) {
    if (performance && performance.measure) {
      try {
        performance.measure(name, `${name}-start`)
        
        const entries = performance.getEntriesByName(name)
        if (entries.length > 0) {
          const duration = entries[entries.length - 1].duration
          this.metrics[name] = { 
            ...this.metrics[name], 
            end: Date.now(), 
            duration,
          }
          
          console.log(`⏱️ [Performance] ${name}: ${duration.toFixed(2)}ms`)
          return duration
        }
      } catch (e) {
        console.warn('[Performance] Measure failed:', e)
      }
    }
    
    // Fallback
    if (this.metrics[name]) {
      const duration = Date.now() - this.metrics[name].start
      this.metrics[name] = { 
        ...this.metrics[name], 
        end: Date.now(), 
        duration,
      }
      
      console.log(`⏱️ [Performance] ${name}: ${duration.toFixed(2)}ms`)
      return duration
    }
    
    return null
  },

  /**
   * 获取所有性能指标
   */
  getMetrics() {
    return { ...this.metrics }
  },

  /**
   * 清除所有性能指标
   */
  clearMetrics() {
    this.metrics = {}
    if (performance && performance.clearMarks) {
      performance.clearMarks()
    }
    if (performance && performance.clearMeasures) {
      performance.clearMeasures()
    }
  },
}

// ═══ 错误处理和日志系统 ═══

export const Logger = {
  level: process.env.NODE_ENV === 'production' ? 'warn' : 'debug',
  
  levels: {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
  },
  
  log(level, message, data = null) {
    if (this.levels[level] >= this.levels[this.level]) {
      const timestamp = new Date().toISOString()
      const prefix = `[${timestamp}] [${level.toUpperCase()}]`
      
      switch (level) {
        case 'debug':
          console.debug(prefix, message, data || '')
          break
        case 'info':
          console.info(prefix, message, data || '')
          break
        case 'warn':
          console.warn(prefix, message, data || '')
          break
        case 'error':
          console.error(prefix, message, data || '')
          break
        default:
          console.log(prefix, message, data || '')
      }
    }
  },
  
  debug(message, data) { this.log('debug', message, data) },
  info(message, data) { this.log('info', message, data) },
  warn(message, data) { this.log('warn', message, data) },
  error(message, data) { this.log('error', message, data) },
}

// ═══ 全局错误处理初始化 ═══

export function initGlobalErrorHandling() {
  // JavaScript错误
  window.onerror = function(msg, url, lineNo, columnNo, error) {
    Logger.error('Global Error', { msg, url, lineNo, columnNo, error })
    
    // 开发环境下显示错误提示
    if (process.env.NODE_ENV !== 'production') {
      const errorMsg = `Error: ${msg}\nFile: ${url}:${lineNo}:${columnNo}`
      console.error(errorMsg)
    }
    
    return false
  }
  
  // Promise rejection未捕获
  window.addEventListener('unhandledrejection', function(event) {
    Logger.error('Unhandled Promise Rejection', event.reason)
    
    // 开发环境下显示警告
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Unhandled Promise Rejection:', event.reason)
    }
  })
  
  // 资源加载失败
  window.addEventListener('error', function(event) {
    if (event.target && (event.target.tagName === 'IMG' || event.target.tagName === 'SCRIPT')) {
      Logger.error('Resource Load Error', {
        tagName: event.target.tagName,
        src: event.target.src || event.target.href,
      })
    }
  }, true)
  
  Logger.info('Global error handling initialized')
}

// 导出默认对象
export default {
  BrowserCompat,
  Responsive,
  TouchUtils,
  SafeAPI,
  NetworkMonitor,
  PerformanceMonitor,
  Logger,
  initGlobalErrorHandling,
}