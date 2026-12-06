'use strict';

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const auth = require('../middlewares/auth.middleware');

// POST /api/auth/register — 用户注册
router.post('/register', authController.register);

// POST /api/auth/login — 用户登录
router.post('/login', authController.login);

// GET /api/auth/profile — 获取当前用户信息（需登录）
router.get('/profile', auth, authController.getProfile);

// PUT /api/auth/profile — 更新当前用户信息（需登录）
router.put('/profile', auth, authController.updateProfile);

module.exports = router;
