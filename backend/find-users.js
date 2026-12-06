const mysql = require('mysql2/promise');

async function findUsers() {
  const conn = await mysql.createConnection({
    host: 'localhost', port: 3306,
    user: 'root', password: '1234',
    database: 'guinongtong'
  });

  console.log('📋 查找系统用户...\n');

  const [users] = await conn.execute(`
    SELECT id, username, nickname, role, status
    FROM users 
    WHERE status = 'active'
    ORDER BY created_at DESC
    LIMIT 5
  `);

  for (const u of users) {
    console.log(`[${u.id.substring(0,8)}] ${u.username} (${u.nickname}) - ${u.role}`);
  }

  if (users.length === 0) {
    console.log('❌ 没有找到活跃用户');
  }

  await conn.end();
}

findUsers().catch(console.error);
