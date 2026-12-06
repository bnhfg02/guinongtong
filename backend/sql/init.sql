-- ============================================================
-- 桂农通（GuiNongTong）一键初始化脚本
-- 包含：建表 + 插入测试数据
-- 使用方法：在 MySQL 客户端中完整执行此文件
-- ============================================================

-- 设置字符集（重要：支持多语言）
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- ============================================================
-- 第一部分：建表（来自 schema.sql）
-- ============================================================

CREATE DATABASE IF NOT EXISTS `guinongtong`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `guinongtong`;

-- 用户表
DROP TABLE IF EXISTS `ai_chat_history`;
DROP TABLE IF EXISTS `trace_records`;
DROP TABLE IF EXISTS `logistics_nodes`;
DROP TABLE IF EXISTS `logistics`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `inquiries`;
DROP TABLE IF EXISTS `procurement_matches`;
DROP TABLE IF EXISTS `procurement_requests`;
DROP TABLE IF EXISTS `certifications`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id`              VARCHAR(36)  NOT NULL,
  `username`        VARCHAR(50)  NOT NULL UNIQUE,
  `password_hash`   VARCHAR(255) NOT NULL,
  `nickname`        VARCHAR(100) DEFAULT '',
  `role`            ENUM('farmer','buyer','admin') NOT NULL DEFAULT 'farmer',
  `language`        ENUM('zh','en','vi','th') NOT NULL DEFAULT 'zh',
  `country`         VARCHAR(10)  NOT NULL DEFAULT 'CN',
  `phone`           VARCHAR(30)  DEFAULT NULL,
  `email`           VARCHAR(100) DEFAULT NULL,
  `avatar`          VARCHAR(500) DEFAULT '',
  `status`          ENUM('active','banned') NOT NULL DEFAULT 'active',
  `last_login_at`   DATETIME     DEFAULT NULL,
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_username` (`username`),
  KEY `idx_role` (`role`),
  KEY `idx_country` (`country`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 商品表
CREATE TABLE `products` (
  `id`               VARCHAR(36)    NOT NULL,
  `farmer_id`        VARCHAR(36)    NOT NULL,
  `name_zh`          VARCHAR(200)   NOT NULL,
  `name_en`          VARCHAR(200)   DEFAULT '',
  `name_vi`          VARCHAR(200)   DEFAULT '',
  `name_th`          VARCHAR(200)   DEFAULT '',
  `description_zh`   TEXT,
  `description_en`   TEXT,
  `description_vi`   TEXT,
  `description_th`   TEXT,
  `category`         VARCHAR(50)    NOT NULL DEFAULT '',
  `price`            DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  `unit`             VARCHAR(20)    NOT NULL DEFAULT 'kg',
  `stock`            DECIMAL(12,2)  NOT NULL DEFAULT 0,
  `origin`           VARCHAR(200)   DEFAULT '',
  `cover_image`      VARCHAR(500)   DEFAULT '',
  `images`           JSON,
  `hs_code`          VARCHAR(20)    DEFAULT '',
  `certifications`   JSON,
  `status`           ENUM('active','inactive','deleted') NOT NULL DEFAULT 'active',
  `view_count`       INT            NOT NULL DEFAULT 0,
  `created_at`       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_category` (`category`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 认证证书表
CREATE TABLE `certifications` (
  `id`           VARCHAR(36)  NOT NULL,
  `product_id`   VARCHAR(36)  NOT NULL,
  `farmer_id`    VARCHAR(36)  NOT NULL,
  `cert_type`    VARCHAR(50)  NOT NULL,
  `cert_no`      VARCHAR(100) DEFAULT '',
  `issuer`       VARCHAR(200) DEFAULT '',
  `issued_date`  DATE         DEFAULT NULL,
  `expiry_date`  DATE         DEFAULT NULL,
  `cert_image`   VARCHAR(500) DEFAULT '',
  `status`       ENUM('pending','approved','rejected','expired') NOT NULL DEFAULT 'pending',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 采购需求表
CREATE TABLE `procurement_requests` (
  `id`                  VARCHAR(36)   NOT NULL,
  `buyer_id`            VARCHAR(36)   NOT NULL,
  `product_name`        VARCHAR(200)  NOT NULL,
  `category`            VARCHAR(50)   DEFAULT '',
  `quantity`            DECIMAL(12,2) NOT NULL,
  `unit`                VARCHAR(20)   NOT NULL DEFAULT 'kg',
  `target_price`        DECIMAL(10,2) DEFAULT NULL,
  `destination_country` VARCHAR(10)   NOT NULL,
  `deadline`            DATE          DEFAULT NULL,
  `description`         TEXT,
  `requirements`        TEXT,
  `status`              ENUM('open','matched','closed','cancelled') NOT NULL DEFAULT 'open',
  `created_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 采购匹配表
CREATE TABLE `procurement_matches` (
  `id`             VARCHAR(36)   NOT NULL,
  `request_id`     VARCHAR(36)   NOT NULL,
  `farmer_id`      VARCHAR(36)   NOT NULL,
  `offer_price`    DECIMAL(10,2) DEFAULT 0,
  `offer_quantity` DECIMAL(12,2) DEFAULT 0,
  `message`        TEXT,
  `status`         ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  `created_at`     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_request_farmer` (`request_id`, `farmer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 订单表
CREATE TABLE `orders` (
  `id`                  VARCHAR(36)   NOT NULL,
  `order_no`            VARCHAR(30)   NOT NULL UNIQUE,
  `buyer_id`            VARCHAR(36)   NOT NULL,
  `farmer_id`           VARCHAR(36)   NOT NULL,
  `product_id`          VARCHAR(36)   NOT NULL,
  `quantity`            DECIMAL(12,2) NOT NULL,
  `unit`                VARCHAR(20)   NOT NULL DEFAULT 'kg',
  `total_amount`        DECIMAL(14,2) NOT NULL,
  `currency`            VARCHAR(10)   NOT NULL DEFAULT 'CNY',
  `destination_country` VARCHAR(10)   DEFAULT '',
  `port_of_entry`       VARCHAR(100)  DEFAULT '',
  `shipping_address`    TEXT,
  `remark`              TEXT,
  `status`              ENUM('pending','confirmed','processing','shipped','delivered','completed','cancelled')
                        NOT NULL DEFAULT 'pending',
  `created_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_order_no` (`order_no`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 询价表
CREATE TABLE `inquiries` (
  `id`           VARCHAR(36)   NOT NULL,
  `buyer_id`     VARCHAR(36)   NOT NULL,
  `farmer_id`    VARCHAR(36)   NOT NULL,
  `product_id`   VARCHAR(36)   NOT NULL,
  `quantity`     DECIMAL(12,2) DEFAULT NULL,
  `unit`         VARCHAR(20)   DEFAULT 'kg',
  `target_price` DECIMAL(10,2) DEFAULT NULL,
  `message`      TEXT,
  `reply`        TEXT,
  `status`       ENUM('pending','replied','closed') NOT NULL DEFAULT 'pending',
  `replied_at`   DATETIME      DEFAULT NULL,
  `created_at`   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 物流主表
CREATE TABLE `logistics` (
  `id`                VARCHAR(36)  NOT NULL,
  `order_id`          VARCHAR(36)  NOT NULL UNIQUE,
  `tracking_no`       VARCHAR(100) DEFAULT '',
  `carrier`           VARCHAR(100) DEFAULT '',
  `status`            ENUM('preparing','in_transit','customs','arrived','delivered') NOT NULL DEFAULT 'preparing',
  `departure_port`    VARCHAR(100) DEFAULT '',
  `destination_port`  VARCHAR(100) DEFAULT '',
  `estimated_arrival` DATE         DEFAULT NULL,
  `actual_arrival`    DATE         DEFAULT NULL,
  `created_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 物流节点表
CREATE TABLE `logistics_nodes` (
  `id`           VARCHAR(36)  NOT NULL,
  `logistics_id` VARCHAR(36)  NOT NULL,
  `location`     VARCHAR(200) NOT NULL,
  `status`       VARCHAR(50)  NOT NULL,
  `description`  TEXT,
  `operator`     VARCHAR(100) DEFAULT '',
  `timestamp`    DATETIME     NOT NULL,
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_logistics` (`logistics_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 溯源记录表
CREATE TABLE `trace_records` (
  `id`          VARCHAR(36)  NOT NULL,
  `product_id`  VARCHAR(36)  NOT NULL,
  `stage`       ENUM('planting','growing','harvesting','processing','packaging','warehousing','shipping') NOT NULL,
  `operator`    VARCHAR(100) DEFAULT '',
  `location`    VARCHAR(200) DEFAULT '',
  `description` TEXT,
  `timestamp`   DATETIME     NOT NULL,
  `extra_data`  JSON,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_stage` (`stage`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- AI 对话历史表
CREATE TABLE `ai_chat_history` (
  `id`         VARCHAR(36)  NOT NULL,
  `user_id`    VARCHAR(36)  DEFAULT NULL,
  `session_id` VARCHAR(50)  NOT NULL,
  `role`       ENUM('user','assistant','system') NOT NULL,
  `content`    TEXT         NOT NULL,
  `tokens`     INT          DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_session` (`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 聊天会话表
CREATE TABLE `chats` (
  `id`                 VARCHAR(36)  NOT NULL,
  `farmer_id`          VARCHAR(36)  NOT NULL,
  `buyer_id`           VARCHAR(36)  NOT NULL,
  `inquiry_id`         VARCHAR(36)  DEFAULT NULL,
  `last_message`       TEXT         DEFAULT NULL,
  `last_message_time`  DATETIME     DEFAULT NULL,
  `farmer_unread`      INT          NOT NULL DEFAULT 0,
  `buyer_unread`       INT          NOT NULL DEFAULT 0,
  `status`             ENUM('active','closed') NOT NULL DEFAULT 'active',
  `created_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_farmer_buyer` (`farmer_id`, `buyer_id`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_inquiry` (`inquiry_id`),
  KEY `idx_updated` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 聊天消息表
CREATE TABLE `chat_messages` (
  `id`          VARCHAR(36)  NOT NULL,
  `chat_id`     VARCHAR(36)  NOT NULL,
  `sender_id`   VARCHAR(36)  NOT NULL,
  `content`     TEXT         NOT NULL,
  `message_type` ENUM('text','image') NOT NULL DEFAULT 'text',
  `status`      ENUM('sent','read') NOT NULL DEFAULT 'sent',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_chat` (`chat_id`),
  KEY `idx_sender` (`sender_id`),
  KEY `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 第二部分：插入测试数据（来自 seed.sql）
-- 密码均为 123456
-- ============================================================

-- 1. 用户数据
INSERT INTO `users` (id, username, password_hash, nickname, role, language, country, phone, email, status) VALUES
('u-farmer-001', 'farmer_wuming', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '武鸣沃柑农 李大勇', 'farmer', 'zh', 'CN', '13771234001', 'farmer1@gnt.com', 'active'),
('u-farmer-002', 'farmer_yulin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '玉林八角农 王金山', 'farmer', 'zh', 'CN', '13771234002', 'farmer2@gnt.com', 'active'),
('u-farmer-003', 'farmer_guilin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '桂林罗汉果农 陈秀英', 'farmer', 'zh', 'CN', '13771234003', 'farmer3@gnt.com', 'active'),
('u-farmer-004', 'farmer_baise', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '百色芒果农 黄文杰', 'farmer', 'zh', 'CN', '13771234004', 'farmer4@gnt.com', 'active'),
('u-farmer-005', 'farmer_wuzhou', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '梧州六堡茶农 梁美玲', 'farmer', 'zh', 'CN', '13771234005', 'farmer5@gnt.com', 'active'),
('u-buyer-001', 'buyer_vietnam', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Nguyen Van An (越南)', 'buyer', 'vi', 'VN', '+84901234001', 'buyer_vn@example.com', 'active'),
('u-buyer-002', 'buyer_thailand', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Somchai (泰国)', 'buyer', 'th', 'TH', '+66812345001', 'buyer_th@example.com', 'active'),
('u-buyer-003', 'buyer_malaysia', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Ahmad (马来西亚)', 'buyer', 'en', 'MY', '+60123456001', 'buyer_my@example.com', 'active'),
('u-admin-001', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '系统管理员', 'admin', 'zh', 'CN', '4008001234', 'admin@gnt.com', 'active');

-- 2. 商品数据（简化版，避免多语言字符导致的问题）
INSERT INTO `products`
  (id, farmer_id, name_zh, name_en, name_vi, name_th,
   description_zh, description_en, description_vi, description_th,
   category, price, unit, stock, origin, cover_image, hs_code, status)
VALUES
('p-citrus-001', 'u-farmer-001',
 '武鸣沃柑 特级大果', 'Wuming Orah Mandarin Premium Large',
 'Quyt Orah Vu Minh Dac Biet', 'Sam Orah Wuming Premium',
 '广西南宁武鸣区原产地直发，特级沃柑，单果重130g以上，糖度14度以上',
 'Direct from Wuming District Nanning Guangxi. Premium grade Orah mandarin.',
 'Xuat xu truc tiep tu huyen Vu Minh Nam Ninh Quang Tay.',
 'Song tang teang thiab ntawm Vujing khuam Nanning Kwangsai.',
 'citrus', 4.80, 'kg', 50000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600', '0805.20', 'active'),

('p-citrus-002', 'u-farmer-001',
 '武鸣沃柑 一级果', 'Wuming Orah Mandarin Grade A',
 'Quyt Orah Loai 1', 'Sam Orah Grade A',
 '武鸣沃柑一级果，单果重100-130g，糖度12-14度',
 'Grade A Wuming Orah mandarin, 100-130g per fruit.',
 'Quyt Orah loai 1, trong luong 100-130g.',
 'Sam Orah Grade A, nqiv 100-130g.',
 'citrus', 3.60, 'kg', 80000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600', '0805.20', 'active'),

('p-citrus-003', 'u-farmer-001',
 '桂林砂糖橘', 'Guilin Sugar Mandarin',
 'Quyt Duong Que Lam', 'Sam Nom Taag Kuei Lin',
 '桂林特产砂糖橘，皮薄核少，甜如蜜糖',
 'Guilin specialty sugar mandarin, thin skin, few seeds.',
 'Quyt duoc dac san Que Lam, vo mong it hat.',
 'Sam nom taag Kuei Lin, kev mob no tsia.',
 'citrus', 3.20, 'kg', 60000, '广西桂林',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600', '0805.20', 'active'),

('p-spice-001', 'u-farmer-002',
 '玉林八角 统货', 'Yulin Star Anise Standard',
 'Hoa Hoi Ngoc Lam Thuong', 'Bo Kai Yak Lin Standard',
 '广西玉林八角，香气浓郁，茴香脑含量80%以上',
 'Yulin star anise from Guangxi, rich aroma, anethole >80%.',
 'Hoa hoi Ngoc Lam Quang Tay, huong thom dam da.',
 'Bo kai yak lin kwang si, hom pom >80%.',
 'spice', 38.00, 'kg', 80000, '广西玉林',
 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600', '0909.10', 'active'),

('p-spice-002', 'u-farmer-002',
 '防城港肉桂', 'Fangchenggang Cinnamon',
 'Que Phong Thanh Cang', 'Ab Xai Fang Cheng Gang',
 '防城港特产肉桂，桂油含量高，香味独特',
 'Fangchenggang specialty cinnamon, high cinnamon oil content.',
 'Que dac san Phong Thanh Cang, ham luong tinh dau que cao.',
 'Ab xai Fang Cheng Gang, ncej qab siab.',
 'spice', 45.00, 'kg', 15000, '广西防城港',
 'https://images.unsplash.com/photo-1551248429-40975aa4de74?w=600', '0906.11', 'active'),

('p-special-001', 'u-farmer-003',
 '桂林罗汉果 干果', 'Guilin Monk Fruit Dried',
 'Qua La Han Kho Que Lam', 'Mak Monk Fruit Kuei Lin Dried',
 '桂林永福原产地罗汉果干果，天然零热量甜味剂',
 'Guilin Yongfu origin dried monk fruit, natural zero-calorie sweetener.',
 'Qua la han kho nguyen san Vinh Phuc Que Lam.',
 'Mak monk fruit Kuei Lin, natural zero-calorie.',
 'specialty', 120.00, 'kg', 8000, '广西桂林永福县',
 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600', '0813.40', 'active'),

('p-tropical-001', 'u-farmer-004',
 '百色台农1号芒果', 'Baise Tainong No.1 Mango',
 'Xoai Dai Nong So 1 Bach Sac', 'Pov Tais Nong No.1 Bac Sic',
 '百色台农1号芒果，果肉细腻无纤维，甜度高',
 'Baise Tainong No.1 mango, fine fiber-free flesh, high sweetness.',
 'Xoai Dai Nong so 1 Bach sac, thit mit khong xo, ngot cao.',
 'Pov tais nong No.1 bac sic, nyuaj zoo siab.',
 'tropical', 6.50, 'kg', 40000, '广西百色',
 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=600', '0804.50', 'active'),

('p-tea-001', 'u-farmer-005',
 '梧州六堡茶 3年陈', 'Wuzhou Liupao Tea 3-Year Aged',
 'Tra Luc Bao Ngo Chau U 3 Nam', 'Tsa Liu Pao Wu Jou 3 Years',
 '梧州苍梧六堡茶3年陈，后发酵黑茶，越陈越香',
 'Wuzhou Liupao aged black tea, 3-year post-fermented.',
 'Tra den Luc Bao Ngo Chau u 3 nam, sau len men.',
 'Tsa liu pao wu jou 3 years, post-fermented.',
 'tea', 180.00, 'kg', 5000, '广西梧州苍梧县六堡镇',
 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600', '0902.40', 'active');

-- 3. 认证证书
INSERT INTO `certifications` (id, product_id, farmer_id, cert_type, cert_no, issuer, issued_date, expiry_date, status) VALUES
('cert-001', 'p-citrus-001', 'u-farmer-001', 'organic', 'CNCA-2023-GX-0012', '中国国家认证认可监督管理委员会', '2023-03-01', '2026-03-01', 'approved'),
('cert-002', 'p-citrus-001', 'u-farmer-001', 'gap', 'GAP-2023-NNS-0056', '广西壮族自治区农业农村厅', '2023-05-15', '2026-05-15', 'approved');

-- 4. 采购需求
INSERT INTO `procurement_requests`
  (id, buyer_id, product_name, category, quantity, unit, target_price, destination_country, deadline, description, requirements, status)
VALUES
('req-001', 'u-buyer-001', '沃柑 武鸣产 特级大果', 'citrus', 500000, 'kg', 4.50, 'VN', '2025-03-31',
 '越南河内水果批发市场，每月稳定采购沃柑500吨', '要求特级果，品质稳定', 'open'),
('req-002', 'u-buyer-002', '八角 出口级', 'spice', 20000, 'kg', 52.00, 'TH', '2025-04-30',
 '泰国曼谷香料批发商，采购广西八角20吨', '要求出口级，需要检测报告', 'open');

-- 5. 订单
INSERT INTO `orders`
  (id, order_no, buyer_id, farmer_id, product_id, quantity, unit,
   total_amount, currency, destination_country, port_of_entry, status)
VALUES
('order-001', 'GNT202401150001', 'u-buyer-001', 'u-farmer-001', 'p-citrus-001',
 50000, 'kg', 240000.00, 'CNY', 'VN', '凭祥友谊关', 'shipped'),
('order-002', 'GNT202401200002', 'u-buyer-002', 'u-farmer-002', 'p-spice-002',
 5000, 'kg', 275000.00, 'CNY', 'TH', '凭祥友谊关', 'confirmed');

-- 6. 物流信息
INSERT INTO `logistics`
  (id, order_id, tracking_no, carrier, status, departure_port, destination_port, estimated_arrival)
VALUES
('log-001', 'order-001', 'GX-VN-20240115-0001', '凭祥顺达国际货运', 'in_transit',
 '凭祥友谊关（中国）', '同登口岸（越南）', '2024-01-22');

-- 物流节点
INSERT INTO `logistics_nodes`
  (id, logistics_id, location, status, description, operator, timestamp)
VALUES
('ln-001', 'log-001', '武鸣区农产品集散中心', '已装箱', '沃柑完成分拣装箱，共200箱', '武鸣发货中心', '2024-01-15 08:00:00'),
('ln-002', 'log-001', '南宁武鸣出发', '运输中', '货车出发，前往凭祥口岸', '广西农产品物流公司', '2024-01-15 14:00:00'),
('ln-003', 'log-001', '凭祥海关申报', '报关中', '已提交海关申报', '凭祥报关行', '2024-01-16 09:30:00'),
('ln-004', 'log-001', '凭祥友谊关口岸', '口岸查验', '海关抽查通过', '凭祥海关', '2024-01-16 14:00:00'),
('ln-005', 'log-001', '越南河内配送中心', '配送中', '货物到达河内', '河内物流中心', '2024-01-20 09:00:00');

-- 7. 溯源记录（7阶段）
INSERT INTO `trace_records`
  (id, product_id, stage, operator, location, description, timestamp, extra_data)
VALUES
('tr-001', 'p-citrus-001', 'planting', '武鸣区农业技术推广站', '广西南宁武鸣区陆斡镇',
 '沃柑苗木种植，采用标准化种植技术', '2022-03-15 08:00:00',
 '{"variety": "沃柑", "plot_area": "50亩"}'),
('tr-002', 'p-citrus-001', 'growing', '李大勇（农场主）', '广西南宁武鸣区陆斡镇沃柑园',
 '生长期管理：有机肥追肥3次，统防统治病虫害2次', '2023-06-20 09:00:00',
 '{"fertilizer": "有机肥", "pesticide": "生物农药"}'),
('tr-003', 'p-citrus-001', 'harvesting', '武鸣顺发果业合作社', '广西南宁武鸣区陆斡镇',
 '采收时间：2024年1月10日，糖度检测14.2度', '2024-01-10 07:00:00',
 '{"brix": 14.2, "workers": 50}'),
('tr-004', 'p-citrus-001', 'processing', '武鸣顺发果业冷链中心', '广西南宁武鸣区农产品加工园',
 '清洗、分级、打蜡处理', '2024-01-11 08:00:00',
 '{"grading_machine": "光电分拣机"}'),
('tr-005', 'p-citrus-001', 'packaging', '武鸣顺发果业包装车间', '广西南宁武鸣区农产品加工园',
 '按出口标准包装：纸箱规格10kg/箱', '2024-01-12 09:00:00',
 '{"box_spec": "10kg/箱", "units": 5000}'),
('tr-006', 'p-citrus-001', 'warehousing', '武鸣农产品冷链仓储中心', '广西南宁武鸣区武鸣工业园',
 '入冷库保鲜存储，温度设定5度', '2024-01-13 10:00:00',
 '{"temperature": "5°C", "humidity": "92%"}'),
('tr-007', 'p-citrus-001', 'shipping', '凭祥友谊关报关行', '广西崇左凭祥友谊关口岸',
 '出口发货：完成海关申报，取得植物检疫证书', '2024-01-16 14:00:00',
 '{"customs_no": "NNGX20240115001", "port": "凭祥友谊关"}');


-- ============================================================
-- 完成！
-- ============================================================
SELECT '✅ 初始化完成！' AS result;
SELECT CONCAT('📊 用户数: ', COUNT(*)) AS info FROM users;
SELECT CONCAT('📦 商品数: ', COUNT(*)) AS info FROM products;
SELECT CONCAT('📋 订单数: ', COUNT(*)) AS info FROM orders;
