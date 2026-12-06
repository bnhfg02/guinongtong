-- 添加 min_order_qty 字段到 products 表
ALTER TABLE `products`
  ADD COLUMN `min_order_qty` INT NOT NULL DEFAULT 500 COMMENT '最小起订量（kg）'
  AFTER `stock`;
