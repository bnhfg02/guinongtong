'use strict';

const { v4: uuidv4 } = require('uuid');
const { query, pool } = require('../config/database');
const { success, error, page } = require('../utils/response');

/**
 * 生成订单号：GNT + 年月日 + 6位随机数
 */
function generateOrderNo() {
  const d = new Date();
  const dateStr = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 999999)).padStart(6, '0');
  return `GNT${dateStr}${rand}`;
}

/**
 * GET /api/orders
 * 获取订单列表（仅自己的订单）
 */
exports.getList = async (req, res, next) => {
  try {
    const { pageNum = 1, pageSize = 10, status, role } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    const limit = Math.min(parseInt(pageSize) || 10, 100);
    const offset = (Math.max(parseInt(pageNum) || 1, 1) - 1) * limit;

    let whereClauses = [];
    let params = [];

    // 根据角色决定查询条件
    if (userRole === 'admin') {
      // 管理员可查所有
    } else if (userRole === 'farmer') {
      whereClauses.push('o.farmer_id = ?');
      params.push(userId);
    } else {
      // buyer 查自己的订单
      whereClauses.push('o.buyer_id = ?');
      params.push(userId);
    }

    if (status) {
      whereClauses.push('o.status = ?');
      params.push(status);
    }

    const where = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRows = await query(
      `SELECT COUNT(*) AS total FROM orders o ${where}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const rows = await query(
      `SELECT
         o.id, o.order_no, o.status, o.total_amount, o.currency,
         o.quantity, o.unit, o.destination_country, o.port_of_entry,
         o.created_at, o.updated_at,
         p.id AS product_id, p.name_zh AS product_name, p.cover_image AS product_image,
         farmer.nickname AS farmer_name, farmer.country AS farmer_country,
         buyer.nickname AS buyer_name, buyer.country AS buyer_country
       FROM orders o
       LEFT JOIN products p ON o.product_id = p.id
       LEFT JOIN users farmer ON o.farmer_id = farmer.id
       LEFT JOIN users buyer ON o.buyer_id = buyer.id
       ${where}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return page(res, rows, total, parseInt(pageNum) || 1, limit);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/orders
 * 创建订单
 */
exports.create = async (req, res, next) => {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const reject = async (msg, code) => {
      await conn.rollback();
      return error(res, msg, code);
    };
    const query = async (sql, params) => (await conn.query(sql, params))[0];
    const {
      product_id,
      quantity,
      unit = 'kg',
      destination_country,
      port_of_entry,
      shipping_address,
      remark,
    } = req.body;

    if (req.user.role !== 'buyer') return await reject('仅采购商可下单', 403);
    if (!product_id) return await reject('请选择商品', 400);
    if (!/^\d+(\.\d{1,2})?$/.test(String(quantity)) || Number(quantity) <= 0) return await reject('请填写有效的采购数量', 400);
    if (!destination_country) return await reject('请填写目的地国家', 400);

    // 查询商品信息
    const products = await query(
      "SELECT id, farmer_id, name_zh, price, stock, min_order_qty, unit, status FROM products WHERE id = ? AND status = 'active' FOR UPDATE",
      [product_id]
    );
    if (products.length === 0) return await reject('商品不存在或已下架', 404);

    const product = products[0];
    if (Number(quantity) < Number(product.min_order_qty)) return await reject('低于最小起订量', 400);
    if (unit !== product.unit) return await reject('计量单位与商品不符', 400);
    if (product.stock < parseFloat(quantity)) {
      return await reject(`库存不足，当前库存：${product.stock} ${unit}`, 400);
    }

    const orderId = uuidv4();
    const orderNo = generateOrderNo();
    const totalAmount = +(parseFloat(product.price) * parseFloat(quantity)).toFixed(2);
    const buyerId = req.user.id;

    await query(
      `INSERT INTO orders
         (id, order_no, buyer_id, farmer_id, product_id, quantity, unit,
          total_amount, currency, destination_country, port_of_entry,
          shipping_address, remark, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CNY', ?, ?, ?, ?, 'pending')`,
      [
        orderId, orderNo, buyerId, product.farmer_id,
        product_id, parseFloat(quantity), unit,
        totalAmount, destination_country, port_of_entry || '',
        shipping_address || '', remark || '',
      ]
    );

    // 扣减库存
    await query(
      'UPDATE products SET stock = stock - ? WHERE id = ?',
      [parseFloat(quantity), product_id]
    );

    const newOrder = await query(
      'SELECT * FROM orders WHERE id = ?',
      [orderId]
    );

    await conn.commit();
    return success(res, newOrder[0], '订单创建成功', 201);
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn?.release();
  }
};

/**
 * GET /api/orders/:id
 * 订单详情
 */
exports.getDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const rows = await query(
      `SELECT
         o.*,
         p.name_zh AS product_name, p.name_en AS product_name_en,
         p.cover_image AS product_image, p.hs_code,
         farmer.nickname AS farmer_name, farmer.phone AS farmer_phone,
         farmer.country AS farmer_country,
         buyer.nickname AS buyer_name, buyer.phone AS buyer_phone,
         buyer.country AS buyer_country
       FROM orders o
       LEFT JOIN products p ON o.product_id = p.id
       LEFT JOIN users farmer ON o.farmer_id = farmer.id
       LEFT JOIN users buyer ON o.buyer_id = buyer.id
       WHERE o.id = ?`,
      [id]
    );

    if (rows.length === 0) return error(res, '订单不存在', 404);

    const order = rows[0];

    // 权限检查：只有买家、卖家、管理员可以查看
    if (userRole !== 'admin' && order.buyer_id !== userId && order.farmer_id !== userId) {
      return error(res, '无权查看此订单', 403);
    }

    // 获取物流信息
    const logistics = await query(
      `SELECT l.*, GROUP_CONCAT(
         JSON_OBJECT('location', ln.location, 'status', ln.status, 'timestamp', ln.timestamp, 'description', ln.description)
         ORDER BY ln.timestamp ASC
       ) AS nodes_json
       FROM logistics l
       LEFT JOIN logistics_nodes ln ON l.id = ln.logistics_id
       WHERE l.order_id = ?
       GROUP BY l.id`,
      [id]
    ).catch(() => []);

    return success(res, {
      ...order,
      logistics: logistics[0] || null,
    }, '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/orders/:id/status
 * 更新订单状态
 */
exports.updateStatus = async (req, res, next) => {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const reject = async (msg, code) => {
      await conn.rollback();
      return error(res, msg, code);
    };
    const query = async (sql, params) => (await conn.query(sql, params))[0];
    const { id } = req.params;
    const { status, remark } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return await reject(`状态不合法，可选：${validStatuses.join('/')}`, 400);
    }

    const rows = await query('SELECT id, buyer_id, farmer_id, product_id, quantity, status FROM orders WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) return await reject('订单不存在', 404);

    const order = rows[0];

    // 权限检查
    if (userRole !== 'admin' && order.buyer_id !== userId && order.farmer_id !== userId) {
      return await reject('无权操作此订单', 403);
    }

    // 状态流转规则
    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['processing', 'cancelled'],
      processing: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: ['completed'],
      completed: [],
      cancelled: [],
    };

    if (!allowedTransitions[order.status]?.includes(status)) {
      return await reject(`当前状态 [${order.status}] 不能转换为 [${status}]`, 400);
    }

    if (status === 'cancelled') {
      await query('UPDATE products SET stock = stock + ? WHERE id = ?', [order.quantity, order.product_id]);
    } else {
      const actor = ['delivered', 'completed'].includes(status) ? 'buyer' : 'farmer';
      if (userRole !== actor && userRole !== 'admin') return await reject('当前角色不能执行此操作', 403);
    }

    const updates = ['status = ?', 'updated_at = NOW()'];
    const params = [status];

    if (remark) {
      updates.push('remark = CONCAT(IFNULL(remark, ""), ?, ?)');
      params.push(`\n[${new Date().toLocaleString('zh-CN')}] `, remark);
    }

    params.push(id);
    await query(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await query('SELECT * FROM orders WHERE id = ?', [id]);
    await conn.commit();
    return success(res, updated[0], `订单状态已更新为：${status}`);
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn?.release();
  }
};
