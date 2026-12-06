/**
 * 综合诊断脚本：农产品市场图片加载问题
 * 直接查询数据库 + 验证文件系统 + 测试HTTP访问
 */

const mysql = require('mysql2/promise');
const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3001';
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'products');

async function diagnose() {
  console.log('═'.repeat(70));
  console.log('🔍 农产品市场图片加载问题 - 综合诊断报告');
  console.log('═'.repeat(70) + '\n');

  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  try {
    // ══════════════════════════════════════
    // 第一步：检查数据库中的产品图片数据
    // ══════════════════════════════════════
    console.log('📊 [步骤1] 检查数据库产品图片数据\n');

    const [products] = await conn.execute(`
      SELECT id, name_zh, status, cover_image, images
      FROM products 
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 10
    `);

    let stats = {
      total: products.length,
      withValidPath: 0,
      withNoImage: 0,
      fileExists: 0,
      fileMissing: 0,
      httpAccessible: 0,
      httpFailed: 0
    };

    console.log(`找到 ${products.length} 个活跃商品:\n`);

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const coverImage = p.cover_image;
      const hasImage = coverImage && coverImage.trim() !== '' && !coverImage.startsWith('data:');

      if (hasImage && (coverImage.startsWith('/uploads/') || coverImage.startsWith('http'))) {
        stats.withValidPath++;
      } else {
        stats.withNoImage++;
      }

      const imageType = !hasImage ? '❌ 无图片' :
                        coverImage.startsWith('/uploads/') ? '✅ 本地路径' :
                        coverImage.startsWith('http') ? '✅ 完整URL' :
                        '⚠️ 其他';

      console.log(`[${i + 1}] ${p.name_zh || '未命名'} (${p.status})`);
      console.log(`    图片类型: ${imageType}`);
      
      if (hasImage) {
        const fullUrl = coverImage.startsWith('/') 
          ? `${BASE_URL}${coverImage}` 
          : coverImage;
        
        console.log(`    路径: ${coverImage}`);
        console.log(`    完整URL: ${fullUrl}`);

        // 检查文件是否存在
        if (coverImage.startsWith('/uploads/')) {
          const fileName = coverImage.split('/').pop();
          const filePath = path.join(UPLOADS_DIR, fileName);
          const fileExists = fs.existsSync(filePath);
          
          if (fileExists) {
            stats.fileExists++;
            const fileSize = fs.statSync(filePath).size;
            console.log(`    文件状态: ✅ 存在 (${(fileSize / 1024).toFixed(1)} KB)`);
          } else {
            stats.fileMissing++;
            console.log(`    文件状态: ❌ 不存在`);
          }
        }

        // 测试HTTP访问（异步，稍后汇总）
        testHttpAccess(fullUrl).then(accessible => {
          if (accessible) stats.httpAccessible++;
          else stats.httpFailed++;
        });
      }
      
      console.log('');
    }

    // 等待所有HTTP测试完成
    await new Promise(resolve => setTimeout(resolve, 2000));

    // ══════════════════════════════════════
    // 第二步：输出诊断结果和解决方案
    // ══════════════════════════════════════
    console.log('\n' + '═'.repeat(70));
    console.log('📈 [诊断结果] 统计汇总');
    console.log('═'.repeat(70));
    console.log(`
  总商品数:           ${stats.total}
  有效图片路径:       ${stats.withValidPath} ✅
  无图片/无效路径:    ${stats.withNoImage} ❌
  ────────────────────────────────
  图片文件存在:       ${stats.fileExists} ✅
  图片文件缺失:       ${stats.fileMissing} ❌
  HTTP可访问:         ${stats.httpAccessible} ✅
  HTTP无法访问:       ${stats.httpFailed} ❌
    `);

    // ══════════════════════════════════════
    // 第三步：问题分析和解决方案
    // ══════════════════════════════════════
    console.log('═'.repeat(70));
    console.log('💡 [解决方案] 问题分析与修复建议');
    console.log('═'.repeat(70) + '\n');

    if (stats.withNoImage > stats.withValidPath) {
      console.log('⚠️  主要问题：大部分商品没有上传图片');
      console.log('   解决方案：');
      console.log('   1. 农户需要在"发布新产品"时上传真实的产品照片');
      console.log('   2. 或者管理员批量导入产品图片\n');
    }

    if (stats.fileMissing > 0) {
      console.log('⚠️  问题：部分图片文件已丢失（数据库有记录但文件不存在）');
      console.log('   解决方案：');
      console.log('   1. 清理这些无效的数据库记录');
      console.log('   2. 或重新上传图片\n');
    }

    if (stats.withValidPath > 0 && stats.fileExists > 0) {
      console.log('✅ 好消息：有部分商品的图片是完整的！');
      console.log('   这些商品应该能在前端正常显示图片。\n');
      
      console.log('🔧 如果前端仍无法显示图片，请检查：');
      console.log('   1. 用户是否已登录（市场API需要认证）');
      console.log('   2. 浏览器控制台是否有CORS或404错误');
      console.log('   3. OptimizedProductImage组件是否正确渲染');
      console.log('   4. 网络请求是否成功到达后端\n');
    }

    console.log('═'.repeat(70));
    console.log('✅ 诊断完成！');
    console.log('═'.repeat(70) + '\n');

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
        timeout: 5000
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

diagnose().catch(console.error);
