'use strict';

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS ?? '',
  database: process.env.DB_NAME || 'guinongtong',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+08:00',
  dateStrings: ['DATE'],
});

/**
 * 执行 SQL 查询
 * @param {string} sql
 * @param {Array} params
 * @returns {Promise<any>}
 */
async function query(sql, params = []) {
  // pool.query() handles all JS types (including integers) correctly.
  // pool.execute() uses prepared statements and can throw
  // "Incorrect arguments to mysqld_stmt_execute" when integers are
  // passed for LIMIT / OFFSET parameters in some mysql2 versions.
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * 测试数据库连接（在服务启动时调用）
 */
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log(`[DB] ✅ MySQL 连接成功 → ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
    conn.release();
  } catch (err) {
    console.error('[DB] ❌ MySQL 连接失败:', err.message);
    console.error('     请检查 .env 中的数据库配置，以及 MySQL 服务是否运行');
    // 不退出进程，允许服务在无数据库时也能启动（方便前端开发调试）
  }
}

// 启动时测试连接
testConnection();

module.exports = { pool, query };
