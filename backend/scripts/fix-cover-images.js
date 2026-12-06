/**
 * 修复商品封面图数据
 * 
 * 问题：之前发布商品时，cover_image 字段未正确填充，导致图片无法显示
 * 解决：从 images JSON 数组中提取第一张图片 URL 更新到 cover_image 字段
 */

const { query } = require('../config/database');

async function fixCoverImages() {
  try {
    console.log('🔍 开始检查商品封面图数据...\n');

    // 1. 查询所有 cover_image 为空但有 images 数据的商品
    const [rows] = await query(`
      SELECT id, name_zh, cover_image, images 
      FROM products 
      WHERE (cover_image IS NULL OR cover_image = '' OR cover_image = 'null')
        AND images IS NOT NULL 
        AND images != '' 
        AND images != '[]'
    `);

    console.log(`📊 找到 ${rows.length} 个需要修复的商品\n`);

    if (rows.length === 0) {
      console.log('✅ 所有商品的封面图数据正常，无需修复');
      process.exit(0);
    }

    // 2. 逐个修复
    let successCount = 0;
    let failCount = 0;

    for (const row of rows) {
      try {
        let images = [];
        
        // 解析 images JSON
        if (typeof row.images === 'string') {
          images = JSON.parse(row.images);
        } else if (Array.isArray(row.images)) {
          images = row.images;
        }

        // 提取第一张图片的 URL
        let coverUrl = '';
        if (images.length > 0) {
          const firstImage = images[0];
          // 兼容多种格式：{ url: '...' } 或纯字符串
          coverUrl = firstImage.url || firstImage.thumbUrl || (typeof firstImage === 'string' ? firstImage : '');
        }

        console.log(`🔄 修复商品 [${row.id}] ${row.name_zh}:`);
        console.log(`   原始 cover_image: "${row.cover_image}"`);
        console.log(`   新的 cover_image: "${coverUrl.substring(0, 50)}..."\n`);

        // 3. 更新数据库
        await query(
          'UPDATE products SET cover_image = ?, updated_at = NOW() WHERE id = ?',
          [coverUrl, row.id]
        );

        successCount++;
      } catch (err) {
        console.error(`❌ 修复商品 [${row.id}] 失败:`, err.message);
        failCount++;
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log('✅ 修复完成！');
    console.log(`   成功: ${successCount} 个商品`);
    console.log(`   失败: ${failCount} 个商品`);
    console.log('='.repeat(50));

    // 4. 验证修复结果
    const [verifyRows] = await query(`
      SELECT COUNT(*) AS total,
             SUM(CASE WHEN cover_image IS NOT NULL AND cover_image != '' AND cover_image != 'null' THEN 1 ELSE 0 END) AS has_cover
      FROM products
    `);

    console.log('\n📈 修复后统计:');
    console.log(`   总商品数: ${verifyRows[0].total}`);
    console.log(`   有封面图: ${verifyRows[0].has_cover}`);
    console.log(`   覆盖率: ${(verifyRows[0].has_cover / verifyRows[0].total * 100).toFixed(1)}%`);

  } catch (err) {
    console.error('❌ 修复过程出错:', err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

// 执行修复
fixCoverImages();
