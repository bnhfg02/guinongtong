const mysql = require('mysql2/promise');

async function check() {
  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });
  
  console.log('📊 检查产品图片数据...\n');
  
  // 查询前5个产品的cover_image
  const [products] = await conn.execute(`
    SELECT id, name_zh, 
           cover_image,
           LENGTH(cover_image) AS img_length,
           LEFT(cover_image, 100) AS preview,
           status
    FROM products 
    ORDER BY created_at DESC 
    LIMIT 5
  `);
  
  console.log('产品图片数据:');
  for (const p of products) {
    const hasImage = p.cover_image && p.cover_image.trim() !== '';
    const type = !hasImage ? '❌ NULL' :
                 p.cover_image.startsWith('/uploads/') ? '✅ 本地路径' :
                 p.cover_image.startsWith('http') ? '✅ 完整URL' :
                 p.cover_image.startsWith('data:') ? '⚠️ Base64' : '❓ 其他';
    
    console.log(`
  [${p.id.substring(0,8)}] ${p.name_zh || '未命名'}
     状态: ${p.status}
     图片: ${type} (${p.img_length || 0}字符)
     预览: ${p.preview || '(空)'}...
    `);
  }
  
  // 统计
  const [stats] = await conn.execute(`
    SELECT 
      COUNT(*) AS total,
      SUM(CASE WHEN cover_image IS NOT NULL AND cover_image != '' AND cover_image LIKE '/uploads/%' THEN 1 ELSE 0 END) AS valid_local,
      SUM(CASE WHEN cover_image IS NOT NULL AND cover_image != '' THEN 1 ELSE 0 END) AS has_any_image,
      SUM(CASE WHEN cover_image IS NULL OR cover_image = '' THEN 1 ELSE 0 END) AS no_image
    FROM products
  `);
  
  console.log('\n统计信息:');
  console.log(`  总商品数: ${stats[0].total}`);
  console.log(`  有有效本地路径: ${stats[0].valid_local}`);
  console.log(`  有任意图片数据: ${stats[0].has_any_image}`);
  console.log(`  无图片: ${stats[0].no_image}`);
  
  await conn.end();
}

check().catch(console.error);
