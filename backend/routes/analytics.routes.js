'use strict';

const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');

// GET /api/analytics/overview — 平台数据概览
router.get('/overview', analyticsController.overview);

// GET /api/analytics/price-trend — 价格趋势
router.get('/price-trend', analyticsController.priceTrend);

// GET /api/analytics/trade-flow — 贸易流向
router.get('/trade-flow', analyticsController.tradeFlow);

// GET /api/analytics/demand-heatmap — 需求热力图数据
router.get('/demand-heatmap', analyticsController.demandHeatmap);

module.exports = router;
