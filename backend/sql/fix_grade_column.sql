-- ══════════════════════════════════════════════════════════
--  桂农通 (GuinongTong) - 数据库Schema修复脚本
--  
--  问题：Market API查询失败 "Unknown column 'p.grade' in 'field list'"
--  原因：products 表缺少 grade 列
--  
--  执行方式：
--    mysql -u root -p guinongtong < fix_grade_column.sql
--  或在MySQL命令行中执行以下语句
-- ══════════════════════════════════════════════════════════

-- 1. 检查 grade 列是否存在（如果不存在则添加）
SET @dbname = DATABASE();
SET @tablename = 'products';
SET @columnname = 'grade';

SET @col_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_SCHEMA = @dbname 
    AND TABLE_NAME = @tablename 
    AND COLUMN_NAME = @columnname
);

-- 如果 grade 列不存在，则添加它
SET @sql = IF(@col_exists = 0,
  CONCAT('ALTER TABLE `', @tablename, '` ADD COLUMN `', @columnname, '` VARCHAR(50) DEFAULT NULL COMMENT ''商品等级（如：特级、一级、二级）'' AFTER `category`;'),
  SELECT 'Column grade already exists' AS message
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. 验证列是否已添加成功
SELECT 
  COLUMN_NAME,
  COLUMN_TYPE,
  IS_NULLABLE,
  COLUMN_DEFAULT,
  COLUMN_COMMENT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'products' 
  AND COLUMN_NAME = 'grade';

-- 3. （可选）为现有商品设置默认等级值
-- UPDATE products SET grade = '一级' WHERE grade IS NULL OR grade = '';

-- 4. 显示修复结果
SELECT '✅ Schema修复完成！grade列已添加到products表' AS result;

-- ══════════════════════════════════════════════════════════
--  修复后请重启后端服务并刷新前端页面
-- ══════════════════════════════════════════════════════════
