-- ============================================================
-- 桂农通（GuiNongTong）初始化测试数据
-- 执行前请先执行 schema.sql
-- 本地演示密码为 password，bcrypt hash: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- ============================================================

USE `guinongtong`;

-- ============================================================
-- 清空旧数据（保留外键约束，按依赖顺序删除）
-- ============================================================
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `ai_chat_history`;
TRUNCATE TABLE `trace_records`;
TRUNCATE TABLE `logistics_nodes`;
TRUNCATE TABLE `logistics`;
TRUNCATE TABLE `orders`;
TRUNCATE TABLE `procurement_matches`;
TRUNCATE TABLE `procurement_requests`;
TRUNCATE TABLE `certifications`;
TRUNCATE TABLE `products`;
TRUNCATE TABLE `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- 1. 用户：5个农民 + 3个采购商 + 1个管理员
-- ============================================================
INSERT INTO `users` (id, username, password_hash, nickname, role, language, country, phone, email, status) VALUES
-- 广西农民
('u-farmer-001', 'farmer_wuming',    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '武鸣沃柑农 李大勇',   'farmer', 'zh', 'CN', '13771234001', 'farmer1@gnt.com', 'active'),
('u-farmer-002', 'farmer_yulin',     '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '玉林八角农 王金山',   'farmer', 'zh', 'CN', '13771234002', 'farmer2@gnt.com', 'active'),
('u-farmer-003', 'farmer_guilin',    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '桂林罗汉果农 陈秀英', 'farmer', 'zh', 'CN', '13771234003', 'farmer3@gnt.com', 'active'),
('u-farmer-004', 'farmer_baise',     '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '百色芒果农 黄文杰',   'farmer', 'zh', 'CN', '13771234004', 'farmer4@gnt.com', 'active'),
('u-farmer-005', 'farmer_wuzhou',    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '梧州六堡茶农 梁美玲', 'farmer', 'zh', 'CN', '13771234005', 'farmer5@gnt.com', 'active'),
-- 东盟采购商
('u-buyer-001',  'buyer_vietnam',    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Nguyễn Văn An (越南河内)', 'buyer', 'vi', 'VN', '+84901234001', 'buyer_vn@example.com', 'active'),
('u-buyer-002',  'buyer_thailand',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Somchai Thongsuk (泰国曼谷)', 'buyer', 'th', 'TH', '+66812345001', 'buyer_th@example.com', 'active'),
('u-buyer-003',  'buyer_malaysia',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Ahmad bin Hassan (马来西亚KL)', 'buyer', 'en', 'MY', '+60123456001', 'buyer_my@example.com', 'active'),
('u-buyer-004',  'buyer_indonesia',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Budi Santoso (印尼雅加达)', 'buyer', 'en', 'ID', '+62811234001', 'buyer_id@example.com', 'active'),
('u-buyer-005',  'buyer_singapore',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Lee Wei Ming (新加坡)', 'buyer', 'en', 'SG', '+6591234001', 'buyer_sg@example.com', 'active'),
-- 额外农民账号（方便演示切换）
('u-farmer-006', 'farmer_chongzuo', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '崇左甘蔗农 黄大明', 'farmer', 'zh', 'CN', '13771234006', 'farmer6@gnt.com', 'active'),
('u-farmer-007', 'farmer_hechi',    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '河池核桃农 蒙小燕', 'farmer', 'zh', 'CN', '13771234007', 'farmer7@gnt.com', 'active'),
-- 管理员
('u-admin-001',  'admin',            '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '系统管理员', 'admin', 'zh', 'CN', '4008001234', 'admin@gnt.com', 'active');

-- ============================================================
-- 2. 商品：20个产品（主要是沃柑，含完整四语言）
-- ============================================================
INSERT INTO `products`
  (id, farmer_id, name_zh, name_en, name_vi, name_th,
   description_zh, description_en, description_vi, description_th,
   category, price, unit, stock, origin, cover_image, images, hs_code, status)
VALUES

-- ── 沃柑系列（10个） ─────────────────────────────────────────
('p-citrus-001', 'u-farmer-001',
 '武鸣沃柑 特级大果', 'Wuming Orah Mandarin Premium Large',
 'Quýt Orah Vũ Minh Hạng Đặc Biệt', 'ส้มโอราห์หวู่หมิงเกรดพิเศษ',
 '广西南宁武鸣区原产地直发，特级沃柑，单果重130g以上，糖度≥14°Brix，皮薄汁多，甜度高，口感细腻。通过绿色食品认证，无农药残留，适合高端礼品市场。',
 'Direct from Wuming District, Nanning, Guangxi. Premium grade Orah mandarin, single fruit ≥130g, sugar content ≥14°Brix. Thin skin, juicy, sweet and delicate. Green Food certified, no pesticide residue.',
 'Xuất xứ trực tiếp từ huyện Vũ Minh, Nam Ninh, Quảng Tây. Quýt Orah hạng đặc biệt, trọng lượng quả ≥130g, độ ngọt ≥14°Brix. Vỏ mỏng, nhiều nước, ngọt và thơm ngon.',
 'ส่งตรงจากอำเภอหวู่หมิง นครน่านหนิง กวางสี ส้มโอราห์เกรดพิเศษ น้ำหนักผล ≥130 กรัม ความหวาน ≥14°Brix เปลือกบาง น้ำมาก หวานละเอียด',
 'citrus', 4.80, 'kg', 50000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-002', 'u-farmer-001',
 '武鸣沃柑 一级果', 'Wuming Orah Mandarin Grade A',
 'Quýt Orah Vũ Minh Loại 1', 'ส้มโอราห์หวู่หมิงเกรด A',
 '武鸣沃柑一级果，单果重100-130g，糖度12-14°Brix，果形端正，色泽橙红均匀。适合超市、批发市场销售。',
 'Grade A Wuming Orah mandarin, 100-130g per fruit, 12-14°Brix. Uniform orange-red color, suitable for supermarkets.',
 'Quýt Orah Vũ Minh loại 1, trọng lượng 100-130g/quả, 12-14°Brix. Màu cam đỏ đều, phù hợp siêu thị.',
 'ส้มโอราห์หวู่หมิงเกรด A น้ำหนัก 100-130 กรัม/ลูก ความหวาน 12-14°Brix สีส้มแดงสม่ำเสมอ',
 'citrus', 3.60, 'kg', 80000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-003', 'u-farmer-001',
 '武鸣沃柑 二级果', 'Wuming Orah Mandarin Grade B',
 'Quýt Orah Vũ Minh Loại 2', 'ส้มโอราห์หวู่หมิงเกรด B',
 '武鸣沃柑二级果，单果重80-100g，适合加工及普通零售市场，性价比高。',
 'Grade B Orah mandarin, 80-100g, suitable for processing and general retail market.',
 'Quýt Orah loại 2, 80-100g/quả, phù hợp thị trường bán lẻ thông thường, giá cả hợp lý.',
 'ส้มโอราห์เกรด B น้ำหนัก 80-100 กรัม เหมาะสำหรับการแปรรูปและตลาดค้าปลีกทั่วไป',
 'citrus', 2.80, 'kg', 100000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-004', 'u-farmer-001',
 '沃柑礼品箱 10斤装', 'Orah Mandarin Gift Box 5kg',
 'Hộp Quà Quýt Orah 5kg', 'กล่องของขวัญส้มโอราห์ 5กก.',
 '精选特级沃柑10斤礼品装，精美礼盒包装，适合节日馈赠、商务礼品。产地直发，新鲜保证。',
 'Selected premium Orah mandarin, 5kg gift box packaging, ideal for holiday gifts and corporate presents.',
 'Hộp quà quýt Orah hạng đặc biệt 5kg, đóng gói sang trọng, lý tưởng cho quà tặng ngày lễ.',
 'กล่องของขวัญส้มโอราห์พรีเมียม 5 กก. บรรจุกล่องหรูหรา เหมาะสำหรับของขวัญเทศกาล',
 'citrus', 68.00, 'box', 5000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-005', 'u-farmer-001',
 '武鸣沃柑 有机认证', 'Wuming Orah Organic Certified',
 'Quýt Orah Vũ Minh Hữu Cơ', 'ส้มโอราห์หวู่หมิงออร์แกนิค',
 '有机认证武鸣沃柑，全程不施化学农药和化肥，通过中国有机产品认证（CNCA），深受健康消费者追捧。',
 'Organic certified Wuming Orah, no chemical pesticides or fertilizers. CNCA organic certified, popular among health-conscious consumers.',
 'Quýt Orah Vũ Minh hữu cơ, không dùng thuốc trừ sâu hay phân bón hóa học. Được chứng nhận hữu cơ CNCA.',
 'ส้มโอราห์ออร์แกนิค ไม่ใช้สารเคมีหรือปุ๋ยเคมี ได้รับการรับรองออร์แกนิค CNCA',
 'citrus', 7.50, 'kg', 20000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-006', 'u-farmer-001',
 '桂林砂糖橘', 'Guilin Sugar Mandarin',
 'Quýt Đường Quế Lâm', 'ส้มน้ำตาลกุ้ยหลิน',
 '桂林特产砂糖橘，皮薄核少，甜如蜜糖，是广西最受欢迎的柑橘品种之一。',
 'Guilin specialty sugar mandarin, thin skin, few seeds, sweet as honey. One of the most popular citrus in Guangxi.',
 'Quýt đường đặc sản Quế Lâm, vỏ mỏng ít hạt, ngọt như mật ong.',
 'ส้มน้ำตาลของฝากกุ้ยหลิน เปลือกบาง เมล็ดน้อย หวานเหมือนน้ำผึ้ง',
 'citrus', 3.20, 'kg', 60000, '广西桂林',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-007', 'u-farmer-001',
 '容县沙田柚', 'Rongxian Shatin Pomelo',
 'Bưởi Sa Điền Dung Huyện', 'ส้มโอซาเทียนหรงเซียน',
 '容县原产地沙田柚，果大皮厚，果肉晶莹洁白，汁多甜蜜，获国家地理标志保护产品认证。',
 'Original Rongxian Shatin pomelo, large fruit with thick skin, crystal white flesh, juicy and sweet. Nationally GI protected product.',
 'Bưởi Sa Điền nguyên sản huyện Dung, quả to vỏ dày, thịt quả trắng tinh, nhiều nước ngọt. Sản phẩm bảo hộ địa lý quốc gia.',
 'ส้มโอซาเทียนต้นตำรับหรงเซียน ผลใหญ่เปลือกหนา เนื้อขาวสะอาด น้ำมากหวาน สินค้า GI คุ้มครองระดับชาติ',
 'citrus', 8.50, 'kg', 30000, '广西玉林容县',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.40', 'active'),

('p-citrus-008', 'u-farmer-001',
 '武鸣沃柑 果汁加工级', 'Wuming Orah Juice Grade',
 'Quýt Orah Dùng Để Ép Nước', 'ส้มโอราห์เกรดคั้นน้ำ',
 '武鸣沃柑加工级，糖度高，适合榨汁、制作果汁饮料，价格实惠，大量供应。',
 'Processing grade Orah mandarin, high sugar content, suitable for juicing and beverage production, affordable price.',
 'Quýt Orah loại dùng để ép nước, độ ngọt cao, phù hợp sản xuất nước ép và đồ uống.',
 'ส้มโอราห์เกรดคั้นน้ำ ความหวานสูง เหมาะสำหรับคั้นน้ำและผลิตเครื่องดื่ม',
 'citrus', 1.80, 'kg', 200000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-009', 'u-farmer-001',
 '武鸣沃柑 出口级（越南标准）', 'Wuming Orah Export Grade Vietnam Standard',
 'Quýt Orah Tiêu Chuẩn Xuất Khẩu Việt Nam', 'ส้มโอราห์มาตรฐานส่งออกเวียดนาม',
 '专门按照越南进口标准选果分级，通过越南SPS检疫要求，含植物检疫证书，可直接通关凭祥友谊关。',
 'Graded specifically to Vietnam import standards, meets Vietnam SPS phytosanitary requirements, with phytosanitary certificate for direct clearance at Pingxiang Youyi Pass.',
 'Phân loại theo tiêu chuẩn nhập khẩu Việt Nam, đáp ứng yêu cầu kiểm dịch thực vật SPS Việt Nam, kèm giấy chứng nhận kiểm dịch.',
 'คัดเกรดตามมาตรฐานนำเข้าของเวียดนาม ผ่านข้อกำหนดกักกันพืช SPS ของเวียดนาม พร้อมใบรับรองกักกันพืช',
 'citrus', 5.20, 'kg', 100000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

('p-citrus-010', 'u-farmer-001',
 '武鸣沃柑 冷链保鲜装（出口）', 'Wuming Orah Cold Chain Export Pack',
 'Quýt Orah Đóng Gói Lạnh Xuất Khẩu', 'ส้มโอราห์บรรจุเย็นส่งออก',
 '采用冷链全程保鲜技术，从产地到口岸全程2-8°C低温保存，保质期延长至60天，适合远途出口。',
 'Full cold chain preservation technology, 2-8°C from origin to port, extended shelf life to 60 days, suitable for long-distance export.',
 'Công nghệ bảo quản lạnh toàn trình, nhiệt độ 2-8°C từ vùng trồng đến cửa khẩu, hạn sử dụng 60 ngày.',
 'เทคโนโลยีโซ่ความเย็นตลอดเส้นทาง อุณหภูมิ 2-8°C จากแหล่งผลิตถึงท่าเรือ อายุการเก็บรักษา 60 วัน',
 'citrus', 6.80, 'kg', 40000, '广西南宁武鸣区',
 'https://images.unsplash.com/photo-1547514701-42782101795e?w=600',
 '["https://images.unsplash.com/photo-1547514701-42782101795e?w=600"]',
 '0805.20', 'active'),

-- ── 八角系列（3个） ─────────────────────────────────────────
('p-spice-001', 'u-farmer-002',
 '玉林八角 统货', 'Yulin Star Anise Standard',
 'Hoa Hồi Ngọc Lâm Loại Thường', 'โป้ยกั้กยูหลินมาตรฐาน',
 '广西玉林八角，产量占全国90%以上，香气浓郁，茴香脑含量高达80%以上，统货，适合香料市场。',
 'Yulin star anise from Guangxi, accounting for >90% national output. Rich aroma, anethole content >80%. Standard grade for spice market.',
 'Hoa hồi Ngọc Lâm Quảng Tây, chiếm >90% sản lượng quốc gia. Hương thơm đậm đà, hàm lượng anethole >80%.',
 'โป้ยกั้กยูหลินจากกวางสี คิดเป็น >90% ของผลผลิตทั่วประเทศ กลิ่นหอมเข้มข้น anethole >80%',
 'spice', 38.00, 'kg', 80000, '广西玉林',
 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600',
 '["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600"]',
 '0909.10', 'active'),

('p-spice-002', 'u-farmer-002',
 '玉林八角 精选出口级', 'Yulin Star Anise Export Premium',
 'Hoa Hồi Ngọc Lâm Xuất Khẩu Cao Cấp', 'โป้ยกั้กยูหลินเกรดส่งออก',
 '精选出口级八角，颗粒饱满完整，色泽红棕均匀，去除杂质碎角，附有质量检测报告和出口认证。',
 'Export premium star anise, full and intact petals, uniform reddish-brown color, impurities removed, quality test report and export certification included.',
 'Hoa hồi xuất khẩu cao cấp, cánh đầy đặn nguyên vẹn, màu nâu đỏ đều, loại bỏ tạp chất, kèm báo cáo kiểm định chất lượng.',
 'โป้ยกั้กส่งออกพรีเมียม กลีบเต็มสมบูรณ์ สีน้ำตาลแดงสม่ำเสมอ คัดแยกสิ่งปลอมปนแล้ว พร้อมรายงานทดสอบคุณภาพ',
 'spice', 55.00, 'kg', 30000, '广西玉林',
 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600',
 '["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600"]',
 '0909.10', 'active'),

('p-spice-003', 'u-farmer-002',
 '防城港肉桂', 'Fangchenggang Cinnamon',
 'Quế Phòng Thành Cảng', 'อบเชยฝางเฉิงก่าง',
 '防城港特产肉桂，桂油含量高，香味独特，是优质香料和药材，出口东南亚市场需求旺盛。',
 'Fangchenggang specialty cinnamon, high cinnamon oil content, unique aroma, premium spice and herb, strong demand in SEA market.',
 'Quế đặc sản Phòng Thành Cảng, hàm lượng tinh dầu quế cao, hương vị độc đáo, nhu cầu xuất khẩu Đông Nam Á mạnh.',
 'อบเชยของฝากฝางเฉิงก่าง ปริมาณน้ำมันอบเชยสูง กลิ่นหอมเป็นเอกลักษณ์ ความต้องการส่งออกอาเซียนสูง',
 'spice', 45.00, 'kg', 15000, '广西防城港',
 'https://images.unsplash.com/photo-1551248429-40975aa4de74?w=600',
 '["https://images.unsplash.com/photo-1551248429-40975aa4de74?w=600"]',
 '0906.11', 'active'),

-- ── 罗汉果系列（2个） ─────────────────────────────────────────
('p-special-001', 'u-farmer-003',
 '桂林罗汉果 干果', 'Guilin Monk Fruit Dried',
 'Quả La Hán Khô Quế Lâm', 'มะขามป้อมจีนกุ้ยหลินแห้ง',
 '桂林永福原产地罗汉果干果，天然零热量甜味剂，甜度是蔗糖300倍，适合糖尿病患者，出口欧美日本市场。',
 'Guilin Yongfu origin dried monk fruit, natural zero-calorie sweetener, 300x sweeter than sugar, suitable for diabetics, exported to Europe/America/Japan.',
 'Quả la hán khô nguyên sản Vĩnh Phúc Quế Lâm, chất làm ngọt tự nhiên không calo, ngọt gấp 300 lần đường, phù hợp người tiểu đường.',
 'มะขามป้อมจีนแห้งต้นตำรับหย่งฝูกุ้ยหลิน สารให้ความหวานธรรมชาติไม่มีแคลอรี หวานกว่าน้ำตาล 300 เท่า',
 'specialty', 120.00, 'kg', 8000, '广西桂林永福县',
 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600',
 '["https://images.unsplash.com/photo-1542838132-92c53300491e?w=600"]',
 '0813.40', 'active'),

('p-special-002', 'u-farmer-003',
 '桂林罗汉果甜苷提取物 50%', 'Guilin Monk Fruit Extract 50% Mogroside',
 'Chiết Xuất La Hán 50% Mogroside', 'สารสกัดมะขามป้อมจีน 50% Mogroside',
 '桂林罗汉果甜苷提取物，Mogroside V含量50%，食品级，满足FDA、欧盟食品添加剂标准，供功能性食品企业使用。',
 'Monk fruit extract, 50% Mogroside V, food grade, meets FDA and EU food additive standards, for functional food manufacturers.',
 'Chiết xuất la hán, Mogroside V 50%, cấp thực phẩm, đáp ứng tiêu chuẩn FDA và EU, dùng cho nhà sản xuất thực phẩm chức năng.',
 'สารสกัดมะขามป้อมจีน Mogroside V 50% ระดับอาหาร ผ่านมาตรฐาน FDA และ EU',
 'specialty', 2800.00, 'kg', 500, '广西桂林',
 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600',
 '["https://images.unsplash.com/photo-1542838132-92c53300491e?w=600"]',
 '2106.90', 'active'),

-- ── 芒果系列（2个） ─────────────────────────────────────────
('p-tropical-001', 'u-farmer-004',
 '百色台农1号芒果', 'Baise Tainong No.1 Mango',
 'Xoài Đài Nông Số 1 Bách Sắc', 'มะม่วงไต้หนงหมายเลข1ไป่เซ่อ',
 '百色台农1号芒果，果肉细腻无纤维，甜度高，香气浓郁，是广西出口量最大的芒果品种。5-8月上市。',
 'Baise Tainong No.1 mango, fine fiber-free flesh, high sweetness, strong aroma. Largest export mango variety from Guangxi. Season: May-August.',
 'Xoài Đài Nông số 1 Bách Sắc, thịt mịn không xơ, ngọt cao, thơm đậm. Giống xoài xuất khẩu nhiều nhất Quảng Tây. Mùa vụ tháng 5-8.',
 'มะม่วงไต้หนงหมายเลข1ไป่เซ่อ เนื้อละเอียดไม่มีเส้นใย หวานสูง หอมเข้มข้น พันธุ์ส่งออกมากที่สุดของกวางสี ฤดูกาล พ.ค.-ส.ค.',
 'tropical', 6.50, 'kg', 40000, '广西百色',
 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=600',
 '["https://images.unsplash.com/photo-1553279768-865429fa0078?w=600"]',
 '0804.50', 'active'),

('p-tropical-002', 'u-farmer-004',
 '百色贵妃芒', 'Baise Guifei Mango',
 'Xoài Quý Phi Bách Sắc', 'มะม่วงกุ้ยเฟยไป่เซ่อ',
 '贵妃芒又称"苹果芒"，果皮红绿相间，颜值极高，果肉金黄细腻，甜中带酸，深受东南亚消费者喜爱。',
 'Guifei mango also known as Apple Mango, red-green skin, gorgeous appearance, golden fine flesh, sweet-sour taste, very popular in SEA.',
 'Xoài Quý Phi còn gọi là xoài táo, vỏ xanh đỏ đẹp mắt, thịt vàng mịn, vị ngọt chua, được người tiêu dùng Đông Nam Á yêu thích.',
 'มะม่วงกุ้ยเฟยหรือมะม่วงแอปเปิ้ล ผิวแดง-เขียว หน้าตาสวยงาม เนื้อเหลืองละเอียด รสหวานอมเปรี้ยว นิยมมากในอาเซียน',
 'tropical', 8.00, 'kg', 25000, '广西百色',
 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=600',
 '["https://images.unsplash.com/photo-1553279768-865429fa0078?w=600"]',
 '0804.50', 'active'),

-- ── 茶叶系列（2个） ─────────────────────────────────────────
('p-tea-001', 'u-farmer-005',
 '梧州六堡茶 3年陈', 'Wuzhou Liupao Tea 3-Year Aged',
 'Trà Lục Bảo Ngô Châu Ủ 3 Năm', 'ชาหลิวเปาอู่โจว บ่ม 3 ปี',
 '梧州苍梧六堡茶3年陈，后发酵黑茶，越陈越香，具有独特的槟榔香气，降脂解腻，深受马来西亚、新加坡华人社区欢迎。',
 'Wuzhou Liupao aged black tea, 3-year post-fermented, unique betel nut aroma, helps with digestion and lipid reduction. Popular among Chinese communities in Malaysia and Singapore.',
 'Trà đen Lục Bảo Ngô Châu ủ 3 năm, hậu lên men, hương trầu độc đáo, hỗ trợ tiêu hóa và giảm mỡ. Phổ biến trong cộng đồng người Hoa tại Malaysia, Singapore.',
 'ชาดำหลิวเปาอู่โจว บ่ม 3 ปี หมักหลัง กลิ่นหมากเอกลักษณ์ ช่วยย่อยและลดไขมัน ได้รับความนิยมในชุมชนจีนในมาเลเซียและสิงคโปร์',
 'tea', 180.00, 'kg', 5000, '广西梧州苍梧县六堡镇',
 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600',
 '["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600"]',
 '0902.40', 'active'),

('p-tea-002', 'u-farmer-005',
 '梧州六堡茶 10年陈老茶', 'Wuzhou Liupao Tea 10-Year Aged Vintage',
 'Trà Lục Bảo Ngô Châu Cổ 10 Năm', 'ชาหลิวเปาอู่โจว บ่ม 10 ปีวินเทจ',
 '梧州六堡茶10年老茶，历经时间沉淀，陈香显著，汤色红浓明亮，口感醇厚顺滑，是收藏和馈赠的上品。',
 'Wuzhou Liupao 10-year vintage, aged fragrance prominent, bright deep red liquor, mellow smooth taste. Premium for collection and gifting.',
 'Trà Lục Bảo Ngô Châu 10 năm tuổi, hương trầm đặc trưng, nước pha đỏ sậm sáng, vị thơm ngon mượt mà. Thượng phẩm sưu tầm và tặng quà.',
 'ชาหลิวเปาอู่โจว 10 ปีวินเทจ กลิ่นหอมอายุ น้ำชาแดงเข้มสดใส รสนุ่มละเอียด ของสะสมและของขวัญชั้นเลิศ',
 'tea', 850.00, 'kg', 800, '广西梧州苍梧县六堡镇',
 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600',
 '["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600"]',
 '0902.40', 'active');

-- ============================================================
-- 3. 认证证书
-- ============================================================
INSERT INTO `certifications` (id, product_id, farmer_id, cert_type, cert_no, issuer, issued_date, expiry_date, status) VALUES
('cert-001', 'p-citrus-001', 'u-farmer-001', 'organic',  'CNCA-2023-GX-0012', '中国国家认证认可监督管理委员会', '2023-03-01', '2026-03-01', 'approved'),
('cert-002', 'p-citrus-001', 'u-farmer-001', 'gap',      'GAP-2023-NNS-0056', '广西壮族自治区农业农村厅', '2023-05-15', '2026-05-15', 'approved'),
('cert-003', 'p-citrus-005', 'u-farmer-001', 'organic',  'CNCA-2023-GX-0013', '中国国家认证认可监督管理委员会', '2023-03-01', '2026-03-01', 'approved'),
('cert-004', 'p-spice-002',  'u-farmer-002', 'export',   'EXP-2024-GX-1024',  '广西出入境检验检疫局',           '2024-01-10', '2025-01-10', 'approved'),
('cert-005', 'p-special-002','u-farmer-003', 'haccp',    'HACCP-2023-GL-008', '中国质量认证中心（CQC）',          '2023-06-01', '2026-06-01', 'approved');

-- ============================================================
-- 4. 采购需求
-- ============================================================
INSERT INTO `procurement_requests`
  (id, buyer_id, product_name, category, quantity, unit, target_price, destination_country, deadline, description, requirements, status)
VALUES
('req-001', 'u-buyer-001',
 '沃柑 武鸣产 特级大果',
 'citrus', 500000, 'kg', 4.50, 'VN', '2025-03-31',
 '越南河内水果批发市场，每月稳定采购沃柑500吨，要求特级果，品质稳定，长期合作优先。',
 '要求：① 单果≥130g ② 糖度≥14°Brix ③ 持有植物检疫证书 ④ CAFTA原产地证书（Form E）',
 'open'),

('req-002', 'u-buyer-002',
 '八角（大料）出口级',
 'spice', 20000, 'kg', 52.00, 'TH', '2025-04-30',
 '泰国曼谷香料批发商，采购广西八角20吨，要求出口级，需要检测报告。',
 '要求重金属检测报告、农残检测报告，颗粒完整率>90%',
 'open'),

('req-003', 'u-buyer-003',
 '六堡茶 陈年老茶',
 'tea', 2000, 'kg', 200.00, 'MY', '2025-06-30',
 '马来西亚吉隆坡茶叶进口商，寻求六堡茶稳定供应商，需要3年以上陈茶，长期合作。',
 '3年以上陈茶，有产品溯源信息，提供茶叶检验证书',
 'open');

-- ============================================================
-- 5. 订单（3个示例订单）
-- ============================================================
INSERT INTO `orders`
  (id, order_no, buyer_id, farmer_id, product_id, quantity, unit,
   total_amount, currency, destination_country, port_of_entry, status)
VALUES
('order-001', 'GNT202401150001', 'u-buyer-001', 'u-farmer-001', 'p-citrus-001',
 50000, 'kg', 240000.00, 'CNY', 'VN', '凭祥友谊关', 'shipped'),

('order-002', 'GNT202401200002', 'u-buyer-002', 'u-farmer-002', 'p-spice-002',
 5000, 'kg', 275000.00, 'CNY', 'TH', '凭祥友谊关', 'confirmed'),

('order-003', 'GNT202402010003', 'u-buyer-003', 'u-farmer-005', 'p-tea-001',
 500, 'kg', 90000.00, 'CNY', 'MY', '北海港', 'processing');

-- ============================================================
-- 6. 物流信息
-- ============================================================
INSERT INTO `logistics`
  (id, order_id, tracking_no, carrier, status, departure_port, destination_port, estimated_arrival)
VALUES
('log-001', 'order-001', 'GX-VN-20240115-0001', '凭祥顺达国际货运', 'in_transit',
 '凭祥友谊关（中国）', '同登口岸（越南）', '2024-01-22');

-- 物流节点
INSERT INTO `logistics_nodes`
  (id, logistics_id, location, status, description, operator, timestamp)
VALUES
('ln-001', 'log-001', '武鸣区农产品集散中心', '已装箱', '沃柑完成分拣装箱，共200箱，净重50吨', '武鸣发货中心', '2024-01-15 08:00:00'),
('ln-002', 'log-001', '南宁武鸣出发', '运输中', '货车出发，前往凭祥口岸，车牌：桂A12345', '广西农产品物流公司', '2024-01-15 14:00:00'),
('ln-003', 'log-001', '凭祥海关申报', '报关中', '已提交海关申报，申报单号：NNGX20240115001', '凭祥报关行', '2024-01-16 09:30:00'),
('ln-004', 'log-001', '凭祥友谊关口岸', '口岸查验', '海关抽查通过，植检证书验核完成', '凭祥海关', '2024-01-16 14:00:00'),
('ln-005', 'log-001', '中越边境越方同登口岸', '越境通关', '货物通过越南同登海关，关税已缴纳（CAFTA零关税）', '越南海关Dong Dang', '2024-01-17 10:00:00'),
('ln-006', 'log-001', '越南河内配送中心', '配送中', '货物到达河内，正在分发至各零售商', '河内物流中心', '2024-01-20 09:00:00');

-- ============================================================
-- 7. 沃柑溯源记录（7阶段）
-- ============================================================
INSERT INTO `trace_records`
  (id, product_id, stage, operator, location, description, timestamp, extra_data)
VALUES
('tr-001', 'p-citrus-001', 'planting',
 '武鸣区农业技术推广站', '广西南宁武鸣区陆斡镇',
 '沃柑苗木种植，采用标准化种植技术，株行距3m×4m，施用有机基肥，建立种植档案。',
 '2022-03-15 08:00:00',
 '{"variety": "沃柑", "seedling_source": "广西柑橘研究所", "plot_area": "50亩", "altitude": "80m", "soil_type": "砖红壤"}'),

('tr-002', 'p-citrus-001', 'growing',
 '李大勇（农场主）', '广西南宁武鸣区陆斡镇沃柑园',
 '生长期管理：有机肥追肥3次，统防统治病虫害2次，疏花疏果，套袋处理。全程记录农事日志。',
 '2023-06-20 09:00:00',
 '{"fertilizer": "有机肥（豆粕+鸡粪）", "pesticide": "生物农药（苦参碱）", "irrigation": "滴灌", "bagging_rate": "95%", "inspector": "武鸣区农业局"}'),

('tr-003', 'p-citrus-001', 'harvesting',
 '武鸣顺发果业合作社', '广西南宁武鸣区陆斡镇',
 '采收时间：2024年1月10日，糖度检测14.2°Brix，达到出口标准。机械辅助采收，全程轻拿轻放。',
 '2024-01-10 07:00:00',
 '{"brix": 14.2, "harvest_method": "人工+机械辅助", "workers": 50, "daily_output": "20吨", "weather": "晴，温度15-22℃"}'),

('tr-004', 'p-citrus-001', 'processing',
 '武鸣顺发果业冷链中心', '广西南宁武鸣区农产品加工园',
 '清洗、分级、打蜡处理。按重量分特级（≥130g）、一级（100-130g）、二级（80-100g）三级分拣。',
 '2024-01-11 08:00:00',
 '{"washing": "三级清洗（清水+臭氧+漂洗）", "grading_machine": "日本三井光电分拣机", "waxing": "食品级巴西棕榈蜡", "grade_ratio": {"premium": "35%", "A": "45%", "B": "20%"}}'),

('tr-005', 'p-citrus-001', 'packaging',
 '武鸣顺发果业包装车间', '广西南宁武鸣区农产品加工园',
 '按出口标准包装：纸箱规格10kg/箱，内垫防震网格，附产品标签（含追溯二维码），外贴唛头标识。',
 '2024-01-12 09:00:00',
 '{"box_spec": "10kg/箱", "box_material": "五层瓦楞纸箱", "label": "含追溯二维码、产地、等级、日期", "units": 5000}'),

('tr-006', 'p-citrus-001', 'warehousing',
 '武鸣农产品冷链仓储中心', '广西南宁武鸣区武鸣工业园',
 '入冷库保鲜存储，温度设定5±1°C，湿度90-95%。完成出口前农残检测和重金属检测，检测结果合格。',
 '2024-01-13 10:00:00',
 '{"temperature": "5°C", "humidity": "92%", "pesticide_test": "合格（检测机构：广西出入境检验检疫局）", "heavy_metal_test": "合格", "shelf_life": "60天"}'),

('tr-007', 'p-citrus-001', 'shipping',
 '凭祥友谊关报关行', '广西崇左凭祥友谊关口岸',
 '出口发货：完成海关申报，取得植物检疫证书（编号：GXNNS20240115001）和CAFTA原产地证书（Form E），货物通关出口。',
 '2024-01-16 14:00:00',
 '{"customs_no": "NNGX20240115001", "phyto_cert": "GXNNS20240115001", "form_e": "GXFORMA20240115001", "port": "凭祥友谊关", "destination": "越南同登口岸", "carrier": "凭祥顺达国际货运"}');

-- ============================================================
-- 8. 订单2、3的物流信息（补充）
-- ============================================================
INSERT INTO `logistics`
  (id, order_id, tracking_no, carrier, status, departure_port, destination_port, estimated_arrival)
VALUES
('log-002', 'order-002', 'GX-TH-20240120-0002', '凭祥通达跨境货运', 'in_transit',
 '凭祥友谊关（中国）', '曼谷港（泰国）', '2024-02-05'),
('log-003', 'order-003', 'GX-MY-20240201-0003', '北海港海运', 'processing',
 '北海港（中国）', '巴生港（马来西亚）', '2024-02-20');

INSERT INTO `logistics_nodes`
  (id, logistics_id, location, status, description, operator, timestamp)
VALUES
-- order-002: 玉林八角 → 泰国
('ln-007', 'log-002', '玉林农产品集散中心', '已装箱', '八角完成分拣包装，共100袋，净重5吨', '玉林发货中心', '2024-01-20 08:00:00'),
('ln-008', 'log-002', '玉林出发前往凭祥', '运输中', '货车出发，前往凭祥口岸，车牌：桂B98765', '广西农产品物流公司', '2024-01-20 14:00:00'),
('ln-009', 'log-002', '凭祥海关申报', '报关中', '已提交海关申报，申报单号：NNGX20240120002', '凭祥报关行', '2024-01-21 09:00:00'),
('ln-010', 'log-002', '凭祥友谊关口岸', '口岸查验', '海关抽查通过，出口许可证验核完成', '凭祥海关', '2024-01-21 15:00:00'),
-- order-003: 梧州六堡茶 → 马来西亚
('ln-011', 'log-003', '梧州六堡茶精制厂', '已装箱', '六堡茶分装入铁罐，共100箱，净重500kg', '梧州茶叶出口公司', '2024-02-01 09:00:00'),
('ln-012', 'log-003', '梧州发往北海港', '运输中', '货车出发，前往北海港，车牌：桂H23456', '广西跨境物流公司', '2024-02-01 14:00:00'),
('ln-013', 'log-003', '北海港海关申报', '报关中', '已提交海关申报及茶叶检疫证书', '北海报关行', '2024-02-02 09:00:00');
