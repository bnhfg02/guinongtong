/**
 * 快速验证：检查当前所有商品的图片状态
 * 对比截图中的现象
 */

const mysql = require('mysql2/promise');

async function verifyCurrentStatus() {
  console.log('═'.repeat(80));
  console.log('🔍 当前状态快速验证');
  console.log('═'.repeat(80) + '\n');

  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  try {
    // 获取前12个商品（对应页面显示的商品）
    const [products] = await conn.execute(`
      SELECT 
        id,
        name_zh,
        category,
        price,
        cover_image,
        CASE 
          WHEN cover_image IS NULL OR cover_image = '' THEN 'NULL'
          WHEN cover_image LIKE '/uploads/%' THEN 'VALID'
          ELSE 'INVALID'
        END AS image_status,
        LENGTH(cover_image) AS img_length
      FROM products 
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 12
    `);

    console.log(`当前页面显示的前 ${products.length} 个商品:\n`);

    let validCount = 0;
    let nullCount = 0;
    let invalidCount = 0;

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      
      if (p.image_status === 'VALID') {
        validCount++;
        console.log(`✅ [${i+1}] ${p.name_zh} (${p.category}) ¥${p.price}`);
        console.log(`   图片: ${p.cover_image.substring(0, 50)}...`);
      } else if (p.image_status === 'NULL') {
        nullCount++;
        console.log(`❌ [${i+1}] ${p.name_zh} (${p.category}) ¥${p.price}`);
        console.log(`   图片: NULL (空)`);
      } else {
        invalidCount++;
        console.log(`⚠️  [${i+1}] ${p.name_zh} (${p.category}) ¥${p.price}`);
        console.log(`   图片: ${p.cover_image?.substring(0, 50)} (无效格式)`);
      }
      console.log('');
    }

    // 统计全部36个商品
    const [allStats] = await conn.execute(`
      SELECT 
        COUNT(*) AS total,
        SUM(CASE WHEN cover_image LIKE '/uploads/%' THEN 1 ELSE 0 END) AS valid,
        SUM(CASE WHEN cover_image IS NULL OR cover_image = '' THEN 1 ELSE 0 END) AS null_count,
        SUM(CASE WHEN cover_image NOT LIKE '/uploads/%' AND cover_image IS NOT NULL AND cover_image != '' THEN 1 ELSE 0 END) AS invalid
      FROM products 
      WHERE status = 'active'
    `);

    const stats = allStats[0];

    console.log('═'.repeat(80));
    console.log('📊 全部36个商品统计:\n');
    console.log(`  总数: ${stats.total}`);
    console.log(`  有效路径 (/uploads/...): ${stats.valid} ✅`);
    console.log(`  NULL或空: ${stats.null_count} ❌`);
    console.log(`  无效格式: ${stats.invalid} ⚠️`);
    
    const coverage = ((stats.valid / stats.total) * 100).toFixed(1);
    console.log(`\n  覆盖率: ${coverage}%`);

    if (stats.null_count > 0 || stats.invalid > 0) {
      console.log('\n⚠️  发现问题！');
      console.log(`   还有 ${stats.null_count + stats.invalid} 个商品需要修复`);
    } else {
      console.log('\n✅ 所有商品都已有有效图片！');
    }

  } catch (err) {
    console.error('❌ 验证失败:', err.message);
  } finally {
    await conn.end();
  }
}

verifyCurrentStatus().catch(console.error);
