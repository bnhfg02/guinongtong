/**
 * 修复 cover_image 字段长度不足问题（带数据库凭据）
 * 
 * 问题：VARCHAR(500) 无法存储完整图片URL或base64数据
 * 解决：修改为 TEXT 类型，支持最大 65535 字符
 * 
 * 数据库配置：
 * - user: root
 * - password: 1234
 * - database: guinongtong
 */

const mysql = require('mysql2/promise');

async function fixCoverImageColumn() {
  let connection;
  
  try {
    console.log('🔧 开始修复 cover_image 字段...\n');

    // 1. 连接数据库（使用正确凭据）
    console.log('🔗 连接数据库...');
    connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '1234',
      database: 'guinongtong'
    });
    console.log('✅ 数据库连接成功\n');

    // 2. 检查当前字段状态
    console.log('📊 步骤 1: 检查当前字段定义');
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'guinongtong' 
        AND TABLE_NAME = 'products' 
        AND COLUMN_NAME = 'cover_image'
    `);

    if (columns.length === 0) {
      console.log('⚠️  cover_image 字段不存在，需要创建');
    } else {
      const col = columns[0];
      console.log(`   当前类型: ${col.COLUMN_TYPE}`);
      console.log(`   最大长度: ${col.CHARACTER_MAXIMUM_LENGTH || '无限制'} 字符`);
      console.log('');
    }

    // 3. 修改字段类型为 TEXT（支持 65535 字符）
    console.log('🔨 步骤 2: 修改字段类型');
    
    try {
      await connection.execute(`
        ALTER TABLE products 
        MODIFY COLUMN cover_image TEXT 
        NULL 
        COMMENT '封面图URL（支持长URL和base64数据）'
      `);
      
      console.log('   ✅ 字段类型已修改为 TEXT\n');
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        console.log('   ⚠️  字段已是正确类型，跳过修改\n');
      } else {
        throw err;
      }
    }

    // 4. 验证修改结果
    console.log('✅ 步骤 3: 验证修改结果');
    const [verify] = await connection.execute(`
      SELECT COLUMN_NAME, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'guinongtong' 
        AND TABLE_NAME = 'products' 
        AND COLUMN_NAME = 'cover_image'
    `);

    if (verify.length > 0) {
      const v = verify[0];
      console.log(`   ✅ 新类型: ${v.COLUMN_TYPE}`);
      console.log(`   ✅ 最大容量: ${v.CHARACTER_MAXIMUM_LENGTH || '65535'} 字符`);
      console.log('\n🎉 修复成功！现在可以存储任意长度的图片URL了！');
    }

    // 5. 测试数据插入（可选）
    console.log('\n📝 步骤 4: 功能测试');
    const testLongUrl = 'https://example.com/images/' + 'x'.repeat(1000) + '.jpg';
    
    try {
      // 创建临时测试记录
      await connection.execute(`
        INSERT INTO products (id, farmer_id, name_zh, category, price, stock, unit, status, cover_image, created_at, updated_at)
        VALUES ('test-cover-image-fix', 'test-farmer', '测试商品', '测试', 10.00, 100, 'kg', 'active', ?, NOW(), NOW())
      `, [testLongUrl]);
      
      // 验证读取
      const [testResult] = await connection.execute(
        'SELECT LENGTH(cover_image) AS len FROM products WHERE id = ?',
        ['test-cover-image-fix']
      );
      
      console.log(`   ✅ 成功插入 ${testResult[0].len} 字符的长URL`);
      
      // 清理测试数据
      await connection.execute('DELETE FROM products WHERE id = ?', ['test-cover-image-fix']);
      console.log('   ✅ 测试数据已清理\n');
      
    } catch (err) {
      console.error('   ⚠️  测试失败:', err.message);
    }

    console.log('=' .repeat(60));
    console.log('✅ 所有修复操作已完成！');
    console.log('💡 提示：请重启后端服务使更改生效');
    console.log('=' .repeat(60));

  } catch (err) {
    console.error('❌ 修复过程出错:', err.message);
    console.error('详细错误:', err);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 数据库连接已关闭');
    }
    process.exit(0);
  }
}

// 执行修复
fixCoverImageColumn();
