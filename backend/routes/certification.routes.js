'use strict';

const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const { query } = require('../config/database');
const { success, error } = require('../utils/response');

// GET /api/certification — 获取认证列表
router.get('/', async (req, res, next) => {
  try {
    const { productId, status } = req.query;
    let whereClauses = [];
    let params = [];
    if (productId) { whereClauses.push('product_id = ?'); params.push(productId); }
    if (status) { whereClauses.push('status = ?'); params.push(status); }
    const where = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const rows = await query(
      `SELECT c.*, p.name_zh AS product_name FROM certifications c
       LEFT JOIN products p ON c.product_id = p.id
       ${where} ORDER BY c.created_at DESC`,
      params
    );
    return success(res, rows, '获取成功');
  } catch (err) { next(err); }
});

// GET /api/certification/:id — 获取认证详情
router.get('/:id', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT c.*, p.name_zh AS product_name, u.nickname AS farmer_name
       FROM certifications c
       LEFT JOIN products p ON c.product_id = p.id
       LEFT JOIN users u ON c.farmer_id = u.id
       WHERE c.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return error(res, '认证记录不存在', 404);
    return success(res, rows[0], '获取成功');
  } catch (err) { next(err); }
});

// POST /api/certification — 提交认证申请（需登录）
router.post('/', auth, async (req, res, next) => {
  try {
    const { v4: uuidv4 } = require('uuid');
    const { product_id, cert_type, cert_no, issuer, issued_date, expiry_date, cert_image } = req.body;
    if (!product_id || !cert_type) return error(res, '请填写产品ID和认证类型', 400);
    const id = uuidv4();
    await query(
      `INSERT INTO certifications (id, product_id, farmer_id, cert_type, cert_no, issuer, issued_date, expiry_date, cert_image, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [id, product_id, req.user.id, cert_type, cert_no || '', issuer || '', issued_date || null, expiry_date || null, cert_image || '']
    );
    const newCert = await query('SELECT * FROM certifications WHERE id = ?', [id]);
    return success(res, newCert[0], '认证申请提交成功', 201);
  } catch (err) { next(err); }
});

module.exports = router;
