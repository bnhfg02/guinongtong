'use strict';

const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { success, error, page } = require('../utils/response');

/**
 * GET /api/procurement
 * 采购需求列表
 */
exports.getList = async (req, res, next) => {
  try {
    const {
      pageNum = 1,
      pageSize = 10,
      status,  // 改为可选参数，不传则获取所有状态
      category,
      keyword,
      buyer_id,  // 新增：支持按采购商ID筛选（用于查看自己的需求）
    } = req.query;

    const limit = Math.min(parseInt(pageSize) || 10, 100);
    const offset = (Math.max(parseInt(pageNum) || 1, 1) - 1) * limit;

    let whereClauses = [];
    let params = [];

    if (status && status !== '') {  // 空字符串时不筛选状态
      whereClauses.push('pr.status = ?');
      params.push(status);
    }
    if (category) {
      whereClauses.push('pr.category = ?');
      params.push(category);
    }
    if (keyword) {
      whereClauses.push('(pr.product_name LIKE ? OR pr.description LIKE ?)');
      const kw = `%${keyword}%`;
      params.push(kw, kw);
    }
    if (buyer_id) {  // 新增：按采购商筛选
      whereClauses.push('pr.buyer_id = ?');
      params.push(buyer_id);
    }

    const where = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRows = await query(
      `SELECT COUNT(*) AS total FROM procurement_requests pr ${where}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const rows = await query(
      `SELECT
         pr.id, pr.product_name, pr.category, pr.quantity, pr.unit,
         pr.target_price, pr.destination_country, pr.deadline,
         pr.description, pr.status, pr.created_at,
         u.id AS buyer_id, u.nickname AS buyer_name, u.country AS buyer_country, u.avatar AS buyer_avatar
       FROM procurement_requests pr
       LEFT JOIN users u ON pr.buyer_id = u.id
       ${where}
       ORDER BY pr.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return page(res, rows, total, parseInt(pageNum) || 1, limit);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/procurement
 * 发布采购需求
 */
exports.create = async (req, res, next) => {
  try {
    const {
      product_name,
      category,
      quantity,
      unit = 'kg',
      target_price,
      destination_country,
      deadline,
      description,
      requirements,
    } = req.body;

    if (req.user.role !== 'buyer') return error(res, '仅采购商可发布需求', 403);
    if (!product_name) return error(res, '请填写采购产品名称', 400);
    if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) return error(res, '请填写有效的采购数量', 400);
    if (!destination_country) return error(res, '请填写目的地国家', 400);

    const id = uuidv4();
    const buyerId = req.user.id;

    await query(
      `INSERT INTO procurement_requests
         (id, buyer_id, product_name, category, quantity, unit, target_price,
          destination_country, deadline, description, requirements, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
      [
        id, buyerId, product_name, category || '',
        parseFloat(quantity), unit, parseFloat(target_price) || null,
        destination_country, deadline || null,
        description || '', requirements || '',
      ]
    );

    const newReq = await query('SELECT * FROM procurement_requests WHERE id = ?', [id]);
    return success(res, newReq[0], '采购需求发布成功', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/procurement/:id
 * 采购需求详情
 */
exports.getDetail = async (req, res, next) => {
  try {
    const { id } = req.params;

    const rows = await query(
      `SELECT
         pr.*,
         u.nickname AS buyer_name, u.country AS buyer_country,
         u.phone AS buyer_phone, u.avatar AS buyer_avatar
       FROM procurement_requests pr
       LEFT JOIN users u ON pr.buyer_id = u.id
       WHERE pr.id = ?`,
      [id]
    );

    if (rows.length === 0) return error(res, '采购需求不存在', 404);

    // 获取已匹配的供应商
    const matches = await query(
      `SELECT
         m.id, m.offer_price, m.offer_quantity, m.message, m.status, m.created_at,
         u.id AS farmer_id, u.nickname AS farmer_name, u.avatar AS farmer_avatar
       FROM procurement_matches m
       LEFT JOIN users u ON m.farmer_id = u.id
       WHERE m.request_id = ?
       ORDER BY m.created_at DESC`,
      [id]
    ).catch(() => []);

    return success(res, { ...rows[0], matches }, '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/procurement/:id/match
 * 农民响应采购需求
 */
exports.matchSupply = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user.role !== 'farmer') return error(res, '仅农户可报价', 403);
    const { offer_price, offer_quantity, message } = req.body;
    if (![offer_price, offer_quantity].every(x => Number.isFinite(Number(x)) && Number(x) > 0)) {
      return error(res, '报价和数量必须大于零', 400);
    }
    const farmerId = req.user.id;

    // 检查采购需求是否存在
    const reqRows = await query(
      "SELECT id, status FROM procurement_requests WHERE id = ? AND status = 'open'",
      [id]
    );
    if (reqRows.length === 0) {
      return error(res, '采购需求不存在或已关闭', 404);
    }

    // 检查是否已响应过
    const existingMatch = await query(
      'SELECT id FROM procurement_matches WHERE request_id = ? AND farmer_id = ?',
      [id, farmerId]
    ).catch(() => []);

    if (existingMatch && existingMatch.length > 0) {
      return error(res, '您已响应过此采购需求', 409);
    }

    const matchId = uuidv4();

    // 尝试插入匹配记录（表可能不存在，则降级处理）
    try {
      await query(
        `INSERT INTO procurement_matches (id, request_id, farmer_id, offer_price, offer_quantity, message, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [matchId, id, farmerId, parseFloat(offer_price) || 0, parseFloat(offer_quantity) || 0, message || '']
      );
    } catch (dbErr) {
      if (dbErr.code === 'ER_NO_SUCH_TABLE') {
        return success(res, { id: matchId, request_id: id, farmer_id: farmerId }, '响应成功（演示模式）');
      }
      throw dbErr;
    }

    return success(res, { id: matchId, request_id: id, message: '响应成功，等待采购商确认' }, '匹配响应成功', 201);
  } catch (err) {
    next(err);
  }
};
