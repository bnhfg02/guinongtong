// 桂农通 · PM2 进程守护配置
//
// 用途：让 Node 后端常驻运行、崩溃自动拉起、日志落盘。
// 部署：
//   npm install -g pm2
//   pm2 start deploy/ecosystem.config.js
//   pm2 save && pm2 startup      # 注册开机自启
//   pm2 logs guinongtong-backend # 看日志
//
// 标注 [替换] 的路径需改成服务器上的实际路径。

module.exports = {
  apps: [
    {
      name: 'guinongtong-backend',
      cwd: '/var/www/guinongtong/backend',   // [替换] 后端目录
      script: 'server.js',
      instances: 1,
      exec_mode: 'fork',                      // 单实例 fork；如需多核改 cluster
      autorestart: true,
      watch: false,                           // 生产环境不要开 watch
      max_memory_restart: '500M',             // 超限自动重启，防内存泄漏拖垮机器
      restart_delay: 2000,
      max_restarts: 10,                       // 10 次内反复崩溃则停下，避免死循环重启
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/var/www/guinongtong/logs/backend-error.log',  // [替换] 日志目录
      out_file: '/var/www/guinongtong/logs/backend-out.log',      // [替换] 同上
      merge_logs: true,
    },
  ],
};