'use strict';

const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { success, error, page } = require('../utils/response');

/**
 * GET /api/products
 * 商品列表（分页 + 筛选）
 */
exports.getList = async (req, res, next) => {
  try {
    const {
      pageNum = 1,
      pageSize = 12,
      category,
      lang = 'zh',
      status = 'active',
      keyword,
      farmerId,
      minPrice,
      maxPrice,
      origin,
    } = req.query;

    const limit = Math.min(parseInt(pageSize) || 12, 100);
    const offset = (Math.max(parseInt(pageNum) || 1, 1) - 1) * limit;

    // 动态名称字段（多语言）
    const validLangs = ['zh', 'en', 'vi', 'th'];
    const langField = validLangs.includes(lang) ? lang : 'zh';
    const nameField = `name_${langField}`;
    const descField = `description_${langField}`;

    let whereClauses = [];
    let params = [];

    if (status) {
      whereClauses.push('p.status = ?');
      params.push(status);
    }
    if (category) {
      whereClauses.push('p.category = ?');
      params.push(category);
    }
    if (farmerId) {
      whereClauses.push('p.farmer_id = ?');
      params.push(farmerId);
    }
    if (keyword) {
      whereClauses.push(`(p.name_zh LIKE ? OR p.name_en LIKE ? OR p.${nameField} LIKE ?)`);
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }
    if (minPrice) {
      whereClauses.push('p.price >= ?');
      params.push(parseFloat(minPrice));
    }
    if (maxPrice) {
      whereClauses.push('p.price <= ?');
      params.push(parseFloat(maxPrice));
    }
    if (origin) {
      whereClauses.push('p.origin LIKE ?');
      params.push(`%${origin}%`);
    }

    const where = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // 查询总数
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM products p ${where}`,
      params
    );
    const total = countRows[0]?.total || 0;

    // 查询列表
    const listRows = await query(
      `SELECT
         p.id, p.${nameField} AS name, p.${descField} AS description,
         p.name_zh, p.name_en, p.name_vi, p.name_th,
         p.category, p.price, p.unit, p.stock, p.min_order_qty, p.grade, p.view_count, p.origin,
         p.cover_image, p.images, p.hs_code, p.status,
         (SELECT JSON_ARRAYAGG(c.cert_type) FROM certifications c WHERE c.product_id = p.id
            AND c.status = 'approved' AND (c.expiry_date IS NULL OR c.expiry_date >= CURDATE())) AS certifications,
         p.farmer_id, u.nickname AS farmer_name, u.country AS farmer_country,
         p.created_at, p.updated_at
       FROM products p
       LEFT JOIN users u ON p.farmer_id = u.id
       ${where}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    // 解析 images / certifications JSON
    const list = listRows.map(row => {
      const parsedImages = safeParseJSON(row.images, []);
      return {
        ...row,
        images: parsedImages,
        certifications: safeParseJSON(row.certifications, []),
        // ✅ 智能封面图回退：如果 cover_image 为空，从 images 数组取第一张
        cover_image: row.cover_image || (parsedImages.length > 0 ? (parsedImages[0].url || '') : ''),
      };
    });

    return page(res, list, total, parseInt(pageNum) || 1, limit);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/products/:id
 * 商品详情
 */
exports.getDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { lang = 'zh' } = req.query;

    const validLangs = ['zh', 'en', 'vi', 'th'];
    const langField = validLangs.includes(lang) ? lang : 'zh';

    const rows = await query(
      `SELECT
         p.*,
         (SELECT JSON_ARRAYAGG(c.cert_type) FROM certifications c WHERE c.product_id = p.id
            AND c.status = 'approved' AND (c.expiry_date IS NULL OR c.expiry_date >= CURDATE())) AS verified,
         p.name_${langField} AS name,
         p.description_${langField} AS description,
         u.nickname AS farmer_name, u.phone AS farmer_phone,
         u.country AS farmer_country, u.avatar AS farmer_avatar
       FROM products p
       LEFT JOIN users u ON p.farmer_id = u.id
       WHERE p.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return error(res, '商品不存在', 404);
    }

    const parsedImages = safeParseJSON(rows[0].images, []);
    const product = {
      ...rows[0],
      images: parsedImages,
      certifications: safeParseJSON(rows[0].verified, []),
      // ✅ 智能封面图回退：如果 cover_image 为空，从 images 数组取第一张
      cover_image: rows[0].cover_image || (parsedImages.length > 0 ? (parsedImages[0].url || '') : ''),
    };

    return success(res, product, '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/products
 * 发布商品
 */
exports.create = async (req, res, next) => {
  try {
    if (req.user.role !== 'farmer') return error(res, '仅农户可发布商品', 403);

    const {
      name_zh, name_en, name_vi, name_th,
      description_zh, description_en, description_vi, description_th,
      description,  // 新增：用户输入的产品描述
      category, price, unit = 'kg', stock,
      origin, cover_image, images = [],
      hs_code, minOrderQty = 500,
    } = req.body;

    console.log('[Products] 解构后的值:', { 
      name_zh, name_en, category, price, stock, minOrderQty, unit,
      hasDescription: !!description
    })

    // 验证必填字段
    if (!name_zh || !name_zh.trim()) {
      console.error('[Products] 验证失败: 商品名称为空')
      return error(res, '请填写中文商品名称', 400);
    }
    
    // 验证价格（必须大于0，保留2位小数）
    console.log('[Products] 验证价格 - 原始值:', price, '类型:', typeof price)
    const priceNum = parseFloat(price);
    console.log('[Products] 价格转换结果:', priceNum, '是否NaN:', isNaN(priceNum))
    
    if (!priceNum || isNaN(priceNum)) {
      console.error('[Products] 验证失败: 价格无效 - 原始值:', price)
      return error(res, `请填写有效的产品价格（当前值: ${price}，类型: ${typeof price}）`, 400);
    }
    if (priceNum <= 0) {
      console.error('[Products] 验证失败: 价格必须大于0 - 当前值:', priceNum)
      return error(res, '产品价格必须大于0（当前值: ' + priceNum + '）', 400);
    }
    if (priceNum > 999999.99) {
      return error(res, '产品价格不能超过999,999.99元', 400);
    }
    
    // 验证分类
    if (!category || !category.trim()) {
      return error(res, '请选择商品分类', 400);
    }
    
    // 验证库存量（必须大于0）
    console.log('[Products] 验证库存 - 原始值:', stock, '类型:', typeof stock)
    const stockNum = parseInt(stock);
    console.log('[Products] 库存转换结果:', stockNum)
    
    if (!stockNum || isNaN(stockNum)) {
      console.error('[Products] 验证失败: 库存无效 - 原始值:', stock)
      return error(res, `请填写有效的可供货重量（当前值: ${stock}）`, 400);
    }
    if (stockNum <= 0) {
      return error(res, '可供货重量必须大于0', 400);
    }
    if (stockNum > 10000000) {
      return error(res, '可供货重量不能超过10,000,000kg', 400);
    }
    
    // 验证最小起订量（必须大于0的整数）
    console.log('[Products] 验证最小起订量 - 原始值:', minOrderQty)
    const minOrderQtyNum = Number(minOrderQty);
    console.log('[Products] 最小起订量转换结果:', minOrderQtyNum)
    
    if (!minOrderQtyNum || isNaN(minOrderQtyNum)) {
      return error(res, '请填写有效的最小起订量', 400);
    }
    if (minOrderQtyNum <= 0) {
      return error(res, '最小起订量必须大于0', 400);
    }
    if (!Number.isInteger(minOrderQtyNum)) {
      return error(res, '最小起订量必须为整数', 400);
    }
    if (minOrderQtyNum > stockNum) {
      return error(res, '最小起订量不能超过可供货重量', 400);
    }
    
    // 验证图片数组
    let imagesArray = [];
    try {
      imagesArray = Array.isArray(images) ? images : JSON.parse(images || '[]');
      console.log('[Products] 图片数组处理完成，数量:', imagesArray.length)
    } catch (e) {
      console.error('[Products] 图片解析失败:', e.message)
      return error(res, '图片数据格式错误', 400);
    }
    
    // 验证单位
    const validUnits = ['kg', '斤', '吨', '箱'];
    if (!validUnits.includes(unit)) {
      return error(res, '不支持的计量单位', 400);
    }

    // 验证产品描述（必填，至少10个字符）
    console.log('[Products] 验证产品描述 - 原始值:', description)
    if (!description || !description.trim()) {
      return error(res, '请填写产品描述', 400);
    }
    if (description.trim().length < 10) {
      return error(res, `产品描述太短了，至少需要10个字（当前：${description.trim().length}字）`, 400);
    }
    if (description.length > 2000) {
      return error(res, `产品描述太长了，不能超过2000个字（当前：${description.length}字）`, 400);
    }
    
    // 清理和准备描述文本
    const cleanedDescription = description.trim()
    console.log('[Products] 产品描述验证通过，长度:', cleanedDescription.length)

    const productId = uuidv4();
    const farmerId = req.user.id;
    
    // ✅ 修复：转换为MySQL DATETIME格式 (YYYY-MM-DD HH:MM:SS)
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    console.log('[Products] MySQL datetime格式:', now);

    console.log('[Products] 准备插入数据库 - ProductID:', productId)

    await query(
      `INSERT INTO products
         (id, farmer_id, name_zh, name_en, name_vi, name_th,
          description_zh, description_en, description_vi, description_th,
          description,
          category, grade, price, unit, stock, min_order_qty, origin,
          cover_image, images, hs_code, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId, farmerId,
        name_zh.trim(), (name_en || name_zh).trim(), (name_vi || '').trim(), (name_th || '').trim(),
        (description_zh || cleanedDescription).trim(),
        (description_en || cleanedDescription).trim(),
        (description_vi || '').trim(),
        (description_th || '').trim(),
        cleanedDescription,
        category.trim(), req.body.grade || '', Math.round(priceNum * 100) / 100, unit, stockNum, minOrderQtyNum, (origin || '').trim(),
        cover_image || '', JSON.stringify(imagesArray), hs_code || '',
        'active',  // status值
        now, now,
      ]
    );

    const newProduct = await query('SELECT * FROM products WHERE id = ?', [productId]);
    if (!newProduct || newProduct.length === 0) {
      throw new Error('商品创建失败：数据库记录未找到');
    }

    console.log(`[Products] ✅ 商品创建成功: ID=${productId}, FarmerID=${farmerId}, Name=${name_zh}, Price=${priceNum}, Stock=${stockNum}`);
    return success(res, newProduct[0], '商品发布成功', 201);
  } catch (err) {
    console.error('[Products] ❌ 创建商品失败详情:', {
      message: err.message,
      code: err.code,
      sqlMessage: err.sqlMessage,
      stack: err.stack?.substring(0, 500)
    });
    
    if (err.code === 'ER_DUP_ENTRY') {
      return error(res, '商品信息重复，请检查后重试', 409);
    }
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return error(res, '数据库表不存在，请联系管理员', 500);
    }
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return error(res, '数据库字段错误: ' + err.message, 500);
    }
    
    next(err);
  }
};

/**
 * PUT /api/products/:id
 * 更新商品
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // 检查权限
    const rows = await query('SELECT id, farmer_id FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return error(res, '商品不存在', 404);
    if (userRole !== 'admin' && rows[0].farmer_id !== userId) {
      return error(res, '无权修改此商品', 403);
    }

    for (const field of ['price', 'stock', 'min_order_qty']) {
      const value = req.body[field];
      if (value !== undefined && (!Number.isFinite(Number(value)) || Number(value) <= 0 ||
          (field === 'min_order_qty' && !Number.isInteger(Number(value))))) {
        return error(res, '请检查价格、库存和起订量', 400);
      }
    }
    const allowedFields = [
      'name_zh', 'name_en', 'name_vi', 'name_th',
      'description_zh', 'description_en', 'description_vi', 'description_th',
      'description', 'grade', 'min_order_qty', 'category', 'price', 'unit', 'stock', 'origin',
      'cover_image', 'images', 'hs_code', 'status',
    ];

    const updates = [];
    const params = [];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        const val = field === 'images' ? JSON.stringify(req.body[field]) : req.body[field];
        params.push(val);
      }
    }

    if (updates.length === 0) return error(res, '没有可更新的字段', 400);

    params.push(id);
    await query(`UPDATE products SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`, params);

    const updated = await query('SELECT * FROM products WHERE id = ?', [id]);
    return success(res, updated[0], '更新成功');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/products/:id
 * 删除商品（逻辑删除）
 */
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const rows = await query('SELECT id, farmer_id FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return error(res, '商品不存在', 404);
    if (userRole !== 'admin' && rows[0].farmer_id !== userId) {
      return error(res, '无权删除此商品', 403);
    }

    await query("UPDATE products SET status = 'deleted', updated_at = NOW() WHERE id = ?", [id]);
    return success(res, null, '商品已删除');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/products/:id/trace
 * 获取商品溯源记录
 */
exports.getTrace = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await query(
      'SELECT id, name_zh, name_en, origin, hs_code FROM products WHERE id = ?',
      [id]
    );
    if (product.length === 0) return error(res, '商品不存在', 404);

    const traceRecords = await query(
      `SELECT stage, operator, location, description, timestamp, extra_data
       FROM trace_records
       WHERE product_id = ?
       ORDER BY timestamp ASC`,
      [id]
    );

    return success(res, {
      product: product[0],
      traces: traceRecords.map(r => ({
        ...r,
        extra_data: safeParseJSON(r.extra_data, {}),
      })),
    }, '获取溯源信息成功');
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
