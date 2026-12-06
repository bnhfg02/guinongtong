/**
 * 调试脚本：完整追踪农产品市场图片加载流程
 * 模拟前端请求 → 检查API响应 → 验证URL解析 → 测试HTTP访问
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

async function debugImageFlow() {
  console.log('═'.repeat(80));
  console.log('🔍 农产品市场图片加载问题 - 完整调试报告');
  console.log('═'.repeat(80) + '\n');

  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  try {
    // ══════════════════════════════════════
    // 步骤1：获取农户李大勇的用户信息
    // ══════════════════════════════════════
    console.log('📋 [步骤1] 查找农户用户...\n');
    
    const [users] = await conn.execute(`
      SELECT id, username, nickname, role, status 
      FROM users 
      WHERE role = 'farmer' AND status = 'active'
      LIMIT 5
    `);

    if (users.length === 0) {
      console.error('❌ 没有找到活跃的农户用户');
      return;
    }

    const farmerUser = users[0]; // 使用第一个农户账号
    console.log(`✅ 找到农户: ${farmerUser.nickname} (${farmerUser.username})`);
    console.log(`   ID: ${farmerUser.id}\n`);

    // ══════════════════════════════════════
    // 步骤2：模拟登录获取token
    // ══════════════════════════════════════
    console.log('🔑 [步骤2] 模拟登录...\n');
    
    const loginRes = await httpRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, JSON.stringify({ username: farmerUser.username, password: '123456' }));

    if (loginRes.data.code !== 200) {
      console.error(`❌ 登录失败: ${loginRes.data.message}`);
      console.log('\n⚠️ 尝试其他密码或跳过登录测试...\n');
      
      // 直接查询数据库来模拟API返回
      await testWithDirectDBQuery(conn);
      return;
    }

    const token = loginRes.data.data.token;
    console.log(`✅ 登录成功! Token: ${token.substring(0, 50)}...\n`);

    // ══════════════════════════════════════
    // 步骤3：使用token请求市场商品列表
    // ══════════════════════════════════════
    console.log('📦 [步骤3] 请求市场商品列表 API...\n');
    
    const productsRes = await httpRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/api/market/products?pageSize=10',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    console.log(`✅ API响应状态: ${productsRes.data.code}`);
    console.log(`   响应消息: ${productsRes.data.message}`);

    // 解析商品列表
    let products = [];
    if (productsRes.data.data && productsRes.data.data.list) {
      products = productsRes.data.data.list;
    } else if (Array.isArray(productsRes.data.data)) {
      products = productsRes.data.data;
    }

    console.log(`   商品数量: ${products.length}\n`);

    // ══════════════════════════════════════
    // 步骤4：详细分析每个商品的图片情况
    // ══════════════════════════════════════
    console.log('🖼️  [步骤4] 分析商品图片数据:\n');
    console.log('-'.repeat(80));

    for (let i = 0; i < Math.min(products.length, 8); i++) {
      const p = products[i];
      const rawCoverImage = p.cover_image; // API返回的原始值
      
      console.log(`\n[${i + 1}] ${p.displayName || p.name_zh || '未命名'}`);
      console.log(`    状态: ${p.status} | 价格: ¥${p.price} | 分类: ${p.category}`);
      console.log(`    ────────────────────────────────`);
      console.log(`    [API返回] cover_image 原始值:`);
      console.log(`             "${rawCoverImage}"`);
      console.log(`             类型: ${typeof rawCoverImage}, 长度: ${rawCoverImage ? rawCoverImage.length : 0}`);

      // 模拟前端的 getValidCoverImage 函数逻辑
      const processedUrl = simulateGetValidCoverImage(rawCoverImage);
      console.log(`\n    [前端处理后] URL:`);
      console.log(`             "${processedUrl}"`);
      
      if (!processedUrl) {
        console.log(`             ⚠️ 结果为 NULL → 会显示 fallback 图标`);
      } else {
        console.log(`             ✅ 有效URL → 应该加载图片`);
        
        // 测试HTTP访问
        console.log(`\n    [HTTP测试] 访问图片...`);
        try {
          const imgTest = await testHttpAccess(processedUrl);
          if (imgTest.accessible) {
            console.log(`             ✅ 可访问! 状态码: ${imgTest.status}, 大小: ${imgTest.size}`);
          } else {
            console.log(`             ❌ 无法访问! 错误: ${imgTest.error}`);
          }
        } catch (e) {
          console.log(`             ❌ 测试失败: ${e.message}`);
        }
      }
    }

    console.log('\n' + '-'.repeat(80));
    
    // ══════════════════════════════════════
    // 步骤5：总结和诊断建议
    // ══════════════════════════════════════
    console.log('\n\n💡 [诊断结论]\n');
    
    const withValidImages = products.filter(p => {
      const url = simulateGetValidCoverImage(p.cover_image);
      return url && url.trim() !== '';
    }).length;

    console.log(`总商品数: ${products.length}`);
    console.log(`有有效图片: ${withValidImages}`);
    console.log(`无图片/null: ${products.length - withValidImages}\n`);

    if (withValidImages > 0) {
      console.log('✅ 如果前端仍无法显示图片，可能的原因:');
      console.log('   1. CORS跨域问题 - 后端未正确配置CORS头');
      console.log('   2. 前端代码错误 - OptimizedProductImage组件异常');
      console.log('   3. 浏览器缓存 - 清除缓存后重试');
      console.log('   4. 网络拦截 - 浏览器扩展或防火墙阻止');
    }

  } catch (err) {
    console.error('❌ 调试失败:', err.message);
    console.error(err.stack);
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
  
  // 解析并补全基础路径
  if (coverImage.startsWith('/')) {
    return `${BASE_URL}${coverImage}`;
  }
  
  return coverImage;
}

// 测试HTTP访问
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
        resolve({
          accessible: res.statusCode === 200,
          status: res.statusCode,
          size: res.headers['content-length'] ? `${(parseInt(res.headers['content-length']) / 1024).toFixed(1)} KB` : '未知',
          error: null
        });
      });

      req.on('error', (e) => resolve({ accessible: false, status: 0, size: '0', error: e.message }));
      req.on('timeout', () => { req.destroy(); resolve({ accessible: false, status: 0, size: '0', error: '超时' }); });
      req.end();
    } catch (e) {
      resolve({ accessible: false, status: 0, size: '0', error: e.message });
    }
  });
}

// 如果登录失败，直接查询数据库测试
async function testWithDirectDBQuery(conn) {
  console.log('\n🔄 [备用方案] 直接查询数据库测试...\n');
  
  const [products] = await conn.execute(`
    SELECT id, name_zh, category, price, status, cover_image
    FROM products 
    WHERE status = 'active'
    ORDER BY created_at DESC
    LIMIT 8
  `);

  console.log(`从数据库获取到 ${products.length} 个活跃商品:\n`);

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const processedUrl = simulateGetValidCoverImage(p.cover_image);
    
    console.log(`[${i + 1}] ${p.name_zh || '未命名'} (${p.category})`);
    console.log(`    原始cover_image: "${p.cover_image}"`);
    console.log(`    处理后URL: "${processedUrl || '(null)'}"`);
    
    if (processedUrl) {
      const imgTest = await testHttpAccess(processedUrl);
      console.log(`    HTTP访问: ${imgTest.accessible ? '✅ 成功' : '❌ 失败'} (${imgTest.status})`);
    }
    console.log('');
  }
}

debugImageFlow().catch(console.error);
