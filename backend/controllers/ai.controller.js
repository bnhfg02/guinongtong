'use strict';

const aiService = require('../services/aiService');
const { success, error } = require('../utils/response');
const { query } = require('../config/database');

/**
 * POST /api/ai/material-gen
 * 生成农产品宣传物料
 */
exports.materialGen = async (req, res, next) => {
  try {
    // Accept either productName (legacy) or productId (new frontend sends productId)
    let { productName, productId, targetLang = 'vi', style = 'promotional' } = req.body;

    // If productId provided, look up the product name from DB
    if (!productName && productId) {
      const rows = await query('SELECT name_zh FROM products WHERE id = ?', [productId]);
      if (rows.length > 0) {
        productName = rows[0].name_zh;
      }
    }

    if (!productName) {
      return error(res, '请提供产品名称', 400);
    }

    if (!process.env.ARK_API_KEY || !process.env.ARK_MODEL_ID) return error(res, '未配置 AI 服务', 503);
    const result = await aiService.generateMaterial(productName, targetLang, style);
    return success(res, result, '物料生成成功');
  } catch (err) {
    if (err.status === 401) {
      return error(res, '豆包 API Key 无效，请配置正确的 ARK_API_KEY', 503);
    }
    next(err);
  }
};

/**
 * POST /api/ai/translate
 * 多语言翻译
 */
exports.translate = async (req, res, next) => {
  try {
    const { text, fromLang = 'zh', toLang = 'vi' } = req.body;

    if (!text || !text.trim()) {
      return error(res, '请提供需要翻译的文本', 400);
    }

    const validLangs = ['zh', 'en', 'vi', 'th'];
    if (!validLangs.includes(fromLang) || !validLangs.includes(toLang)) {
      return error(res, '不支持的语言，支持：zh/en/vi/th', 400);
    }

    if (fromLang === toLang) {
      return success(res, { translated: text }, '无需翻译');
    }

    if (!process.env.ARK_API_KEY || !process.env.ARK_MODEL_ID) return error(res, '未配置 AI 服务', 503);
    const translated = await aiService.translate(text, fromLang, toLang);
    return success(res, { original: text, translated, fromLang, toLang }, '翻译成功');
  } catch (err) {
    if (err.status === 401) {
      return error(res, '豆包 API Key 无效，请配置正确的 ARK_API_KEY', 503);
    }
    next(err);
  }
};

/**
 * POST /api/ai/price-suggest
 * AI 价格建议
 */
exports.priceSuggest = async (req, res, next) => {
  try {
    const { productName, targetMarket, costPrice } = req.body;

    if (!productName) {
      return error(res, '请提供产品名称', 400);
    }
    if (!targetMarket) {
      return error(res, '请提供目标市场', 400);
    }

    if (!process.env.ARK_API_KEY || !process.env.ARK_MODEL_ID) return error(res, '未配置 AI 服务', 503);
    const result = await aiService.priceSuggest(
      productName,
      targetMarket,
      parseFloat(costPrice) || 0
    );
    return success(res, result, '价格建议生成成功');
  } catch (err) {
    if (err.status === 401) {
      return error(res, '豆包 API Key 无效，请配置正确的 ARK_API_KEY', 503);
    }
    next(err);
  }
};

/**
 * GET /api/ai/history
 * 获取对话历史（需登录）
 */
exports.getHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, size = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(size);

    const rows = await query(
      `SELECT id, session_id, role, content, created_at
       FROM ai_chat_history
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(size), offset]
    );

    const [countRow] = await query(
      'SELECT COUNT(*) AS total FROM ai_chat_history WHERE user_id = ?',
      [userId]
    );

    return res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: rows,
        total: countRow.total,
        page: parseInt(page),
        size: parseInt(size),
      },
    });
  } catch (err) {
    next(err);
  }
};
