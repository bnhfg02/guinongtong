'use strict';

const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/orders.controller');
const auth = require('../middlewares/auth.middleware');

// GET /api/orders — 获取订单列表（需登录）
router.get('/', auth, ordersController.getList);

// POST /api/orders — 创建订单（需登录）
router.post('/', auth, ordersController.create);

// GET /api/orders/:id — 获取订单详情（需登录）
router.get('/:id', auth, ordersController.getDetail);

// PATCH /api/orders/:id/status — 更新订单状态（需登录）
router.patch('/:id/status', auth, ordersController.updateStatus);

module.exports = router;
