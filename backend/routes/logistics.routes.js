'use strict';

const express = require('express');
const router = express.Router();
const logisticsController = require('../controllers/logistics.controller');

// NOTE: Static routes must be defined BEFORE dynamic :param routes
// to avoid Express matching "trace" as an orderId.

// GET /api/logistics/trace/:productId — 产品溯源（公开）
router.get('/trace/:productId', logisticsController.getTraceByProduct);

// GET /api/logistics/trace/:productId/qr — 获取溯源二维码信息
router.get('/trace/:productId/qr', logisticsController.getTraceQR);

// GET /api/logistics/:orderId — 根据订单ID查询物流信息
router.get('/:orderId', logisticsController.getByOrder);

module.exports = router;
