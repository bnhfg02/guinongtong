-- ============================================================
-- 桂农通（GuiNongTong）数据库建表 DDL
-- 数据库：guinongtong
-- 字符集：utf8mb4
-- 时区：+08:00
-- ============================================================

CREATE DATABASE IF NOT EXISTS `guinongtong`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `guinongtong`;

-- ============================================================
-- 1. 用户表
-- ============================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id`              VARCHAR(36)  NOT NULL COMMENT 'UUID',
  `username`        VARCHAR(50)  NOT NULL UNIQUE COMMENT '登录用户名',
  `password_hash`   VARCHAR(255) NOT NULL COMMENT 'bcrypt 密码哈希',
  `nickname`        VARCHAR(100) DEFAULT '' COMMENT '显示名称',
  `role`            ENUM('farmer','buyer','admin') NOT NULL DEFAULT 'farmer' COMMENT '角色',
  `language`        ENUM('zh','en','vi','th') NOT NULL DEFAULT 'zh' COMMENT '首选语言',
  `country`         VARCHAR(10)  NOT NULL DEFAULT 'CN' COMMENT '国家代码 ISO 3166-1 alpha-2',
  `phone`           VARCHAR(30)  DEFAULT NULL COMMENT '手机号',
  `email`           VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
  `avatar`          VARCHAR(500) DEFAULT '' COMMENT '头像URL',
  `status`          ENUM('active','banned') NOT NULL DEFAULT 'active',
  `city`            VARCHAR(100) DEFAULT '',
  `last_login_at`   DATETIME     DEFAULT NULL,
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_username` (`username`),
  KEY `idx_role` (`role`),
  KEY `idx_country` (`country`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- ============================================================
-- 2. 商品表
-- ============================================================
CREATE TABLE IF NOT EXISTS `products` (
  `id`               VARCHAR(36)    NOT NULL COMMENT 'UUID',
  `farmer_id`        VARCHAR(36)    NOT NULL COMMENT '发布农民ID',
  -- 四语言名称
  `name_zh`          VARCHAR(200)   NOT NULL COMMENT '中文名称',
  `name_en`          VARCHAR(200)   DEFAULT '' COMMENT '英文名称',
  `name_vi`          VARCHAR(200)   DEFAULT '' COMMENT '越南语名称',
  `name_th`          VARCHAR(200)   DEFAULT '' COMMENT '泰语名称',
  -- 四语言描述
  `description`      TEXT,
  `grade`            VARCHAR(50) DEFAULT '',
  `min_order_qty`    INT NOT NULL DEFAULT 500,
  `description_zh`   TEXT           COMMENT '中文描述',
  `description_en`   TEXT           COMMENT '英文描述',
  `description_vi`   TEXT           COMMENT '越南语描述',
  `description_th`   TEXT           COMMENT '泰语描述',
  `category`         VARCHAR(50)    NOT NULL DEFAULT '' COMMENT '分类: citrus/tropical/spice/tea/vegetable/specialty',
  `price`            DECIMAL(10,2)  NOT NULL DEFAULT 0.00 COMMENT '价格（元/单位）',
  `unit`             VARCHAR(20)    NOT NULL DEFAULT 'kg' COMMENT '计量单位',
  `stock`            DECIMAL(12,2)  NOT NULL DEFAULT 0 COMMENT '库存',
  `origin`           VARCHAR(200)   DEFAULT '' COMMENT '产地',
  `cover_image`      TEXT           DEFAULT '' COMMENT '封面图URL（支持长URL和base64数据）',
  `images`           JSON           COMMENT '图片列表（JSON数组）',
  `hs_code`          VARCHAR(20)    DEFAULT '' COMMENT '海关编码 HS Code',
  `certifications`   JSON           COMMENT '证书列表',
  `status`           ENUM('active','inactive','deleted') NOT NULL DEFAULT 'active',
  `view_count`       INT            NOT NULL DEFAULT 0,
  `created_at`       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_category` (`category`),
  KEY `idx_status` (`status`),
  KEY `idx_price` (`price`),
  FULLTEXT KEY `ft_name_zh` (`name_zh`),
  CONSTRAINT `fk_products_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='农产品表';

-- ============================================================
-- 3. 认证证书表
-- ============================================================
CREATE TABLE IF NOT EXISTS `certifications` (
  `id`           VARCHAR(36)  NOT NULL,
  `product_id`   VARCHAR(36)  NOT NULL COMMENT '关联商品',
  `farmer_id`    VARCHAR(36)  NOT NULL COMMENT '申请农民',
  `cert_type`    VARCHAR(50)  NOT NULL COMMENT '证书类型: organic/gap/haccp/export/phyto',
  `cert_no`      VARCHAR(100) DEFAULT '' COMMENT '证书编号',
  `issuer`       VARCHAR(200) DEFAULT '' COMMENT '颁发机构',
  `issued_date`  DATE         DEFAULT NULL COMMENT '颁发日期',
  `expiry_date`  DATE         DEFAULT NULL COMMENT '到期日期',
  `cert_image`   VARCHAR(500) DEFAULT '' COMMENT '证书图片URL',
  `status`       ENUM('pending','approved','rejected','expired') NOT NULL DEFAULT 'pending',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_farmer` (`farmer_id`),
  CONSTRAINT `fk_cert_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cert_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='产品认证证书表';

-- ============================================================
-- 4. 采购需求表
-- ============================================================
CREATE TABLE IF NOT EXISTS `procurement_requests` (
  `id`                  VARCHAR(36)   NOT NULL,
  `buyer_id`            VARCHAR(36)   NOT NULL COMMENT '采购商ID',
  `product_name`        VARCHAR(200)  NOT NULL COMMENT '需求产品名',
  `category`            VARCHAR(50)   DEFAULT '' COMMENT '产品分类',
  `quantity`            DECIMAL(12,2) NOT NULL COMMENT '采购数量',
  `unit`                VARCHAR(20)   NOT NULL DEFAULT 'kg',
  `target_price`        DECIMAL(10,2) DEFAULT NULL COMMENT '目标价格',
  `destination_country` VARCHAR(10)   NOT NULL COMMENT '目的地国家代码',
  `deadline`            DATE          DEFAULT NULL COMMENT '截止日期',
  `description`         TEXT          COMMENT '需求描述',
  `requirements`        TEXT          COMMENT '质量/认证要求',
  `status`              ENUM('open','matched','closed','cancelled') NOT NULL DEFAULT 'open',
  `created_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_status` (`status`),
  KEY `idx_category` (`category`),
  CONSTRAINT `fk_proc_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='采购需求表';

-- ============================================================
-- 5. 采购匹配表
-- ============================================================
CREATE TABLE IF NOT EXISTS `procurement_matches` (
  `id`             VARCHAR(36)   NOT NULL,
  `request_id`     VARCHAR(36)   NOT NULL COMMENT '采购需求ID',
  `farmer_id`      VARCHAR(36)   NOT NULL COMMENT '匹配农民ID',
  `offer_price`    DECIMAL(10,2) DEFAULT 0 COMMENT '报价',
  `offer_quantity` DECIMAL(12,2) DEFAULT 0 COMMENT '可供量',
  `message`        TEXT          COMMENT '备注',
  `status`         ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  `created_at`     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_request_farmer` (`request_id`, `farmer_id`),
  CONSTRAINT `fk_match_request` FOREIGN KEY (`request_id`) REFERENCES `procurement_requests` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_match_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='采购匹配表';

-- ============================================================
-- 6. 订单表
-- ============================================================
CREATE TABLE IF NOT EXISTS `orders` (
  `id`                  VARCHAR(36)   NOT NULL,
  `order_no`            VARCHAR(30)   NOT NULL UNIQUE COMMENT '订单号 GNTyyyymmddxxxxxx',
  `buyer_id`            VARCHAR(36)   NOT NULL COMMENT '买家ID',
  `farmer_id`           VARCHAR(36)   NOT NULL COMMENT '卖家农民ID',
  `product_id`          VARCHAR(36)   NOT NULL COMMENT '商品ID',
  `quantity`            DECIMAL(12,2) NOT NULL COMMENT '数量',
  `unit`                VARCHAR(20)   NOT NULL DEFAULT 'kg',
  `total_amount`        DECIMAL(14,2) NOT NULL COMMENT '订单总额',
  `currency`            VARCHAR(10)   NOT NULL DEFAULT 'CNY',
  `destination_country` VARCHAR(10)   DEFAULT '' COMMENT '目的地国家',
  `port_of_entry`       VARCHAR(100)  DEFAULT '' COMMENT '入境口岸',
  `shipping_address`    TEXT          COMMENT '收货地址',
  `remark`              TEXT          COMMENT '备注',
  `status`              ENUM('pending','confirmed','processing','shipped','delivered','completed','cancelled')
                        NOT NULL DEFAULT 'pending' COMMENT '订单状态',
  `created_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_order_no` (`order_no`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fk_order_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_order_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_order_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单表';

-- ============================================================
-- 7. 物流主表
-- ============================================================
CREATE TABLE IF NOT EXISTS `logistics` (
  `id`                VARCHAR(36)  NOT NULL,
  `order_id`          VARCHAR(36)  NOT NULL UNIQUE COMMENT '关联订单',
  `tracking_no`       VARCHAR(100) DEFAULT '' COMMENT '快递/货运单号',
  `carrier`           VARCHAR(100) DEFAULT '' COMMENT '承运商（凭祥XX货运公司）',
  `status`            ENUM('preparing','in_transit','customs','arrived','delivered') NOT NULL DEFAULT 'preparing',
  `departure_port`    VARCHAR(100) DEFAULT '' COMMENT '出发口岸',
  `destination_port`  VARCHAR(100) DEFAULT '' COMMENT '目的口岸',
  `estimated_arrival` DATE         DEFAULT NULL COMMENT '预计到达日期',
  `actual_arrival`    DATE         DEFAULT NULL COMMENT '实际到达日期',
  `created_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order` (`order_id`),
  KEY `idx_tracking` (`tracking_no`),
  CONSTRAINT `fk_logistics_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='物流主表';

-- ============================================================
-- 8. 物流节点表
-- ============================================================
CREATE TABLE IF NOT EXISTS `logistics_nodes` (
  `id`           VARCHAR(36)  NOT NULL,
  `logistics_id` VARCHAR(36)  NOT NULL COMMENT '关联物流记录',
  `location`     VARCHAR(200) NOT NULL COMMENT '地点',
  `status`       VARCHAR(50)  NOT NULL COMMENT '节点状态描述',
  `description`  TEXT         COMMENT '详细说明',
  `operator`     VARCHAR(100) DEFAULT '' COMMENT '操作员/机构',
  `timestamp`    DATETIME     NOT NULL COMMENT '发生时间',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_logistics` (`logistics_id`),
  KEY `idx_timestamp` (`timestamp`),
  CONSTRAINT `fk_node_logistics` FOREIGN KEY (`logistics_id`) REFERENCES `logistics` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='物流节点表';

-- ============================================================
-- 9. 溯源记录表（7阶段）
-- ============================================================
CREATE TABLE IF NOT EXISTS `trace_records` (
  `id`          VARCHAR(36)  NOT NULL,
  `product_id`  VARCHAR(36)  NOT NULL COMMENT '商品ID',
  `stage`       ENUM(
    'planting',        -- 1.种植
    'growing',         -- 2.生长管理
    'harvesting',      -- 3.采收
    'processing',      -- 4.初加工/分拣
    'packaging',       -- 5.包装
    'warehousing',     -- 6.入库
    'shipping'         -- 7.发货出口
  ) NOT NULL COMMENT '溯源阶段',
  `operator`    VARCHAR(100) DEFAULT '' COMMENT '操作人/机构',
  `location`    VARCHAR(200) DEFAULT '' COMMENT '地点',
  `description` TEXT         COMMENT '阶段描述',
  `timestamp`   DATETIME     NOT NULL COMMENT '发生时间',
  `extra_data`  JSON         COMMENT '附加数据（温度/湿度/检测结果等）',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_stage` (`stage`),
  CONSTRAINT `fk_trace_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='产品溯源记录（7阶段）';

-- ============================================================
-- 10. 询价表
-- ============================================================
CREATE TABLE IF NOT EXISTS `inquiries` (
  `id`          VARCHAR(36)  NOT NULL COMMENT '询价ID',
  `buyer_id`    VARCHAR(36)  NOT NULL COMMENT '买家ID',
  `farmer_id`   VARCHAR(36)  NOT NULL COMMENT '农民ID',
  `product_id`  VARCHAR(36)  NOT NULL COMMENT '商品ID',
  `quantity`    DECIMAL(12,2) DEFAULT NULL COMMENT '数量',
  `unit`        VARCHAR(20)  NOT NULL DEFAULT 'kg' COMMENT '单位',
  `target_price` DECIMAL(10,2) DEFAULT NULL COMMENT '目标价格',
  `message`     TEXT         DEFAULT NULL COMMENT '询价内容',
  `reply`       TEXT         DEFAULT NULL COMMENT '回复内容',
  `status`      ENUM('pending','replied','closed') NOT NULL DEFAULT 'pending' COMMENT '状态',
  `replied_at`  DATETIME     DEFAULT NULL COMMENT '回复时间',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fk_inquiry_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inquiry_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inquiry_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='询价表';

-- ============================================================
-- 11. AI 对话历史表
-- ============================================================
CREATE TABLE IF NOT EXISTS `ai_chat_history` (
  `id`         VARCHAR(36)  NOT NULL,
  `user_id`    VARCHAR(36)  DEFAULT NULL COMMENT '用户ID（NULL表示匿名）',
  `session_id` VARCHAR(50)  NOT NULL COMMENT '会话ID',
  `role`       ENUM('user','assistant','system') NOT NULL,
  `content`    TEXT         NOT NULL COMMENT '消息内容',
  `tokens`     INT          DEFAULT 0 COMMENT '消耗token数',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_session` (`session_id`),
  KEY `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI对话历史';

-- ============================================================
-- 12. 聊天会话表
-- ============================================================
CREATE TABLE IF NOT EXISTS `chats` (
  `id`                 VARCHAR(36)  NOT NULL COMMENT '聊天会话ID',
  `farmer_id`          VARCHAR(36)  NOT NULL COMMENT '农民ID',
  `buyer_id`           VARCHAR(36)  NOT NULL COMMENT '采购商ID',
  `inquiry_id`         VARCHAR(36)  DEFAULT NULL COMMENT '关联的询价ID',
  `last_message`       TEXT         DEFAULT NULL COMMENT '最后一条消息内容',
  `last_message_time`  DATETIME     DEFAULT NULL COMMENT '最后一条消息时间',
  `farmer_unread`      INT          NOT NULL DEFAULT 0 COMMENT '农民未读消息数',
  `buyer_unread`       INT          NOT NULL DEFAULT 0 COMMENT '采购商未读消息数',
  `status`             ENUM('active','closed') NOT NULL DEFAULT 'active' COMMENT '会话状态',
  `created_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_farmer_buyer` (`farmer_id`, `buyer_id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_inquiry` (`inquiry_id`),
  KEY `idx_updated` (`updated_at`),
  CONSTRAINT `fk_chat_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chat_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chat_inquiry` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='聊天会话表';

-- ============================================================
-- 13. 聊天消息表
-- ============================================================
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id`          VARCHAR(36)  NOT NULL COMMENT '消息ID',
  `chat_id`     VARCHAR(36)  NOT NULL COMMENT '关联的聊天会话ID',
  `sender_id`   VARCHAR(36)  NOT NULL COMMENT '发送者ID',
  `content`     TEXT         NOT NULL COMMENT '消息内容',
  `message_type` ENUM('text','image') NOT NULL DEFAULT 'text' COMMENT '消息类型',
  `status`      ENUM('sent','read') NOT NULL DEFAULT 'sent' COMMENT '消息状态',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_chat` (`chat_id`),
  KEY `idx_sender` (`sender_id`),
  KEY `idx_created` (`created_at`),
  CONSTRAINT `fk_message_chat` FOREIGN KEY (`chat_id`) REFERENCES `chats` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_message_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='聊天消息表';
