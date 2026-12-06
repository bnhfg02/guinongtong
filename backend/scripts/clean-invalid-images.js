/**
 * 清理所有无效的 cover_image 数据
 */

const mysql = require('mysql2/promise');

async function cleanInvalidImages() {
  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  console.log('🧹 开始清理无效图片数据...\n');

  // 查找所有无效数据：非空、非 /uploads/ 路径、或路径太短
  const [invalidRows] = await conn.execute(`
    SELECT id, name_zh, 
           LEFT(cover_image, 80) AS preview,
           LENGTH(cover_image) AS len
    FROM products 
    WHERE cover_image IS NOT NULL 
      AND cover_image != ''
      AND (cover_image NOT LIKE '/uploads/%' OR LENGTH(cover_image) < 30)
  `);

  console.log(`📋 发现 ${invalidRows.length} 条无效数据:\n`);
  
  for (const r of invalidRows) {
    const type = r.preview.startsWith('data:') ? 'BASE64' :
                 r.preview.startsWith('blob:') ? 'BLOB' : 'OTHER';
    console.log(`  [${r.id.substring(0,8)}] ${r.name_zh}: ${type} (${r.len}字符)`);
    console.log(`       预览: ${r.preview}...`);
  }

  if (invalidRows.length === 0) {
    console.log('✅ 无需清理，所有数据正常');
    await conn.end();
    return;
  }

  // 清理
  console.log(`\n🔨 开始清理 ${invalidRows.length} 条...`);
  let cleaned = 0;
  
  for (const r of invalidRows) {
    try {
      await conn.execute(
        'UPDATE products SET cover_image = NULL, updated_at = NOW() WHERE id = ?',
        [r.id]
      );
      cleaned++;
    } catch (err) {
      console.error(`  ❌ 失败: ${r.name_zh} - ${err.message}`);
    }
  }

  // 验证
  const [remaining] = await conn.execute(`
    SELECT COUNT(*) AS cnt FROM products 
    WHERE cover_image IS NOT NULL AND cover_image != ''
      AND (cover_image NOT LIKE '/uploads/%' OR LENGTH(cover_image) < 30)
  `);
  const [validCount] = await conn.execute(`
    SELECT COUNT(*) AS cnt FROM products WHERE cover_image LIKE '/uploads/products/%'
  `);
  const [total] = await conn.execute('SELECT COUNT(*) AS cnt FROM products');

  console.log('\n' + '='.repeat(50));
  console.log('✅ 清理完成！');
  console.log(`   总商品: ${total[0].cnt}`);
  console.log(`   已清理: ${cleaned} 条`);
  console.log(`   剩余无效: ${remaining[0].cnt}`);
  console.log(`   有效图片: ${validCount[0].cnt} 个商品`);
  console.log('='.repeat(50));

  await conn.end();
}

cleanInvalidImages().catch(console.error);
