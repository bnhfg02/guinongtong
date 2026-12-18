'use strict';

const { query } = require('../config/database');
const { success, error, page } = require('../utils/response');

/**
 * GET /api/market/products
 * 农产品市场 - 公开商品列表（支持权限控制）
 * 
 * 权限规则：
 * - 采购商(buyer)：可查看所有 active 状态的商品
 * - 农户(farmer)：可查看所有 active 商品 + 自己的所有商品
 * - 管理员(admin)：可查看所有商品
 */
exports.getMarketProducts = async (req, res, next) => {
  try {
    const {
      pageNum = 1,
      pageSize = 20,
      category,
      lang = 'zh',
      keyword,
      minPrice,
      maxPrice,
      origin,
      sortBy = 'newest', // newest, price-asc, price-desc, popular
      farmerId, // 可选：筛选特定农户的商品
    } = req.query;

    const user = req.user; // 当前登录用户
    const limit = Math.min(parseInt(pageSize) || 20, 100);
    const offset = (Math.max(parseInt(pageNum) || 1, 1) - 1) * limit;

    console.log('[Market-API] 请求参数:', {
      user: user ? { id: user.id, role: user.role } : null,
      category, keyword, sortBy, farmerId
    });

    // 动态名称字段（多语言）
    const validLangs = ['zh', 'en', 'vi', 'th'];
    const langField = validLangs.includes(lang) ? lang : 'zh';
    const nameField = `name_${langField}`;
    const descField = `description_${langField}`;

    let whereClauses = [];
    let params = [];

    // 基础条件：只显示非 deleted 的商品
    whereClauses.push('(p.status != ?)');
    params.push('deleted');

    // 权限控制逻辑
    if (user) {
      switch (user.role) {
        case 'buyer':
          // 采购商：只能看 active 商品
          whereClauses.push('(p.status = ?)');
          params.push('active');
          break;
        case 'farmer':
          // 农户：可以看所有 active 商品 + 自己的所有商品
          whereClauses.push('((p.status = ?) OR (p.farmer_id = ?))');
          params.push('active', user.id);
          break;
        case 'admin':
          // 管理员：可以看到所有商品（除了deleted）
          break;
        default:
          // 未登录或未知角色：只显示 active
          whereClauses.push('(p.status = ?)');
          params.push('active');
      }
    } else {
      // 未登录：只显示 active
      whereClauses.push('(p.status = ?)');
      params.push('active');
    }

    // 其他筛选条件
    if (category && category !== 'all') {
      whereClauses.push('(p.category = ?)');
      params.push(category);
    }
    
    if (keyword && keyword.trim()) {
      whereClauses.push(`(
        p.name_zh LIKE ? OR 
        p.name_en LIKE ? OR 
        p.name_vi LIKE ? OR 
        p.name_th LIKE ? OR
        COALESCE(p.description, p.description_zh) LIKE ?
      )`);
      const kw = `%${keyword.trim()}%`;
      params.push(kw, kw, kw, kw, kw);
    }
    
    if (minPrice) {
      whereClauses.push('(p.price >= ?)');
      params.push(parseFloat(minPrice));
    }
    
    if (maxPrice) {
      whereClauses.push('(p.price <= ?)');
      params.push(parseFloat(maxPrice));
    }
    
    if (origin) {
      whereClauses.push('(p.origin LIKE ?)');
      params.push(`%${origin}%`);
    }
    
    if (farmerId) {
      whereClauses.push('(p.farmer_id = ?)');
      params.push(farmerId);
    }

    const where = `WHERE ${whereClauses.join(' AND ')}`;

    // 排序逻辑
    let orderBy = 'p.created_at DESC'; // 默认最新
    switch (sortBy) {
      case 'price-asc':
        orderBy = 'p.price ASC';
        break;
      case 'price-desc':
        orderBy = 'p.price DESC';
        break;
      case 'popular':
        // 假设有 view_count 字段，否则按创建时间
        orderBy = 'p.created_at DESC';
        break;
      case 'newest':
      default:
        orderBy = 'p.created_at DESC';
    }

    // 查询总数
    const countRows = await query(
      `SELECT COUNT(DISTINCT p.id) AS total FROM products p ${where}`,
      params
    );
    const total = countRows[0]?.total || 0;

    console.log('[Market-API] 符合条件的商品总数:', total);

    // 查询列表（包含农户信息）
    const listRows = await query(
      `SELECT DISTINCT
         p.id,
         p.${nameField} AS name,
         COALESCE(NULLIF(p.${descField}, ''), p.description_zh) AS description,
         p.name_zh, p.name_en, p.name_vi, p.name_th,
         p.category, p.grade,
         p.price, p.unit, p.stock, p.min_order_qty,
         p.origin, p.cover_image, p.images,
         p.hs_code, p.status,
         (SELECT JSON_ARRAYAGG(c.cert_type) FROM certifications c WHERE c.product_id = p.id
            AND c.status = 'approved' AND (c.expiry_date IS NULL OR c.expiry_date >= CURDATE())) AS certifications,
         p.farmer_id,
         u.nickname AS farmer_name,
         u.avatar AS farmer_avatar,
         u.phone AS farmer_phone,
         u.country AS farmer_country,
         u.city AS farmer_city,
         p.view_count,
         p.created_at, p.updated_at
       FROM products p
       LEFT JOIN users u ON p.farmer_id = u.id
       ${where}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    console.log('[Market-API] 本次查询返回:', listRows.length, '条');

    // 解析 JSON 字段 + 数据增强
    const list = listRows.map(row => {
      // ✅ 先解析 images JSON 数组
      const parsedImages = safeParseJSON(row.images, []);
      
      const product = {
        ...row,
        images: parsedImages,
        certifications: safeParseJSON(row.certifications, []),
        
        // ✅ 智能封面图回退：如果 cover_image 为空，从 images 数组取第一张
        cover_image: row.cover_image || (parsedImages.length > 0 ? (parsedImages[0].url || '') : ''),
        
        // 计算字段
        isOwner: user && user.role === 'farmer' && row.farmer_id === user.id,
        isActive: row.status === 'active',
        inStock: (row.stock || 0) > 0,
        
        // 格式化显示
        formattedPrice: `¥${parseFloat(row.price || 0).toFixed(2)}`,
        stockStatus: (row.stock || 0) > 1000 ? '充足' : 
                     (row.stock || 0) > 100 ? '较多' : 
                     (row.stock || 0) > 0 ? '少量' : '缺货',
        
        // 多语言名称回退
        displayName: row[nameField] || row.name_zh || row.name_en || '未命名商品',
        displayDescription: row.description || '',
      };

      return product;
    });

    // 返回成功响应
    return page(res, list, total, parseInt(pageNum) || 1, limit);

  } catch (err) {
    console.error('[Market-API] 获取市场商品失败:', {
      message: err.message,
      code: err.code,
      sqlMessage: err.sqlMessage
    });
    next(err);
  }
};

/**
 * GET /api/market/stats
 * 获取市场统计数据
 */
exports.getMarketStats = async (req, res, next) => {
  try {
    const user = req.user;

    // 总商品数（active）
    const [totalActive] = await query(
      `SELECT COUNT(*) as count FROM products WHERE status = 'active'`
    );
    
    // 今日新增
    const [todayNew] = await query(
      `SELECT COUNT(*) as count FROM products 
       WHERE status = 'active' 
       AND DATE(created_at) = CURDATE()`
    );
    
    // 各分类统计
    const categoryStats = await query(`
      SELECT category, COUNT(*) as count, AVG(price) as avg_price, SUM(stock) as total_stock
      FROM products 
      WHERE status = 'active'
      GROUP BY category
      ORDER BY count DESC
    `);

    // 如果是农户，额外返回自己的统计
    let myStats = null;
    if (user && user.role === 'farmer') {
      const [myProducts] = await query(
        `SELECT COUNT(*) as count FROM products WHERE farmer_id = ?`,
        [user.id]
      );
      const [myActive] = await query(
        `SELECT COUNT(*) as count FROM products WHERE farmer_id = ? AND status = 'active'`,
        [user.id]
      );
      
      myStats = {
        total: myProducts.count || 0,
        active: myActive.count || 0,
      };
    }

    return success(res, {
      overview: {
        totalActive: totalActive.count || 0,
        todayNew: todayNew.count || 0,
      },
      categories: categoryStats,
      myStats,
      lastUpdated: new Date().toISOString(),
    }, '获取市场统计成功');

  } catch (err) {
    console.error('[Market-API] 获取统计数据失败:', err.message);
    next(err);
  }
};

/**
 * GET /api/market/categories
 * 获取商品分类列表（带数量）
 */
exports.getMarketCategories = async (req, res, next) => {
  try {
    const categories = await query(`
      SELECT 
        category,
        COUNT(*) as product_count,
        MIN(price) as min_price,
        MAX(price) as max_price,
        AVG(price) as avg_price
      FROM products 
      WHERE status = 'active' AND category IS NOT NULL AND category != ''
      GROUP BY category
      ORDER BY product_count DESC
    `);

    // 预定义分类信息
    const categoryInfo = {
      '沃柑': { icon: '🍊', color: '#f97316' },
      '八角': { icon: '⭐', color: '#8b5cf6' },
      '罗汉果': { icon: '🟤', color: '#78716c' },
      '芒果': { icon: '🥭', color: '#eab308' },
      '六堡茶': { icon: '🍵', color: '#059669' },
      '沙田柚': { icon: '🍈', color: '#84cc16' },
    };

    const result = categories.map(cat => ({
      key: cat.category,
      name: cat.category,
      ...categoryInfo[cat.category] || { icon: '🌾', color: '#6b7280' },
      count: cat.product_count,
      priceRange: {
        min: parseFloat(cat.min_price || 0).toFixed(2),
        max: parseFloat(cat.max_price || 0).toFixed(2),
        avg: parseFloat(cat.avg_price || 0).toFixed(2),
      }
    }));

    // 添加"全部"选项
    result.unshift({
      key: 'all',
      name: '全部',
      icon: '🍎',
      color: '#16a34a',
      count: categories.reduce((sum, cat) => sum + cat.product_count, 0),
      priceRange: null,
    });

    return success(res, result, '获取分类列表成功');

  } catch (err) {
    console.error('[Market-API] 获取分类失败:', err.message);
    next(err);
  }
};

/**
 * POST /api/market/refresh
 * 手动触发数据同步（用于测试或管理后台）
 */
exports.refreshMarketData = async (req, res, next) => {
  try {
    // 这里可以实现缓存清理、索引重建等操作
    console.log('[Market-API] 手动刷新市场数据，操作者:', req.user?.id);

    // 更新商品的 updated_at 时间戳（标记为已同步）
    await query(
      `UPDATE products SET updated_at = NOW() WHERE status = 'active'`
    );

    return success(res, {
      refreshedAt: new Date().toISOString(),
      message: '市场数据已刷新',
    }, '刷新成功');

  } catch (err) {
    next(err);
  }
};

// 工具函数：安全解析JSON
function safeParseJSON(str, fallback) {
  if (!str) return fallback;
  if (typeof str === 'object') return str;
  try { return JSON.parse(str); } catch { return fallback; }
}
