/**
 * ══════════════════════════════════════════════════════════
 *  桂农通 - 数据库 Schema 全面修复工具 (v2.0)
 *  
 *  功能：自动检测并修复所有 Market API 所需的缺失列
 *  修复项：
 *    - products.grade (商品等级)
 *    - users.city (用户城市)
 *    - users.country (用户国家)
 *    - users.avatar (用户头像)
 *    - 其他可能的缺失字段
 *  
 *  使用：node fix-all-missing-columns.js
 * ══════════════════════════════════════════════════════════
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// 定义所有需要的列定义（表名 -> 列定义数组）
const REQUIRED_COLUMNS = {
  products: [
    {
      name: 'grade',
      type: 'VARCHAR(50)',
      default: 'NULL',
      comment: '商品等级（如：特级、一级、二级）',
      after: 'category'
    },
    {
      name: 'description_zh',
      type: 'TEXT',
      default: 'NULL',
      comment: '商品描述（中文）',
      after: 'description'
    },
    {
      name: 'name_vi',
      type: 'VARCHAR(200)',
      default: 'NULL',
      comment: '商品名称（越南语）',
      after: 'name_en'
    },
    {
      name: 'name_th',
      type: 'VARCHAR(200)',
      default: 'NULL',
      comment: '商品名称（泰语）',
      after: 'name_vi'
    }
  ],
  users: [
    {
      name: 'city',
      type: 'VARCHAR(100)',
      default: 'NULL',
      comment: '城市',
      after: 'country'
    },
    {
      name: 'avatar',
      type: 'VARCHAR(500)',
      default: 'NULL',
      comment: '头像URL',
      after: 'phone'
    },
    {
      name: 'country',
      type: 'VARCHAR(100)',
      default: "'中国'",
      comment: '国家',
      after: 'province'
    },
    {
      name: 'nickname',
      type: 'VARCHAR(100)',
      default: 'NULL',
      comment: '昵称',
      after: 'username'
    }
  ]
};

async function checkAndAddColumn(connection, dbName, tableName, columnDef) {
  // 检查列是否存在
  const [columns] = await connection.execute(`
    SELECT COLUMN_NAME 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = ? 
      AND COLUMN_NAME = ?
  `, [dbName, tableName, columnDef.name]);

  if (columns.length > 0) {
    console.log(`   ✅ ${columnDef.name} 已存在`);
    return { exists: true, added: false };
  }

  // 列不存在，添加它
  try {
    const safeComment = columnDef.comment.replace(/'/g, "''");
    const sql = `ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnDef.name}\` ${columnDef.type} DEFAULT ${columnDef.default} COMMENT '${safeComment}' ${columnDef.after ? `AFTER \`${columnDef.after}\`` : ''}`;
    
    await connection.execute(sql);
    console.log(`   ✅ ${columnDef.name} 已添加 (${columnDef.type})`);
    return { exists: false, added: true };
  } catch (err) {
    console.log(`   ⚠️  ${columnDef.name} 添加失败: ${err.message}`);
    return { exists: false, added: false, error: err.message };
  }
}

async function fixAllMissingColumns() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║  桂农通 - 数据库 Schema 全面修复工具 v2.0            ║');
  console.log('║  问题：Market API 多个字段缺失                      ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'guinongtong',
  };

  let connection;
  let totalAdded = 0;
  let totalFailed = 0;

  try {
    connection = await mysql.createConnection(dbConfig);
    console.log(`📡 连接数据库: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}\n`);

    // 遍历所有需要检查的表
    for (const [tableName, columns] of Object.entries(REQUIRED_COLUMNS)) {
      console.log(`🔍 检查表: ${tableName} (${columns.length} 个字段)`);
      
      for (const columnDef of columns) {
        const result = await checkAndAddColumn(connection, dbConfig.database, tableName, columnDef);
        if (result.added) totalAdded++;
        if (result.error) totalFailed++;
      }
      console.log('');
    }

    // 测试 Market API 的 SQL 查询
    console.log('🧪 测试 Market API 主查询...');
    try {
      const [testRows] = await connection.execute(`
        SELECT 
          p.id, p.name_zh, p.category, p.grade, p.price,
          p.status, p.farmer_id,
          u.nickname AS farmer_name,
          u.avatar AS farmer_avatar,
          u.phone AS farmer_phone,
          u.country AS farmer_country,
          u.city AS farmer_city
        FROM products p
        LEFT JOIN users u ON p.farmer_id = u.id
        WHERE p.status = 'active'
        LIMIT 5
      `);
      
      console.log(`✅ SQL查询成功！返回 ${testRows.length} 条记录\n`);
      
      if (testRows.length > 0) {
        console.log('📋 示例数据:');
        testRows.forEach((row, i) => {
          console.log(`   ${i + 1}. ${row.name_zh || '未命名'} | ${row.category} | ¥${row.price} | 农户:${row.farmer_name || '(未知)'}`);
        });
      }
    } catch (err) {
      console.error(`❌ SQL查询测试失败: ${err.message}`);
      totalFailed++;
    }

    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log(`║  ✅ 修复完成！                                   ║`);
    console.log(`║                                               ║`);
    console.log(`║  统计:                                         ║`);
    console.log(`║  • 新增列数: ${totalAdded.toString().padEnd(3)}                              ║`);
    console.log(`║  • 失败数:  ${totalFailed.toString().padEnd(3)}                              ║`);
    console.log(`║                                               ║`);
    console.log(`║  下一步操作:                                   ║`);
    console.log(`║  1. 后端服务已自动重启 (nodemon)                ║`);
    console.log(`║  2. 刷新前端页面: Ctrl+Shift+R                  ║`);
    console.log(`║  3. 点击"诊断"验证API状态                       ║`);
    console.log('╚════════════════════════════════════════════════════════╝\n');

  } catch (error) {
    console.error('❌ 修复过程出错:', error.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

// 执行修复
fixAllMissingColumns().catch(console.error);
