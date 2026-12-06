/**
 * 测试脚本：模拟农户登录并获取市场商品数据
 * 使用Node.js内置模块（无需安装依赖）
 */

const http = require('http');

const BASE_URL = 'http://localhost:3001';

function request(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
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

async function test() {
  console.log('🧪 开始测试市场商品API...\n');

  try {
    // 步骤1: 登录获取token
    console.log('📝 步骤1: 用户登录...');
    const loginRes = await request({
      hostname: 'localhost',
      port: 3001,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, JSON.stringify({ username: 'farmer_wuming', password: '123456' }));

    if (loginRes.data.code !== 200) {
      console.error('❌ 登录失败:', loginRes.data.message);
      return;
    }

    const token = loginRes.data.data.token;
    const user = loginRes.data.data.user;
    console.log(`✅ 登录成功! 用户: ${user.nickname} (${user.role})`);
    console.log(`   Token: ${token.substring(0, 50)}...\n`);

    // 步骤2: 使用token获取市场商品列表
    console.log('📦 步骤2: 获取市场商品列表...');
    const productsRes = await request({
      hostname: 'localhost',
      port: 3001,
      path: '/api/market/products?pageSize=5',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    console.log(`✅ API响应状态: ${productsRes.data.code}`);
    console.log(`   响应消息: ${productsRes.data.message}`);

    // 解析响应数据
    let products = [];
    if (productsRes.data.data && productsRes.data.data.list) {
      products = productsRes.data.data.list;
    } else if (Array.isArray(productsRes.data.data)) {
      products = productsRes.data.data;
    }

    console.log(`\n📊 获取到 ${products.length} 个商品:\n`);

    // 分析每个商品的图片情况
    let withValidImage = 0;

    for (let i = 0; i < Math.min(products.length, 8); i++) {
      const p = products[i];
      const coverImage = p.cover_image;

      const hasImage = coverImage && coverImage.trim() !== '';
      const imageType = !hasImage ? '❌ 无图片' :
                        coverImage.startsWith('/uploads/') ? '✅ 本地路径' :
                        coverImage.startsWith('http') ? '✅ 完整URL' :
                        '⚠️ 其他格式';

      if (hasImage && (coverImage.startsWith('/uploads/') || coverImage.startsWith('http'))) {
        withValidImage++;
      }

      console.log(`[${i + 1}] ${p.displayName || p.name_zh || '未命名'}`);
      console.log(`    状态: ${p.status}`);
      console.log(`    图片: ${imageType} (${coverImage ? coverImage.length : 0}字符)`);
      if (hasImage) {
        console.log(`    路径: ${coverImage}`);
        console.log(`    完整URL: ${coverImage.startsWith('/') ? `${BASE_URL}${coverImage}` : coverImage}`);
      }
      console.log('');
    }

    // 统计
    console.log('═'.repeat(60));
    console.log('📈 统计结果:');
    console.log(`   总商品数: ${products.length}`);
    console.log(`   有效图片商品: ${withValidImage}`);
    console.log(`   无图片商品: ${products.length - withValidImage}`);
    console.log('═'.repeat(60));

    // 步骤3: 测试访问第一个有效图片
    if (withValidImage > 0) {
      const firstWithImage = products.find(p =>
        p.cover_image &&
        (p.cover_image.startsWith('/uploads/') || p.cover_image.startsWith('http'))
      );

      if (firstWithImage) {
        const imageUrl = firstWithImage.cover_image.startsWith('/')
          ? `${BASE_URL}${firstWithImage.cover_image}`
          : firstWithImage.cover_image;

        console.log(`\n🖼️  步骤3: 测试访问图片...`);
        console.log(`   URL: ${imageUrl}`);

        try {
          const urlObj = new URL(imageUrl);
          const imgRes = await request({
            hostname: urlObj.hostname,
            port: urlObj.port || 80,
            path: urlObj.pathname + urlObj.search,
            method: 'HEAD'
          });
          console.log(`   ✅ 图片可访问! 状态码: ${imgRes.status}`);
        } catch (imgErr) {
          console.error(`   ❌ 图片无法访问:`, imgErr.message);
        }
      }
    }

    console.log('\n✅ 测试完成!');

  } catch (err) {
    console.error('❌ 测试失败:', err.message);
  }
}

test();
