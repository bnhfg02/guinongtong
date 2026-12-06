'use strict';

const express = require('express');
const router = express.Router();
const productsController = require('../controllers/products.controller');
const auth = require('../middlewares/auth.middleware');

// GET /api/products — 获取商品列表（支持筛选分页）
router.get('/', productsController.getList);

// GET /api/products/:id/trace — 获取商品溯源信息（must be before /:id to avoid conflict）
router.get('/:id/trace', productsController.getTrace);

// GET /api/products/:id — 获取商品详情
router.get('/:id', productsController.getDetail);

// POST /api/products — 发布商品（需登录，仅 farmer）
router.post('/', auth, productsController.create);

// PUT /api/products/:id — 更新商品（需登录）
router.put('/:id', auth, productsController.update);

// DELETE /api/products/:id — 删除商品（需登录）
router.delete('/:id', auth, productsController.remove);

module.exports = router;
