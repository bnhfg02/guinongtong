const fs = require('fs');
const path = require('path');

// 加载.env文件
require('dotenv').config({
  path: path.join(__dirname, '.env')
});

const { query } = require('./config/database');

async function initDatabase() {
  try {
    console.log('开始初始化数据库...');
    
    // 读取init.sql文件
    const sqlPath = path.join(__dirname, 'sql', 'init.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // 分割SQL语句
    const sqlStatements = sqlContent
      .split(';')
      .map(statement => statement.trim())
      .filter(statement => statement.length > 0);
    
    // 执行SQL语句
    for (let i = 0; i < sqlStatements.length; i++) {
      const statement = sqlStatements[i];
      try {
        await query(statement);
        console.log(`执行SQL语句 ${i + 1}/${sqlStatements.length} 成功`);
      } catch (err) {
        console.error(`执行SQL语句 ${i + 1} 失败:`, err.message);
      }
    }
    
    console.log('数据库初始化完成！');
  } catch (err) {
    console.error('初始化数据库失败:', err);
  }
}

initDatabase();