-- 添加 description 字段到 products 表
ALTER TABLE `products`
  ADD COLUMN `description` TEXT NULL COMMENT '用户输入的产品描述'
  AFTER `hs_code`;
