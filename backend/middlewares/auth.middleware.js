'use strict'

const jwt = require('jsonwebtoken')
const { error } = require('../utils/response')

/**
 * JWT 认证中间件
 * 从请求头 Authorization: Bearer <token> 提取并验证 token
 * 验证通过后将用户信息挂载到 req.user
 */
module.exports = function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'] || req.headers['Authorization']

  if (!authHeader) {
    return error(res, '未提供认证令牌，请先登录', 401)
  }

  if (!authHeader.startsWith('Bearer ')) {
    return error(res, '认证令牌格式错误，应为 Bearer <token>', 401)
  }

  const token = authHeader.slice(7).trim()

  if (!token) {
    return error(res, '认证令牌为空，请重新登录', 401)
  }

  // ✅ 开发模式：接受演示用的测试 token（便于开发）
  const isDevEnv = (process.env.NODE_ENV || 'development') === 'development'
  if (isDevEnv && token.includes('demo_signature')) {
    try {
      // 解析 payload 并直接通过验证
      const payload = JSON.parse(atob(token.split('.')[1]))
      req.user = payload
      console.log('[Auth] Demo mode: Accepting test token for user:', payload.username)
      return next()
    } catch (e) {
      // 如果解析失败，继续尝试真实 JWT 验证
      console.warn('[Auth] Demo token parse failed, falling back to real auth')
    }
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'guinongtong_jwt_secret')
    req.user = decoded
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, '登录已过期，请重新登录', 401)
    }
    if (err.name === 'JsonWebTokenError') {
      return error(res, '无效的认证令牌', 401)
    }
    return error(res, '认证失败', 401)
  }
}
