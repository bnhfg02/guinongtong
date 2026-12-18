'use strict';

const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/upload.controller');
const auth = require('../middlewares/auth.middleware');
const multer = require('multer');

/**
 * Multer 配置 - 文件上传中间件
 */

// 存储配置
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = require('path').join(__dirname, '..', 'uploads', 'products');
    // 确保目录存在
    const fs = require('fs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // 使用原始文件扩展名
    const ext = require('path').extname(file.originalname).toLowerCase();
    // 临时文件名（控制器中会重命名）
    cb(null, `temp_${require('node:crypto').randomUUID()}${ext}`);
  }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件格式，只允许 JPG/PNG 图片'), false);
  }
};

// 大小限制 (10MB)
const limits = {
  fileSize: 10 * 1024 * 1024
};

// 创建 multer 实例
const upload = multer({
  storage,
  fileFilter,
  limits
});

/**
 * 上传路由
 * 
 * POST /api/upload/image     - 上传单张图片
 * POST /api/upload/images    - 批量上传图片
 * DELETE /api/upload/image/:filename - 删除图片
 */

// 单张图片上传
router.post('/image', 
  auth,  // 需要登录
  upload.single('image'),  // 字段名: image
  uploadController.uploadImage
);

// 批量图片上传（最多3张）
router.post('/images', 
  auth,  // 需要登录
  upload.array('images', 3),  // 字段名: images，最多3张
  uploadController.uploadImages
);

// 删除图片
router.delete('/image/:filename',
  auth,  // 需要登录
  uploadController.deleteImage
);

module.exports = router;
