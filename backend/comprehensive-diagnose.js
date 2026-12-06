/**
 * 综合诊断：追踪农产品市场图片加载的完整链路
 * 模拟前端请求 → 检查API响应 → 验证cover_image字段 → 测试图片访问
 */

const http = require('http');
const mysql = require('mysql2/promise');

const BASE_URL = 'http://localhost:3001';

function httpRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, data: data });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(); reject(new Error('Timeout')); });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function comprehensiveDiagnose() {
  console.log('═'.repeat(90));
  console.log('🔍 农产品市场图片问题 - 完整链路诊断');
  console.log('═'.repeat(90) + '\n');

  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  try {
    // ══════════════════════════════════════
    // 步骤1：验证数据库中的数据
    // ══════════════════════════════════════
    console.log('📊 [步骤1] 数据库验证\n');
    
    const [dbProducts] = await conn.execute(`
      SELECT id, name_zh, category, cover_image,
             CASE WHEN cover_image LIKE '/uploads/%' THEN 'VALID' ELSE 'INVALID' END AS status
      FROM products 
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 6
    `);

    let dbValidCount = 0;
    for (const p of dbProducts) {
      const statusIcon = p.status === 'VALID' ? '✅' : '❌';
      if (p.status === 'VALID') dbValidCount++;
      console.log(`  ${statusIcon} [${p.id.substring(0,8)}] ${p.name_zh}`);
      console.log(`     cover_image: ${p.cover_image?.substring(0, 60)}...`);
    }

    console.log(`\n  数据库统计: ${dbValidCount}/${dbProducts.length} 个商品有有效图片\n`);

    // ══════════════════════════════════════
    // 步骤2：尝试获取一个测试用户的token
    // ══════════════════════════════════════
    console.log('🔑 [步骤2] 获取认证Token\n');
    
    let token = null;
    
    // 尝试多个可能的用户
    const testUsers = [
      { username: 'farmer_wuming', password: '123456' },
      { username: 'buyer_zhangsan', password: '123456' },
      { username: 'admin', password: 'admin123' },
    ];

    for (const user of testUsers) {
      try {
        const loginRes = await httpRequest({
          hostname: 'localhost',
          port: 3001,
          path: '/api/auth/login',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        }, JSON.stringify(user));

        if (loginRes.data.code === 200 && loginRes.data.data?.token) {
          token = loginRes.data.data.token;
          console.log(`  ✅ 登录成功! 用户: ${user.username}`);
          break;
        }
      } catch (e) {
        // 继续尝试下一个用户
      }
    }

    if (!token) {
      console.log('  ⚠️  无法登录，将使用数据库直接验证\n');
      
      // 直接基于数据库数据进行前端逻辑模拟
      await simulateFrontendLogic(conn, dbProducts);
      return;
    }

    // ══════════════════════════════════════
    // 步骤3：使用token请求市场API
    // ══════════════════════════════════════
    console.log('\n📡 [步骤3] 请求市场商品API\n');
    
    const apiRes = await httpRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/api/market/products?pageSize=6',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    console.log(`  API状态码: ${apiRes.status}`);

    let apiProducts = [];
    if (apiRes.data.code === 200 || apiRes.status === 200) {
      if (apiRes.data.data?.list) {
        apiProducts = apiRes.data.data.list;
      } else if (Array.isArray(apiRes.data.data)) {
        apiProducts = apiRes.data.data;
      }
      
      console.log(`  API返回商品数: ${apiProducts.length}\n`);
    } else {
      console.error(`  ❌ API错误:`, apiRes.data.message || apiRes.data);
      return;
    }

    // ══════════════════════════════════════
    // 步骤4：对比数据库和API返回的数据
    // ══════════════════════════════════════
    console.log('🔍 [步骤4] 数据对比分析\n');
    console.log('-'.repeat(90));
    
    let apiWithImage = 0;
    let apiWithoutImage = 0;

    for (let i = 0; i < Math.min(apiProducts.length, 6); i++) {
      const apiProduct = apiProducts[i];
      const coverImage = apiProduct.cover_image;
      
      const hasImage = coverImage && 
                       typeof coverImage === 'string' && 
                       cover_image.trim() !== '' &&
                       cover_image.startsWith('/uploads/');
      
      if (hasImage) {
        apiWithImage++;
      } else {
        apiWithoutImage++;
      }

      console.log(`\n[${i+1}] ${apiProduct.displayName || apiProduct.name_zh || '未命名'}`);
      console.log(`  API返回的cover_image:`);
      console.log(`    原始值: "${coverImage}"`);
      console.log(`    类型: ${typeof coverImage}, 长度: ${coverImage ? coverImage.length : 0}`);
      console.log(`    是否有效: ${hasImage ? '✅ 有效' : '❌ 无效/空'}`);
      
      // 模拟前端 getValidCoverImage 处理
      const processedUrl = simulateGetValidCoverImage(coverImage);
      console.log(`  前端处理后:`);
      console.log(`    URL: ${processedUrl || '(null)'}`);
      
      // 测试HTTP访问
      if (processedUrl) {
        const accessible = await testHttpAccess(processedUrl);
        console.log(`    HTTP访问: ${accessible ? '✅ 成功(200)' : '❌ 失败'}`);
      }
    }

    // ══════════════════════════════════════
    // 步骤5：总结和诊断
    // ══════════════════════════════════════
    console.log('\n\n' + '═'.repeat(90));
    console.log('📋 [诊断结论]\n');
    
    console.log(`数据库状态: ${dbValidCount}/${dbProducts.length} 商品有有效图片`);
    console.log(`API返回状态: ${apiWithImage}/${apiProducts.length} 商品有有效图片`);
    
    if (apiWithImage < dbValidCount) {
      console.log(`\n⚠️  问题发现！`);
      console.log(`   数据库中有 ${dbValidCount} 个商品有图片，但API只返回了 ${apiWithImage} 个`);
      console.log(`   这说明后端控制器可能没有正确传递 cover_image 字段！`);
    } else if (apiWithImage === 0) {
      console.log(`\n❌ 严重问题！`);
      console.log(`   API返回的所有商品的 cover_image 都是空的或无效的`);
      console.log(`   需要检查 market.controller.js 的数据处理逻辑`);
    } else {
      console.log(`\n✅ 数据一致性良好`);
      console.log(`   如果前端仍无法显示图片，问题可能在于：`);
      console.log(`   1. 浏览器缓存了旧版本的 JavaScript 代码`);
      console.log(`   2. 前端组件渲染逻辑有问题`);
      console.log(`   3. 图片URL解析错误`);
    }

  } catch (err) {
    console.error('❌ 诊断失败:', err.message);
  } finally {
    await conn.end();
  }
}

// 模拟前端的 getValidCoverImage 函数
function simulateGetValidCoverImage(raw) {
  const coverImage = raw || '';
  
  if (!coverImage || coverImage.trim() === '') return null;
  
  if (coverImage.startsWith('data:')) return null;
  
  if (coverImage.startsWith('blob:')) return null;
  
  if (coverImage.startsWith('/')) {
    return `${BASE_URL}${coverImage}`;
  }
  
  return coverImage;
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

// 当无法登录时的备用方案：直接用数据库数据模拟
async function simulateFrontendLogic(conn, dbProducts) {
  console.log('\n🔄 [备用方案] 基于数据库数据模拟前端处理流程\n');
  
  for (let i = 0; i < Math.min(dbProducts.length, 6); i++) {
    const p = dbProducts[i];
    const processedUrl = simulateGetValidCoverImage(p.cover_image);
    
    console.log(`[${i+1}] ${p.name_zh}`);
    console.log(`  DB原始值: "${p.cover_image}"`);
    console.log(`  前端处理后: ${processedUrl || '(null)'}`);
    
    if (processedUrl) {
      const accessible = await testHttpAccess(processedUrl);
      console.log(`  HTTP访问: ${accessible ? '✅ 可访问' : '❌ 失败'}`);
    }
    console.log('');
  }
}

comprehensiveDiagnose().catch(console.error);
