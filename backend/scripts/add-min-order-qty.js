require('dotenv').config()
const mysql = require('mysql2/promise')
const fs = require('fs')
const path = require('path')

async function addMinOrderQtyField() {
  console.log('正在添加 min_order_qty 字段到 products 表...')
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'guinongtong',
      charset: 'utf8mb4',
    })

    // 检查字段是否已存在
    const [columns] = await connection.execute(
      "SHOW COLUMNS FROM `products` LIKE 'min_order_qty'"
    )
    
    if (columns.length > 0) {
      console.log('✅ min_order_qty 字段已存在，无需添加')
      await connection.end()
      return
    }

    // 执行ALTER TABLE语句
    const sqlPath = path.join(__dirname, '..', 'sql', 'add_min_order_qty.sql')
    const sql = fs.readFileSync(sqlPath, 'utf-8')
    
    await connection.execute(sql)
    console.log('✅ min_order_qty 字段添加成功！')
    
    // 验证字段是否添加成功
    const [newColumns] = await connection.execute(
      "SHOW COLUMNS FROM `products` LIKE 'min_order_qty'"
    )
    
    if (newColumns.length > 0) {
      console.log('✅ 验证成功：', newColumns[0])
    }
    
    await connection.end()
  } catch (error) {
    console.error('❌ 添加字段失败:', error.message)
    process.exit(1)
  }
}

addMinOrderQtyField()
