'use strict';

const { query } = require('../config/database');
const { success, error } = require('../utils/response');

/**
 * GET /api/logistics/:orderId
 * 根据订单ID获取物流信息及节点
 */
exports.getByOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    // 查询物流主记录
    const logistics = await query(
      `SELECT l.*, o.order_no, o.status AS order_status
       FROM logistics l
       LEFT JOIN orders o ON l.order_id = o.id
       WHERE l.order_id = ?`,
      [orderId]
    );

    if (logistics.length === 0) {
      // 如果没有物流记录，返回订单信息
      const orders = await query(
        'SELECT id, order_no, status FROM orders WHERE id = ?',
        [orderId]
      );
      if (orders.length === 0) {
        return error(res, '订单不存在', 404);
      }
      return success(res, {
        order: orders[0],
        logistics: null,
        nodes: [],
        message: '暂无物流信息',
      }, '获取成功');
    }

    const logInfo = logistics[0];

    // 查询物流节点
    const nodes = await query(
      `SELECT id, location, status, description, operator, timestamp
       FROM logistics_nodes
       WHERE logistics_id = ?
       ORDER BY timestamp ASC`,
      [logInfo.id]
    );

    return success(res, {
      logistics: {
        id: logInfo.id,
        orderId: logInfo.order_id,
        orderNo: logInfo.order_no,
        trackingNo: logInfo.tracking_no,
        carrier: logInfo.carrier,
        status: logInfo.status,
        departurePort: logInfo.departure_port,
        destinationPort: logInfo.destination_port,
        estimatedArrival: logInfo.estimated_arrival,
        actualArrival: logInfo.actual_arrival,
      },
      nodes,
      currentStatus: nodes.length > 0 ? nodes[nodes.length - 1] : null,
    }, '获取物流信息成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/logistics/trace/:productId
 * 根据产品ID获取溯源信息
 */
exports.getTraceByProduct = async (req, res, next) => {
  try {
    const { productId } = req.params;

    const product = await query(
      `SELECT id, name_zh, name_en, name_vi, name_th, origin, hs_code,
              cover_image, farmer_id
       FROM products WHERE id = ?`,
      [productId]
    );

    if (product.length === 0) {
      return error(res, '产品不存在', 404);
    }

    const traceRecords = await query(
      `SELECT stage, operator, location, description, timestamp, extra_data
       FROM trace_records
       WHERE product_id = ?
       ORDER BY timestamp ASC`,
      [productId]
    );

    const farmer = await query(
      'SELECT nickname, phone, country FROM users WHERE id = ?',
      [product[0].farmer_id]
    );

    return success(res, {
      product: product[0],
      farmer: farmer[0] || null,
      traces: traceRecords.map(r => ({
        ...r,
        extra_data: safeParseJSON(r.extra_data, {}),
      })),
      totalStages: 7,
      completedStages: traceRecords.length,
    }, '获取溯源信息成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/logistics/trace/:productId/qr
 * 获取溯源二维码信息（返回溯源URL，前端生成二维码）
 */
exports.getTraceQR = async (req, res, next) => {
  try {
    const { productId } = req.params;

    const product = await query(
      'SELECT id, name_zh FROM products WHERE id = ?',
      [productId]
    );

    if (product.length === 0) {
      return error(res, '产品不存在', 404);
    }

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const traceUrl = `${baseUrl}/trace/${productId}`;

    return success(res, {
      productId,
      productName: product[0].name_zh,
      traceUrl,
      generatedAt: new Date().toISOString(),
    }, '获取二维码信息成功');
  } catch (err) {
    next(err);
  }
};

// ─── 工具函数 ──────────────────────────────────────────────────────────────────
function safeParseJSON(str, fallback) {
  if (!str) return fallback;
  if (typeof str === 'object') return str;
  try { return JSON.parse(str); } catch { return fallback; }
}
