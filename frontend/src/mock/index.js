/**
 * MSW (Mock Service Worker) 统一入口
 * 用于开发环境拦截 API 请求，返回 Mock 数据
 *
 * 使用方式：
 *   在 main.jsx 中：
 *   if (import.meta.env.DEV) {
 *     const { worker } = await import('./mock')
 *     await worker.start({ onUnhandledRequest: 'bypass' })
 *   }
 */

import { setupWorker } from 'msw/browser'
import { productHandlers } from './handlers/products'
import { logisticsHandlers } from './handlers/logistics'
import { analyticsHandlers } from './handlers/analytics'
import { procurementHandlers } from './handlers/procurement'
import { orderHandlers } from './handlers/orders'
import { authHandlers } from './handlers/auth'

// 合并所有 handlers
export const handlers = [
  ...authHandlers,
  ...productHandlers,
  ...orderHandlers,
  ...logisticsHandlers,
  ...procurementHandlers,
  ...analyticsHandlers,
]

// 创建 MSW Worker 实例
export const worker = setupWorker(...handlers)

/**
 * 启动 Mock 服务
 * @param {object} options - MSW worker.start() 选项
 */
export async function startMockWorker(options = {}) {
  const defaultOptions = {
    // 对未拦截的请求直接放行（不报错）
    onUnhandledRequest: 'bypass',
    serviceWorker: {
      // 指定 SW 注册路径（需要将 msw/browser 的 mockServiceWorker.js 复制到 public 目录）
      url: '/mockServiceWorker.js',
    },
    quiet: false, // 设为 true 可关闭控制台的 MSW 请求日志
  }

  return worker.start({ ...defaultOptions, ...options })
}

export default worker
