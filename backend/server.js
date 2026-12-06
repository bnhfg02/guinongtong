'use strict';

require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log('========================================');
  console.log(`  桂农通后端服务已启动`);
  console.log(`  环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  端口: ${PORT}`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  API:  http://localhost:${PORT}/api`);
  console.log('========================================');
});
