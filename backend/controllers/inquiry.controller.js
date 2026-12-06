'use strict';

const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { success, error, page } = require('../utils/response');

/**
 * GET /api/inquiries
 * 获取询价列表（根据角色：buyer 看自己发的，farmer 看收到的）
 */
exports.getList = async (req, res, next) => {
  try {
    const { pageNum = 1, pageSize = 20, status } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    const limit = Math.min(parseInt(pageSize) || 20, 100);
    const offset = (Math.max(parseInt(pageNum) || 1, 1) - 1) * limit;

    let whereClauses = [];
    let params = [];

    if (userRole === 'buyer') {
      whereClauses.push('i.buyer_id = ?');
      params.push(userId);
    } else if (userRole === 'farmer') {
      whereClauses.push('i.farmer_id = ?');
      params.push(userId);
    }
    // admin: all

    if (status) {
      whereClauses.push('i.status = ?');
      params.push(status);
    }

    const where = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRows = await query(
      `SELECT COUNT(*) AS total FROM inquiries i ${where}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const rows = await query(
      `SELECT
         i.id, i.quantity, i.unit, i.target_price, i.message,
         i.status, i.reply, i.replied_at, i.created_at, i.updated_at,
         p.id AS product_id, p.name_zh AS product_name, p.cover_image AS product_image,
         p.price AS product_price,
         buyer.id AS buyer_id, buyer.nickname AS buyer_name, buyer.country AS buyer_country,
         farmer.id AS farmer_id, farmer.nickname AS farmer_name
       FROM inquiries i
       LEFT JOIN products p ON i.product_id = p.id
       LEFT JOIN users buyer ON i.buyer_id = buyer.id
       LEFT JOIN users farmer ON i.farmer_id = farmer.id
       ${where}
       ORDER BY i.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return page(res, rows, total, parseInt(pageNum) || 1, limit);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/inquiries
 * 买家发起询价
 */
exports.create = async (req, res, next) => {
  try {
    const { product_id, quantity, unit = 'kg', target_price, message } = req.body;

    if (!product_id) return error(res, '请选择商品', 400);
    if (!message && !target_price) return error(res, '请填写询价内容或目标价格', 400);

    // 查询商品及对应农户
    const products = await query(
      "SELECT id, farmer_id, name_zh, price FROM products WHERE id = ? AND status = 'active'",
      [product_id]
    );
    if (products.length === 0) return error(res, '商品不存在或已下架', 404);

    const product = products[0];
    const buyerId = req.user.id;

    const id = uuidv4();
    await query(
      `INSERT INTO inquiries
         (id, buyer_id, farmer_id, product_id, quantity, unit, target_price, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        id, buyerId, product.farmer_id, product_id,
        quantity || null, unit, target_price || null, message || null,
      ]
    );

    const newInquiry = await query(
      `SELECT i.*,
         p.name_zh AS product_name, p.cover_image AS product_image, p.price AS product_price,
         buyer.nickname AS buyer_name, buyer.country AS buyer_country,
         farmer.nickname AS farmer_name
       FROM inquiries i
       LEFT JOIN products p ON i.product_id = p.id
       LEFT JOIN users buyer ON i.buyer_id = buyer.id
       LEFT JOIN users farmer ON i.farmer_id = farmer.id
       WHERE i.id = ?`,
      [id]
    );

    return success(res, newInquiry[0], '询价发送成功', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/inquiries/:id/reply
 * 农民回复询价
 */
exports.reply = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reply } = req.body;
    const userId = req.user.id;

    if (!reply || !reply.trim()) return error(res, '回复内容不能为空', 400);

    const rows = await query('SELECT * FROM inquiries WHERE id = ?', [id]);
    if (rows.length === 0) return error(res, '询价不存在', 404);

    const inquiry = rows[0];

    // 只有该询价对应的农户或管理员可以回复
    if (req.user.role !== 'admin' && inquiry.farmer_id !== userId) {
      return error(res, '无权操作此询价', 403);
    }

    if (inquiry.status !== 'pending') {
      return error(res, '该询价已回复或已关闭', 400);
    }

    await query(
      `UPDATE inquiries SET status = 'replied', reply = ?, replied_at = NOW(), updated_at = NOW() WHERE id = ?`,
      [reply.trim(), id]
    );

    const updated = await query(
      `SELECT i.*,
         p.name_zh AS product_name, p.cover_image AS product_image, p.price AS product_price,
         buyer.nickname AS buyer_name, buyer.country AS buyer_country,
         farmer.nickname AS farmer_name
       FROM inquiries i
       LEFT JOIN products p ON i.product_id = p.id
       LEFT JOIN users buyer ON i.buyer_id = buyer.id
       LEFT JOIN users farmer ON i.farmer_id = farmer.id
       WHERE i.id = ?`,
      [id]
    );

    return success(res, updated[0], '回复成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/inquiries/unread-count
 * 农民端未读询价数量（status = 'pending'）
 */
exports.getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    if (userRole !== 'farmer') {
      return success(res, { count: 0 });
    }

    const rows = await query(
      "SELECT COUNT(*) AS count FROM inquiries WHERE farmer_id = ? AND status = 'pending'",
      [userId]
    );

    return success(res, { count: rows[0]?.count || 0 });
  } catch (err) {
    next(err);
  }
};
