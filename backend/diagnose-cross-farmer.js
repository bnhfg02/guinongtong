/**
 * 诊断脚本：检查不同农户的商品图片分布情况
 * 验证是否真的存在"只能看到自己图片"的问题
 */

const mysql = require('mysql2/promise');

async function diagnoseCrossFarmerImages() {
  console.log('═'.repeat(80));
  console.log('🔍 跨农户商品图片显示问题诊断');
  console.log('═'.repeat(80) + '\n');

  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  try {
    // 步骤1：获取所有活跃商品及其所属农户
    console.log('📊 [步骤1] 获取所有活跃商品及其农户信息\n');
    
    const [products] = await conn.execute(`
      SELECT 
        p.id,
        p.name_zh,
        p.category,
        p.price,
        p.cover_image,
        p.farmer_id,
        u.nickname AS farmer_name,
        u.username AS farmer_username,
        CASE WHEN p.cover_image IS NOT NULL AND p.cover_image != '' AND p.cover_image LIKE '/uploads/%' 
             THEN '有图片' ELSE '无图片' END AS image_status
      FROM products p
      LEFT JOIN users u ON p.farmer_id = u.id
      WHERE p.status = 'active'
      ORDER BY u.nickname, p.created_at DESC
    `);

    console.log(`总共 ${products.length} 个活跃商品:\n`);

    // 按农户分组统计
    const farmerStats = {};
    
    for (const p of products) {
      const farmerName = p.farmer_name || '未知农户';
      const farmerId = p.farmer_id;
      
      if (!farmerStats[farmerId]) {
        farmerStats[farmerId] = {
          name: farmerName,
          username: p.farmer_username,
          total: 0,
          withImage: 0,
          noImage: 0,
          products: []
        };
      }
      
      farmerStats[farmerId].total++;
      if (p.image_status === '有图片') {
        farmerStats[farmerId].withImage++;
      } else {
        farmerStats[farmerId].noImage++;
      }
      
      farmerStats[farmerId].products.push(p);
    }

    // 输出每个农户的统计
    console.log('─'.repeat(80));
    console.log('👥 各农户商品图片统计:\n');
    
    for (const [farmerId, stats] of Object.entries(farmerStats)) {
      const imageRate = ((stats.withImage / stats.total) * 100).toFixed(1);
      console.log(`👤 ${stats.name} (${stats.username})`);
      console.log(`   总商品: ${stats.total} | 有图片: ${stats.withImage} | 无图片: ${stats.noImage} | 图片率: ${imageRate}%`);
      
      // 列出该农户的有图片商品
      if (stats.withImage > 0) {
        console.log('   ✅ 有图片的商品:');
        for (const p of stats.products) {
          if (p.image_status === '有图片') {
            console.log(`      • ${p.name_zh} (${p.category}) ¥${p.price}`);
          }
        }
      }
      
      // 列出该农户的无图片商品（只显示前3个）
      if (stats.noImage > 0) {
        console.log(`   ⚠️  无图片的商品 (前3个):`);
        const noImageProducts = stats.products.filter(p => p.image_status === '无图片').slice(0, 3);
        for (const p of noImageProducts) {
          console.log(`      • ${p.name_zh} (${p.category}) ¥${p.price}`);
        }
        if (stats.noImage > 3) {
          console.log(`      ... 还有 ${stats.noImage - 3} 个商品无图片`);
        }
      }
      
      console.log('');
    }

    // 步骤2：总结分析
    console.log('═'.repeat(80));
    console.log('📈 [步骤2] 问题诊断结论:\n');
    
    let totalWithImage = 0;
    let totalNoImage = 0;
    let farmersWithImages = 0;
    let farmersWithoutAnyImages = 0;
    
    for (const [, stats] of Object.entries(farmerStats)) {
      totalWithImage += stats.withImage;
      totalNoImage += stats.noImage;
      if (stats.withImage > 0) farmersWithImages++;
      if (stats.withImage === 0) farmersWithoutAnyImages++;
    }
    
    const totalFarmers = Object.keys(farmerStats).length;
    
    console.log(`总农户数: ${totalFarmers}`);
    console.log(`有上传图片的农户: ${farmersWithImages} 个`);
    console.log(`完全没有图片的农户: ${farmersWithoutAnyImages} 个`);
    console.log(`\n总商品数: ${products.length}`);
    console.log(`有图片的商品: ${totalWithImage} 个 (${((totalWithImage/products.length)*100).toFixed(1)}%)`);
    console.log(`无图片的商品: ${totalNoImage} 个 (${((totalNoImage/products.length)*100).toFixed(1)}%)`);

    // 判断问题类型
    console.log('\n' + '─'.repeat(80));
    console.log('💡 [诊断结论]\n');
    
    if (farmersWithoutAnyImages > 0) {
      console.log('⚠️  问题确认：部分农户的所有商品都没有上传图片！');
      console.log(`   共有 ${farmersWithoutAnyImages} 个农户的 ${totalNoImage} 个商品缺少图片。`);
      console.log('\n   这解释了为什么用户切换账号后看到的商品图片情况不同：');
      console.log('   • 登录农户A → 只能看到农户A自己上传了图片的商品');
      console.log('   • 其他农户的商品因为没有图片 → 显示fallback图标');
    } else if (totalNoImage > 0) {
      console.log('⚠️  部分商品缺少图片，但每个农户至少有一个商品有图片');
      console.log('   可能是这些商品在发布时没有成功上传图片');
    } else {
      console.log('✅ 所有商品都有图片，问题可能出在其他地方');
    }

    // 解决方案建议
    console.log('\n' + '═'.repeat(80));
    console.log('🔧 [解决方案]\n');
    
    if (totalNoImage > 0) {
      console.log('方案A：批量为无图片商品设置默认/示例图片（推荐用于演示）');
      console.log('方案B：通知相关农户补充上传产品照片（生产环境推荐）');
      console.log('方案C：使用AI生成产品示意图作为占位符\n');
      
      if (farmersWithoutAnyImages > 0) {
        console.log('特别建议：');
        console.log(`  以下 ${farmersWithoutAnyImages} 个农户需要优先处理：\n`);
        
        for (const [farmerId, stats] of Object.entries(farmerStats)) {
          if (stats.withImage === 0) {
            console.log(`  • ${stats.name} (${stats.username}) - ${stats.total} 个商品全部无图片`);
          }
        }
      }
    }

  } catch (err) {
    console.error('❌ 诊断失败:', err.message);
  } finally {
    await conn.end();
  }
}

diagnoseCrossFarmerImages().catch(console.error);
