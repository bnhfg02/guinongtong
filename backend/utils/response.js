'use strict';

/**
 * 统一成功响应
 * @param {object} res - Express Response
 * @param {any} data - 响应数据
 * @param {string} message - 提示信息
 * @param {number} code - HTTP 状态码
 */
exports.success = (res, data = null, message = '成功', code = 200) => {
  return res.status(code).json({
    code,
    message,
    data,
    timestamp: Date.now(),
  });
};

/**
 * 统一错误响应
 * @param {object} res - Express Response
 * @param {string} message - 错误信息
 * @param {number} code - HTTP 状态码
 * @param {any} data - 附加数据（可选）
 */
exports.error = (res, message = '请求失败', code = 400, data = null) => {
  return res.status(code).json({
    code,
    message,
    data,
    timestamp: Date.now(),
  });
};

/**
 * 分页响应
 * @param {object} res - Express Response
 * @param {Array} list - 数据列表
 * @param {number} total - 总条数
 * @param {number} page - 当前页码
 * @param {number} size - 每页条数
 * @param {string} message - 提示信息
 */
exports.page = (res, list, total, page, size, message = '获取成功') => {
  return res.status(200).json({
    code: 200,
    message,
    data: {
      list,
      total,
      page: Number(page),
      size: Number(size),
      pages: Math.ceil(total / size),
    },
    timestamp: Date.now(),
  });
};
