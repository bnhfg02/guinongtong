'use strict';

const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const auth = require('../middlewares/auth.middleware');
const { streamChat } = require('../services/aiService');

// POST /api/ai/chat/stream — SSE 流式对话（可选登录，登录后可获取用户角色）
router.post('/chat/stream', (req, res) => streamChat(req, res));

// POST /api/ai/material-gen — 生成宣传物料
router.post('/material-gen', aiController.materialGen);

// POST /api/ai/translate — 多语言翻译
router.post('/translate', aiController.translate);

// POST /api/ai/price-suggest — 价格建议
router.post('/price-suggest', aiController.priceSuggest);

// GET /api/ai/history — 获取对话历史（需登录）
router.get('/history', auth, aiController.getHistory);

module.exports = router;
