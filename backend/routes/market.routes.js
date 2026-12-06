'use strict';

const express = require('express');
const router = express.Router();
const marketController = require('../controllers/market.controller');
const authenticate = require('../middlewares/auth.middleware');

// 所有市场接口都需要认证（但不同角色看到的数据不同）
router.use(authenticate);

// 市场商品列表（支持权限控制）
router.get('/products', marketController.getMarketProducts);

// 市场统计数据
router.get('/stats', marketController.getMarketStats);

// 商品分类列表
router.get('/categories', marketController.getMarketCategories);

// 手动刷新数据（管理员或农户可用）
router.post('/refresh', marketController.refreshMarketData);

module.exports = router;
