'use strict';

const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller');
const auth = require('../middlewares/auth.middleware');

// 聊天相关路由
router.get('/list', auth, chatController.getList);
router.get('/:id/messages', auth, chatController.getMessages);
router.post('/:id/message', auth, chatController.sendMessage);
router.post('/:id/read', auth, chatController.markAsRead);
router.post('/', auth, chatController.create);
router.get('/unread-count', auth, chatController.getUnreadCount);

module.exports = router;