/**
 * 快速诊断：检查哪些商品有图片、哪些没有
 * 以及无法加载的具体原因
 */

const mysql = require('mysql2/promise');
const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3001';
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'products');

async function quickDiagnose() {
  console.log('═'.repeat(80));
  console.log('🔍 农户李大勇 - 农产品市场图片快速诊断');
  console.log('═'.repeat(80) + '\n');

  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  try {
    // 获取前12个活跃商品（对应页面显示的数量）
    const [products] = await conn.execute(`
      SELECT id, name_zh, category, price, status, cover_image
      FROM products 
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 12
    `);

    console.log(`📊 找到 ${products.length} 个活跃商品:\n`);

    let stats = {
      hasImage: 0,
      noImage: 0,
      imageLoaded: 0,
      imageFailed: 0
    };

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const rawImage = p.cover_image;
      
      // 判断是否有图片数据
      const hasImageData = rawImage && rawImage.trim() !== '' && !rawImage.startsWith('data:');
      
      if (hasImageData) {
        stats.hasImage++;
        
        // 构建完整URL
        const fullUrl = rawImage.startsWith('/') ? `${BASE_URL}${rawImage}` : rawImage;
        
        // 测试HTTP访问
        const accessible = await testHttpAccess(fullUrl);
        
        if (accessible) {
          stats.imageLoaded++;
          console.log(`✅ [${i+1}] ${p.name_zh} (${p.category}) ¥${p.price}`);
          console.log(`   图片: ${rawImage.substring(0, 50)}...`);
          console.log(`   状态: 加载成功 ✓\n`);
        } else {
          stats.imageFailed++;
          console.log(`❌ [${i+1}] ${p.name_zh} (${p.category}) ¥${p.price}`);
          console.log(`   图片: ${rawImage}`);
          console.log(`   状态: HTTP访问失败\n`);
        }
      } else {
        stats.noImage++;
        console.log(`⚠️  [${i+1}] ${p.name_zh} (${p.category}) ¥${p.price}`);
        console.log(`   图片: 无 (cover_image为空或无效)`);
        console.log(`   建议: 需要上传产品照片\n`);
      }
    }

    // 输出统计
    console.log('═'.repeat(80));
    console.log('📈 统计汇总:');
    console.log(`  总商品数: ${products.length}`);
    console.log(`  有图片数据: ${stats.hasImage} 个`);
    console.log(`  无图片数据: ${stats.noImage} 个`);
    console.log(`  ────────────────`);
    console.log(`  图片可加载: ${stats.imageLoaded} 个 ✅`);
    console.log(`  图片加载失败: ${stats.imageFailed} 个 ❌`);
    console.log('═'.repeat(80) + '\n');

    // 给出建议
    if (stats.noImage > 0) {
      console.log('💡 提示:');
      console.log(`  有 ${stats.noImage} 个商品还没有上传图片，这些会显示分类图标作为占位符。`);
      console.log('  如果希望所有商品都显示真实照片，需要农户在"发布新产品"时上传图片。\n');
    }

    if (stats.imageFailed > 0) {
      console.log('⚠️  注意:');
      console.log(`  有 ${stats.imageFailed} 个商品的图片虽然数据库有记录，但无法通过HTTP访问。`);
      console.log('  可能原因：文件已被删除或路径不正确。\n');
    }

  } catch (err) {
    console.error('❌ 诊断失败:', err.message);
  } finally {
    await conn.end();
  }
}

function testHttpAccess(url) {
  return new Promise((resolve) => {
    try {
      const urlObj = new URL(url);
      const req = http.request({
        hostname: urlObj.hostname,
        port: urlObj.port || 80,
        path: urlObj.pathname + urlObj.search,
        method: 'HEAD',
        timeout: 3000
      }, (res) => {
        resolve(res.statusCode === 200);
      });

      req.on('error', () => resolve(false));
      req.on('timeout', () => { req.destroy(); resolve(false); });
      req.end();
    } catch (e) {
      resolve(false);
    }
  });
}

quickDiagnose().catch(console.error);
