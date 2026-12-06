'use strict';

const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { success, error } = require('../utils/response');

/**
 * 图片上传控制器
 * 
 * 功能：
 * 1. 接收前端上传的图片文件
 * 2. 保存到服务器 uploads 目录
 * 3. 返回可访问的图片 URL
 */

// 确保上传目录存在
const uploadDir = path.join(__dirname, '..', 'uploads', 'products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * POST /api/upload/image
 * 上传单张图片
 */
exports.uploadImage = async (req, res, next) => {
  try {
    console.log('[Upload] 收到图片上传请求');

    // 检查是否有文件
    if (!req.file) {
      return error(res, '请选择要上传的图片', 400);
    }

    const file = req.file;
    
    console.log(`[Upload] 文件信息:`);
    console.log(`  - 原始名称: ${file.originalname}`);
    console.log(`  - MIME类型: ${file.mimetype}`);
    console.log(`  - 文件大小: ${(file.size / 1024).toFixed(2)} KB`);

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.mimetype)) {
      // 删除已上传的文件
      fs.unlinkSync(file.path);
      return error(res, '只支持 JPG/PNG 格式的图片', 400);
    }

    // 验证文件大小 (最大 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      fs.unlinkSync(file.path);
      return error(res, '图片大小不能超过 10MB', 400);
    }

    // 生成唯一文件名
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${uuidv4()}${ext}`;
    const filepath = path.join(uploadDir, filename);

    // 移动文件到目标位置（如果 multer 没有直接保存到那里）
    if (file.path !== filepath) {
      fs.renameSync(file.path, filepath);
    }

    // 构建可访问的 URL
    const imageUrl = `/uploads/products/${filename}`;

    console.log(`[Upload] ✅ 图片上传成功: ${imageUrl}`);

    return success(res, {
      url: imageUrl,
      filename: filename,
      originalname: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
    }, '图片上传成功');

  } catch (err) {
    console.error('[Upload] ❌ 上传失败:', err);
    
    // 清理可能残留的临时文件
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    next(err);
  }
};

/**
 * POST /api/upload/images
 * 批量上传多张图片（最多3张）
 */
exports.uploadImages = async (req, res, next) => {
  try {
    console.log('[Upload] 收到批量图片上传请求');

    // 检查是否有文件
    if (!req.files || req.files.length === 0) {
      return error(res, '请选择要上传的图片', 400);
    }

    // 限制数量
    if (req.files.length > 3) {
      // 删除所有已上传的文件
      req.files.forEach(file => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      return error(res, '最多只能上传3张图片', 400);
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const results = [];

    for (const file of req.files) {
      try {
        // 验证文件类型
        if (!allowedTypes.includes(file.mimetype)) {
          results.push({
            success: false,
            originalname: file.originalname,
            error: '不支持的文件格式'
          });
          continue;
        }

        // 验证文件大小
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
          results.push({
            success: false,
            originalname: file.originalname,
            error: '文件过大'
          });
          continue;
        }

        // 生成唯一文件名
        const ext = path.extname(file.originalname).toLowerCase();
        const filename = `${uuidv4()}${ext}`;
        const filepath = path.join(uploadDir, filename);

        // 移动文件
        if (file.path !== filepath) {
          fs.renameSync(file.path, filepath);
        }

        // 构建 URL
        const imageUrl = `/uploads/products/${filename}`;

        results.push({
          success: true,
          url: imageUrl,
          filename: filename,
          originalname: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
        });

      } catch (err) {
        results.push({
          success: false,
          originalname: file.originalname,
          error: err.message
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    
    if (successCount === 0) {
      return error(res, '所有图片上传失败', 400);
    }

    console.log(`[Upload] ✅ 批量上传完成: ${successCount}/${req.files.length} 张成功`);

    return success(res, {
      images: results,
      successCount,
      totalCount: results.length,
    }, `成功上传 ${successCount} 张图片`);

  } catch (err) {
    console.error('[Upload] ❌ 批量上传失败:', err);
    next(err);
  }
};

/**
 * DELETE /api/upload/image/:filename
 * 删除已上传的图片
 */
exports.deleteImage = async (req, res, next) => {
  try {
    const { filename } = req.params;

    // 安全检查：防止路径遍历攻击
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return error(res, '非法的文件名', 400);
    }

    const filepath = path.join(uploadDir, filename);

    if (!fs.existsSync(filepath)) {
      return error(res, '文件不存在', 404);
    }

    fs.unlinkSync(filepath);

    console.log(`[Upload] 🗑️  图片已删除: ${filename}`);

    return success(res, null, '图片删除成功');

  } catch (err) {
    console.error('[Upload] ❌ 删除失败:', err);
    next(err);
  }
};
