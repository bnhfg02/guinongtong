'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');

const errorHandler = require('./middlewares/errorHandler');

// 路由模块
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/products.routes');
const orderRoutes = require('./routes/orders.routes');
const logisticsRoutes = require('./routes/logistics.routes');
const procurementRoutes = require('./routes/procurement.routes');
const aiRoutes = require('./routes/ai.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const certificationRoutes = require('./routes/certification.routes');
const inquiryRoutes = require('./routes/inquiry.routes');
const chatRoutes = require('./routes/chat');
const marketRoutes = require('./routes/market.routes');  // 新增：市场路由
const uploadRoutes = require('./routes/upload.routes');  // 新增：上传路由

const app = express();

// 辅助函数：获取文件的Content-Type
const getContentType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  const contentTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  };
  return contentTypes[ext] || 'application/octet-stream';
};

// ─── CORS ────────────────────────────────────────────────────────────────────
const corsOrigins = [
  'http://localhost:5175',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'http://localhost:5172',
  'http://127.0.0.1:5175',
  'http://127.0.0.1:5173',
  'http://10.151.161.233:5173',
  'http://192.168.204.1:5173',
  'http://192.168.145.1:5173'
];

if (process.env.CORS_ORIGIN) {
  const additionalOrigins = process.env.CORS_ORIGIN.split(',').map(origin => origin.trim());
  corsOrigins.push(...additionalOrigins);
}

console.log('CORS Origins:', corsOrigins);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || corsOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.warn('[CORS] Blocked origin:', origin);
      callback(new Error('CORS policy: Origin not allowed'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  maxAge: 86400,
  optionsSuccessStatus: 200,
}));

// ─── Body 解析 ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── 静态文件（带CORS支持）─────────────────────────────────────────────
app.use('/uploads', (req, res, next) => {
  // 为静态文件响应添加CORS头
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  res.header('Cross-Origin-Embedder-Policy', 'unsafe-none');
  next();
}, express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res, filePath) => {
    // 确保图片缓存策略合理
    if (filePath.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
      res.setHeader('Cache-Control', 'public, max-age=3600'); // 缓存1小时
      res.setHeader('Content-Type', getContentType(filePath));
    }
  }
}));

// ─── 健康检查 ─────────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), service: '桂农通后端' });
});

// ─── API 路由 ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/logistics', logisticsRoutes);
app.use('/api/procurement', procurementRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/certification', certificationRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/market', marketRoutes);  // 新增：农产品市场路由
app.use('/api/upload', uploadRoutes);  // 新增：文件上传路由

// ─── 404 处理 ─────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ code: 404, message: `接口不存在: ${req.method} ${req.path}` });
});

// ─── 全局错误处理 ─────────────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
