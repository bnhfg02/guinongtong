'use strict';

require('dotenv').config({ path: __dirname + '/.env' });
if (!process.env.JWT_SECRET) throw new Error('请在 backend/.env 设置 JWT_SECRET');
const app = require('./app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, process.env.HOST || '127.0.0.1', () => {
  console.log('========================================');
  console.log(`  桂农通后端服务已启动`);
  console.log(`  环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  端口: ${PORT}`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  API:  http://localhost:${PORT}/api`);
  console.log('========================================');
});
