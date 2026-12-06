'use strict';

const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { success, error, page } = require('../utils/response');

/**
 * GET /api/chat/list
 * 获取聊天列表
 */
exports.getList = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let chats = [];
    if (userRole === 'farmer') {
      // 农民查看与采购商的聊天
      chats = await query(
        `SELECT
           c.id, c.buyer_id, c.last_message, c.last_message_time, c.farmer_unread as unreadCount,
           u.nickname as otherPartyName, u.country, u.role as otherPartyRole
         FROM chats c
         LEFT JOIN users u ON c.buyer_id = u.id
         WHERE c.farmer_id = ? AND c.status = 'active'
         ORDER BY c.updated_at DESC`,
        [userId]
      );
    } else if (userRole === 'buyer') {
      // 采购商查看与农民的聊天
      chats = await query(
        `SELECT
           c.id, c.farmer_id, c.last_message, c.last_message_time, c.buyer_unread as unreadCount,
           u.nickname as otherPartyName, u.country, u.role as otherPartyRole
         FROM chats c
         LEFT JOIN users u ON c.farmer_id = u.id
         WHERE c.buyer_id = ? AND c.status = 'active'
         ORDER BY c.updated_at DESC`,
        [userId]
      );
    }

    return success(res, chats);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/chat/:id/messages
 * 获取聊天记录
 */
exports.getMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { pageNum = 1, pageSize = 50 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    // 验证聊天会话是否存在且用户有权限
    const chat = await query('SELECT * FROM chats WHERE id = ?', [id]);
    if (chat.length === 0) {
      return error(res, '聊天会话不存在', 404);
    }

    const chatData = chat[0];
    if (userRole === 'farmer' && chatData.farmer_id !== userId) {
      return error(res, '无权访问此聊天', 403);
    }
    if (userRole === 'buyer' && chatData.buyer_id !== userId) {
      return error(res, '无权访问此聊天', 403);
    }

    // 标记消息为已读
    if (userRole === 'farmer') {
      await query('UPDATE chats SET farmer_unread = 0 WHERE id = ?', [id]);
    } else if (userRole === 'buyer') {
      await query('UPDATE chats SET buyer_unread = 0 WHERE id = ?', [id]);
    }

    // 标记消息为已读
    await query(
      'UPDATE chat_messages SET status = ? WHERE chat_id = ? AND sender_id != ?',
      ['read', id, userId]
    );

    const limit = Math.min(parseInt(pageSize) || 50, 100);
    const offset = (Math.max(parseInt(pageNum) || 1, 1) - 1) * limit;

    // 获取消息记录
    const messages = await query(
      `SELECT
         cm.id, cm.sender_id, cm.content, cm.message_type, cm.status, cm.created_at as timestamp,
         u.nickname as senderName
       FROM chat_messages cm
       LEFT JOIN users u ON cm.sender_id = u.id
       WHERE cm.chat_id = ?
       ORDER BY cm.created_at DESC
       LIMIT ? OFFSET ?`,
      [id, limit, offset]
    );

    // 反转消息顺序，使最新的消息在最后
    messages.reverse();

    return success(res, messages);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/chat/:id/message
 * 发送消息
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, message_type = 'text' } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!content || !content.trim()) {
      return error(res, '消息内容不能为空', 400);
    }

    // 验证聊天会话是否存在且用户有权限
    const chat = await query('SELECT * FROM chats WHERE id = ?', [id]);
    if (chat.length === 0) {
      return error(res, '聊天会话不存在', 404);
    }

    const chatData = chat[0];
    if (userRole === 'farmer' && chatData.farmer_id !== userId) {
      return error(res, '无权访问此聊天', 403);
    }
    if (userRole === 'buyer' && chatData.buyer_id !== userId) {
      return error(res, '无权访问此聊天', 403);
    }

    // 创建消息
    const messageId = uuidv4();
    await query(
      `INSERT INTO chat_messages
         (id, chat_id, sender_id, content, message_type, status)
       VALUES (?, ?, ?, ?, ?, 'sent')`,
      [messageId, id, userId, content.trim(), message_type]
    );

    // 更新聊天会话的最后消息
    await query(
      `UPDATE chats
       SET last_message = ?, last_message_time = NOW(),
           ${userRole === 'farmer' ? 'buyer_unread = buyer_unread + 1' : 'farmer_unread = farmer_unread + 1'}
       WHERE id = ?`,
      [content.trim(), id]
    );

    // 获取发送的消息详情
    const message = await query(
      `SELECT
         cm.id, cm.sender_id, cm.content, cm.message_type, cm.status, cm.created_at as timestamp,
         u.nickname as senderName
       FROM chat_messages cm
       LEFT JOIN users u ON cm.sender_id = u.id
       WHERE cm.id = ?`,
      [messageId]
    );

    return success(res, message[0], '消息发送成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/chat/:id/read
 * 标记聊天为已读
 */
exports.markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // 验证聊天会话是否存在且用户有权限
    const chat = await query('SELECT * FROM chats WHERE id = ?', [id]);
    if (chat.length === 0) {
      return error(res, '聊天会话不存在', 404);
    }

    const chatData = chat[0];
    if (userRole === 'farmer' && chatData.farmer_id !== userId) {
      return error(res, '无权访问此聊天', 403);
    }
    if (userRole === 'buyer' && chatData.buyer_id !== userId) {
      return error(res, '无权访问此聊天', 403);
    }

    // 标记聊天为已读
    if (userRole === 'farmer') {
      await query('UPDATE chats SET farmer_unread = 0 WHERE id = ?', [id]);
    } else if (userRole === 'buyer') {
      await query('UPDATE chats SET buyer_unread = 0 WHERE id = ?', [id]);
    }

    // 标记消息为已读
    await query(
      'UPDATE chat_messages SET status = ? WHERE chat_id = ? AND sender_id != ?',
      ['read', id, userId]
    );

    return success(res, null, '已标记为已读');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/chat
 * 创建新聊天
 */
exports.create = async (req, res, next) => {
  try {
    const { farmer_id, buyer_id, inquiry_id } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // 验证权限
    if (userRole === 'farmer' && farmer_id !== userId) {
      return error(res, '无权创建此聊天', 403);
    }
    if (userRole === 'buyer' && buyer_id !== userId) {
      return error(res, '无权创建此聊天', 403);
    }

    // 检查是否已存在聊天
    const existingChat = await query(
      'SELECT * FROM chats WHERE farmer_id = ? AND buyer_id = ? AND status = ?',
      [farmer_id, buyer_id, 'active']
    );

    if (existingChat.length > 0) {
      return success(res, existingChat[0], '聊天会话已存在');
    }

    // 创建新聊天
    const chatId = uuidv4();
    await query(
      `INSERT INTO chats
         (id, farmer_id, buyer_id, inquiry_id, status)
       VALUES (?, ?, ?, ?, 'active')`,
      [chatId, farmer_id, buyer_id, inquiry_id]
    );

    // 获取新创建的聊天
    const newChat = await query('SELECT * FROM chats WHERE id = ?', [chatId]);

    return success(res, newChat[0], '聊天会话创建成功', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/chat/unread-count
 * 获取未读消息计数
 */
exports.getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let count = 0;
    if (userRole === 'farmer') {
      const result = await query(
        'SELECT SUM(farmer_unread) as count FROM chats WHERE farmer_id = ? AND status = ?',
        [userId, 'active']
      );
      count = result[0]?.count || 0;
    } else if (userRole === 'buyer') {
      const result = await query(
        'SELECT SUM(buyer_unread) as count FROM chats WHERE buyer_id = ? AND status = ?',
        [userId, 'active']
      );
      count = result[0]?.count || 0;
    }

    return success(res, { count });
  } catch (err) {
    next(err);
  }
};