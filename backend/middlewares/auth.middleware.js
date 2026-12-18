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
