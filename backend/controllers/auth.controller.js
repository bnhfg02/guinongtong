'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { success, error } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'guinongtong_jwt_secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

/**
 * 生成 JWT Token
 */
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      language: user.language,
      country: user.country,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

/**
 * POST /api/auth/register
 * 用户注册
 */
exports.register = async (req, res, next) => {
  try {
    const {
      username,
      password,
      nickname,
      role = 'farmer',
      language = 'zh',
      country = 'CN',
      phone,
      email,
    } = req.body;

    // 参数校验
    if (!username || !password) {
      return error(res, '用户名和密码不能为空', 400);
    }
    if (username.length < 3 || username.length > 30) {
      return error(res, '用户名长度需在3-30个字符之间', 400);
    }
    if (password.length < 6) {
      return error(res, '密码不能少于6位', 400);
    }
    const validRoles = ['farmer', 'buyer', 'admin'];
    if (!validRoles.includes(role)) {
      return error(res, '角色不合法，可选：farmer/buyer/admin', 400);
    }

    // 检查用户名是否已存在
    const existing = await query('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return error(res, '用户名已被注册', 409);
    }

    // 加密密码
    const passwordHash = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    await query(
      `INSERT INTO users (id, username, password_hash, nickname, role, language, country, phone, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        username,
        passwordHash,
        nickname || username,
        role,
        language,
        country,
        phone || null,
        email || null,
      ]
    );

    const newUser = { id: userId, username, role, language, country };
    const token = generateToken(newUser);

    return success(
      res,
      {
        token,
        user: {
          id: userId,
          username,
          nickname: nickname || username,
          role,
          language,
          country,
        },
      },
      '注册成功',
      201
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 * 用户登录
 */
exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return error(res, '请输入用户名和密码', 400);
    }

    const rows = await query(
      'SELECT id, username, password_hash, nickname, role, language, country, phone, email, avatar, status FROM users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return error(res, '用户名或密码错误', 401);
    }

    const user = rows[0];

    if (user.status === 'banned') {
      return error(res, '账号已被禁用，请联系管理员', 403);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return error(res, '用户名或密码错误', 401);
    }

    // 更新最后登录时间
    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]).catch(() => {});

    const token = generateToken(user);

    return success(res, {
      token,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        role: user.role,
        language: user.language,
        country: user.country,
        phone: user.phone,
        email: user.email,
        avatar: user.avatar,
      },
    }, '登录成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/profile
 * 获取当前用户信息
 */
exports.getProfile = async (req, res, next) => {
  try {
    const rows = await query(
      'SELECT id, username, nickname, role, language, country, phone, email, avatar, created_at, last_login_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return error(res, '用户不存在', 404);
    }

    return success(res, rows[0], '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/auth/profile
 * 更新用户信息
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { nickname, phone, email, avatar, language, country } = req.body;
    const userId = req.user.id;

    const updates = [];
    const params = [];

    if (nickname !== undefined) { updates.push('nickname = ?'); params.push(nickname); }
    if (phone !== undefined)    { updates.push('phone = ?');    params.push(phone); }
    if (email !== undefined)    { updates.push('email = ?');    params.push(email); }
    if (avatar !== undefined)   { updates.push('avatar = ?');   params.push(avatar); }
    if (language !== undefined) { updates.push('language = ?'); params.push(language); }
    if (country !== undefined)  { updates.push('country = ?');  params.push(country); }

    if (updates.length === 0) {
      return error(res, '没有可更新的字段', 400);
    }

    params.push(userId);
    await query(`UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`, params);

    const rows = await query(
      'SELECT id, username, nickname, role, language, country, phone, email, avatar FROM users WHERE id = ?',
      [userId]
    );

    return success(res, rows[0], '更新成功');
  } catch (err) {
    next(err);
  }
};
