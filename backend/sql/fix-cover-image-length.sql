-- ============================================================
-- 修复 cover_image 字段长度不足问题
-- 
-- 问题：VARCHAR(500) 无法存储完整的图片URL或base64数据
-- 错误：Data too long for column 'cover_image' at row 1
-- 解决：修改为 TEXT 类型（最大 65535 字符）
--
-- 执行方式：
--   mysql -u root -p guinongtong < fix-cover-image-length.sql
-- 或在 MySQL 客户端中直接运行此文件
-- ============================================================

-- 1. 检查当前字段状态
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    CHARACTER_MAXIMUM_LENGTH AS max_length,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'products' 
  AND COLUMN_NAME = 'cover_image';

-- 2. 修改字段类型为 TEXT（支持最长 65535 字符）
ALTER TABLE products 
MODIFY COLUMN cover_image TEXT 
DEFAULT '' 
COMMENT '封面图URL（支持长URL和base64数据）';

-- 3. 验证修改结果
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    CASE 
        WHEN CHARACTER_MAXIMUM_LENGTH IS NULL THEN '65535 (TEXT max)'
        ELSE CAST(CHARACTER_MAXIMUM_LENGTH AS CHAR)
    END AS max_length,
    COLUMN_COMMENT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'products' 
  AND COLUMN_NAME = 'cover_image';

-- 4. 测试插入长字符串（可选）
-- INSERT INTO products (id, farmer_id, name_zh, category, price, stock, unit, status, cover_image, created_at, updated_at)
-- VALUES ('test-long-url', 'test-user', '测试商品', '测试', 10.00, 100, 'kg', 'active', REPEAT('x', 5000), NOW(), NOW());

-- SELECT LENGTH(cover_image) AS url_length FROM products WHERE id = 'test-long-url';

-- DELETE FROM products WHERE id = 'test-long-url';

-- ============================================================
-- ✅ 修复完成！
-- 提示：
--   1. 如果后端服务正在运行，请重启以使更改生效
--   2. 现在可以正常发布带图片的商品了
-- ============================================================
