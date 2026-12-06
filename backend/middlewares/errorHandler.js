'use strict';

/**
 * 全局错误处理中间件
 * 必须有 4 个参数 (err, req, res, next) 才会被 Express 识别为错误处理中间件
 */
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  console.error('[ErrorHandler]', err);

  // 处理 JSON 解析错误
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      code: 400,
      message: 'JSON 格式错误，请检查请求体',
      data: null,
      timestamp: Date.now(),
    });
  }

  // 处理数据库错误
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      code: 409,
      message: '数据已存在，请勿重复提交',
      data: null,
      timestamp: Date.now(),
    });
  }

  if (err.code === 'ER_NO_SUCH_TABLE') {
    return res.status(500).json({
      code: 500,
      message: '数据库表不存在，请先执行 schema.sql 初始化数据库',
      data: null,
      timestamp: Date.now(),
    });
  }

  // 自定义 HTTP 错误（带 status 属性）
  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || '服务器内部错误';

  return res.status(statusCode).json({
    code: statusCode,
    message: process.env.NODE_ENV === 'production' && statusCode === 500
      ? '服务器内部错误，请稍后重试'
      : message,
    data: null,
    timestamp: Date.now(),
  });
};
