'use strict';

const express = require('express');
const router = express.Router();
const inquiryController = require('../controllers/inquiry.controller');
const auth = require('../middlewares/auth.middleware');

// GET /api/inquiries — 获取询价列表
router.get('/', auth, inquiryController.getList);

// GET /api/inquiries/unread-count — 未读询价数（农民端）
router.get('/unread-count', auth, inquiryController.getUnreadCount);

// POST /api/inquiries — 发起询价（买家）
router.post('/', auth, inquiryController.create);

// POST /api/inquiries/:id/reply — 农民回复询价
router.post('/:id/reply', auth, inquiryController.reply);

module.exports = router;
