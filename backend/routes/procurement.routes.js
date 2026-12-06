'use strict';

const express = require('express');
const router = express.Router();
const procurementController = require('../controllers/procurement.controller');
const auth = require('../middlewares/auth.middleware');

// GET /api/procurement — 获取采购需求列表（公开）
router.get('/', procurementController.getList);

// POST /api/procurement — 发布采购需求（需登录，buyer角色）
router.post('/', auth, procurementController.create);

// GET /api/procurement/:id — 获取采购需求详情
router.get('/:id', procurementController.getDetail);

// POST /api/procurement/:id/match — 农民匹配响应采购需求（需登录）
router.post('/:id/match', auth, procurementController.matchSupply);

module.exports = router;
