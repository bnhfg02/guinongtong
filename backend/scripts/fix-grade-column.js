/**
 * ══════════════════════════════════════════════════════════
 *  桂农通 - 数据库Schema自动修复工具
 *  
 *  功能：自动添加缺失的 grade 列到 products 表
 *  使用：node fix-grade-column.js
 * ══════════════════════════════════════════════════════════
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function fixGradeColumn() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║  桂农通 - 数据库 Schema 修复工具              ║');
  console.log('║  问题：Products API 失败 "Unknown column p.grade"║');
  console.log('╚══════════════════════════════════════════════╝\n');

  // 从 .env 文件读取数据库配置
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'guinongtong',
  };

  console.log(`📡 连接数据库: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}\n`);

  let connection;
  try {
    // 1. 连接数据库
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功\n');

    // 2. 检查 grade 列是否存在
    console.log('🔍 检查 products 表是否有 grade 列...');
    
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
        AND TABLE_NAME = 'products' 
        AND COLUMN_NAME = 'grade'
    `, [dbConfig.database]);

    if (columns.length > 0) {
      console.log('ℹ️  grade 列已存在，无需修复\n');
      
      // 显示列信息
      const [colInfo] = await connection.execute(`
        SELECT COLUMN_NAME, COLUMN_TYPE, COLUMN_COMMENT
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'grade'
      `, [dbConfig.database]);
      
      console.log('📋 grade 列信息:');
      console.log('   └─', colInfo[0]);
      
      return;
    }

    // 3. 添加缺失的 grade 列
    console.log('⚠️  grade 列不存在，正在添加...\n');
    
    await connection.execute(`
      ALTER TABLE products 
      ADD COLUMN grade VARCHAR(50) DEFAULT NULL 
      COMMENT '商品等级（如：特级、一级、二级）' 
      AFTER category
    `);

    console.log('✅ 成功添加 grade 列！\n');

    // 4. 验证添加结果
    const [verify] = await connection.execute(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'grade'
    `, [dbConfig.database]);

    if (verify.length > 0) {
      console.log('✨ 新列信息:');
      console.log('   ├─ 字段名:', verify[0].COLUMN_NAME);
      console.log('   ├─ 类型:', verify[0].COLUMN_TYPE);
      console.log('   ├─ 允许空:', verify[0].IS_NULLABLE);
      console.log('   ├─ 默认值:', verify[0].COLUMN_DEFAULT || '(无)');
      console.log('   └─ 说明:', verify[0].COLUMN_COMMENT);
      console.log();
    }

    // 5. （可选）为现有商品设置默认值
    const [productCount] = await connection.execute(
      'SELECT COUNT(*) AS count FROM products WHERE grade IS NULL OR grade = ""'
    );
    
    if (productCount[0].count > 0) {
      console.log(`📝 发现 ${productCount[0].count} 个商品缺少等级信息`);
      console.log('   提示：您可以在数据库中手动更新这些商品的等级\n');
    }

    // 6. 测试 Market API 查询
    console.log('🧪 测试 Market API 的 SQL 查询...');
    try {
      const [testQuery] = await connection.execute(`
        SELECT id, name_zh, category, grade, price, status 
        FROM products 
        WHERE status != 'deleted' 
          AND status = 'active'
        LIMIT 5
      `);
      
      console.log(`✅ SQL查询成功！返回 ${testQuery.length} 条记录`);
      if (testQuery.length > 0) {
        console.log('   示例数据:');
        testQuery.forEach((row, i) => {
          console.log(`   ${i + 1}. ${row.name_zh || '未命名'} | ${row.category} | 等级:${row.grade || '(空)'} | ¥${row.price}`);
        });
      }
    } catch (err) {
      console.error('❌ SQL查询测试失败:', err.message);
    }

    console.log('\n╔══════════════════════════════════════════════╗');
    console.log('║  ✅ 修复完成！                               ║');
    console.log('║                                             ║');
    console.log('║  下一步操作：                                ║');
    console.log('║  1. 重启后端服务: npm run dev                 ║');
    console.log('║  2. 刷新前端页面: F5                         ║');
    console.log('║  3. 点击"诊断"按钮验证API状态               ║');
    console.log('╚══════════════════════════════════════════════╝\n');

  } catch (error) {
    console.error('❌ 修复过程出错:', error.message);
    console.error('\n可能的原因:');
    console.error('  1. MySQL服务未启动');
    console.error('  2. 数据库连接配置错误（检查 .env 文件）');
    console.error('  3. 数据库名不存在');
    console.error('\n请检查以上问题后重试。\n');
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔒 数据库连接已关闭');
    }
  }
}

// 执行修复
fixGradeColumn().catch(console.error);
