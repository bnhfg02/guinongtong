'use strict';

const { client, MODEL_ID } = require('../config/ai');

// ─── 广西农产品知识库 ──────────────────────────────────────────────────────────
const GUANGXI_PRODUCTS_KNOWLEDGE = `
## 广西特色农产品知识库

### 沃柑（砂糖橘变种）
- 产地：广西南宁武鸣区、桂林、柳州
- 特点：皮薄多汁、甜度高（糖度12-16°Brix）、外皮橙红、易剥皮
- 上市期：每年12月至次年4月
- 出口情况：主要出口越南、泰国、马来西亚，年出口量超20万吨
- HS编码：0805.20（柑橘类水果）
- 质量等级：特级（≥130g）、一级（100-130g）、二级（80-100g）

### 八角（大料）
- 产地：广西玉林、防城港、钦州（全国产量占90%以上）
- 特点：香气浓郁，茴香脑含量高达80%以上
- 用途：香料、药用、提取茴香脑（工业原料）
- HS编码：0909.10
- 出口市场：东南亚、欧洲、中东

### 罗汉果
- 产地：广西桂林永福县、龙胜（原产地）
- 特点：甜度是蔗糖的300倍，零热量，适合糖尿病患者
- 产品形态：鲜果、干果、罗汉果甜苷（提取物）
- HS编码：0813.40（干果）/ 2106.90（提取物）
- 主要出口：美国、日本、欧盟（功能性食品市场）

### 芒果
- 产地：广西百色（全国第一大芒果产区）
- 主要品种：台农1号、金煌、贵妃、桂热芒10号
- 上市期：5月-8月
- HS编码：0804.50
- 出口市场：越南、泰国、俄罗斯

### 六堡茶
- 产地：广西梧州苍梧县六堡镇
- 特点：后发酵黑茶，越陈越香，具有降脂解腻功效
- 历史：有1500年历史，是古代海上丝绸之路重要商品
- HS编码：0902.40（其他茶）
- 主要市场：东南亚华人社区（马来西亚、新加坡为主）

### 沙田柚
- 产地：广西容县（沙田柚原产地）、玉林
- 特点：果大皮厚，果肉晶莹，汁多甜蜜
- 上市期：10月-12月
- HS编码：0805.40
- 出口市场：东南亚、香港、澳门
`;

// ─── 东盟关税政策知识库 ────────────────────────────────────────────────────────
const ASEAN_TARIFF_KNOWLEDGE = `
## 中国-东盟自由贸易区（CAFTA）关税政策

### 框架概述
- 中国-东盟自贸区（CAFTA）于2010年1月1日正式建立
- 90%以上商品实现零关税
- 广西作为中国面向东盟的门户，享有地理优势

### 主要出口目的地关税

#### 越南
- 鲜果（沃柑/芒果）：0%（CAFTA框架下）
- 干果/加工品：0-5%
- 茶叶：0%
- 香料（八角）：0%
- 特别关注：越南对部分农产品有季节性配额限制

#### 泰国
- 鲜果：0-3%
- 热带水果互免关税协议
- 加工食品：5-10%
- 香料：0%

#### 马来西亚
- 大部分农产品：0%
- 特殊商品需申请原产地证书（Form E）

#### 印度尼西亚
- 水果：0-5%
- 部分商品需进口许可证

#### 菲律宾
- 水果：0-5%
- 加工品：0-10%

### 原产地证书
- 需申请 FORM E（中国-东盟自贸区原产地证书）
- 申请机构：各地商务局、中国贸促会
- 有效期：1年

### 检验检疫要求
- 植物检疫证书（Phytosanitary Certificate）必需
- 食品安全证书（部分国家要求）
- 重金属检测报告
`;

// ─── 口岸信息知识库 ────────────────────────────────────────────────────────────
const PORT_KNOWLEDGE = `
## 广西主要对东盟口岸信息

### 凭祥友谊关口岸
- 位置：广西崇左市凭祥市
- 类型：公路口岸（最大陆路口岸）
- 对接：越南同登口岸
- 开放时间：7:00-22:00（货运）
- 特点：广西最大的对越陆路货运口岸，年货运量超千亿元
- 主要货物：水果、电子产品、机械设备
- 联系：凭祥海关 0771-8526XXX

### 东兴口岸
- 位置：广西防城港市东兴市
- 类型：公路口岸
- 对接：越南芒街口岸
- 开放时间：8:00-22:00
- 特点：中越边境最繁忙口岸之一，以边贸为主
- 主要货物：农产品、轻工业品

### 水口口岸
- 位置：广西崇左市龙州县
- 对接：越南茶岭口岸
- 特点：广西对越南第三大陆路口岸

### 北海港（钦州港）
- 类型：海港
- 开通航线：越南海防、泰国曼谷、新加坡、马来西亚
- 特点：西部陆海新通道的重要节点

### 通关流程
1. 报关申报（提前24小时电子申报）
2. 查验放行（一般货物1-2个工作日）
3. 植检证书验核
4. 缴纳相关费用
5. 货物放行
`;

// ─── 平台操作引导 ──────────────────────────────────────────────────────────────
const PLATFORM_GUIDE = `
## 桂农通平台操作指南

### 农民用户功能
- **发布商品**：进入"我的商品"→"发布新品"，填写产品信息、价格、库存
- **查看订单**：在"订单管理"中查看采购商的订单
- **物流跟踪**：在订单详情中查看实时物流状态
- **AI助手**：随时向我提问农业、贸易相关问题

### 采购商功能
- **浏览商品**：在商品列表按分类、产地筛选
- **发布采购需求**：在"采购大厅"发布需求，等待农民匹配
- **下订单**：直接在商品页面下单，支持在线议价
- **物流跟踪**：实时追踪货物位置

### 多语言支持
- 平台支持中文（zh）、英文（en）、越南语（vi）、泰语（th）
- 在设置中切换语言
`;

/**
 * 构建系统提示词
 * @param {string} language - 用户语言 zh/en/vi/th
 * @param {string} userRole - 用户角色 farmer/buyer/visitor
 * @param {string} pageContext - 当前页面上下文
 * @returns {string}
 */
function buildSystemPrompt(language = 'zh', userRole = 'visitor', pageContext = '') {
  const langMap = {
    zh: '中文',
    en: 'English',
    vi: 'Tiếng Việt',
    th: 'ภาษาไทย',
  };

  const roleMap = {
    farmer: language === 'zh' ? '农民/农产品供应商' : 'Farmer/Agricultural Supplier',
    buyer: language === 'zh' ? '采购商/进口商' : 'Buyer/Importer',
    visitor: language === 'zh' ? '访客' : 'Visitor',
  };

  const systemPrompt = `你是"桂农通"平台的智能助手小桂，专注于帮助广西农产品出口东盟。

## 你的身份
- 名字：小桂（Xiao Gui）
- 平台：桂农通（GuiNongTong）—— 广西农产品东盟贸易平台
- 当前用户角色：${roleMap[userRole] || roleMap.visitor}
- 响应语言：请使用${langMap[language] || '中文'}回答
${pageContext ? `- 当前页面：${pageContext}` : ''}

## 你的专业能力
1. 广西特色农产品知识（品种、产地、季节、质量标准）
2. 中国-东盟自贸区（CAFTA）关税政策
3. 出口通关流程和口岸信息
4. 农产品定价建议和市场行情
5. 桂农通平台操作指引
6. 多语言农产品贸易沟通

## 知识库

${GUANGXI_PRODUCTS_KNOWLEDGE}

${ASEAN_TARIFF_KNOWLEDGE}

${PORT_KNOWLEDGE}

${PLATFORM_GUIDE}

## 回答原则
- 简洁专业，重点突出
- 涉及价格时给出合理区间而非精确数字
- 法律/检疫等重要事项提醒用户咨询专业机构
- 不了解的信息诚实告知，不编造数据
- 根据用户角色（农民/采购商）提供针对性建议`;

  return systemPrompt;
}

/**
 * SSE 流式对话处理函数
 * @param {object} req - Express Request
 * @param {object} res - Express Response
 */
async function streamChat(req, res) {
  const { messages = [], language = 'zh', userRole = 'visitor', pageContext = '' } = req.body;

  if (!messages || messages.length === 0) {
    return res.status(400).json({ code: 400, message: '消息不能为空' });
  }

  if (!process.env.ARK_API_KEY || !process.env.ARK_MODEL_ID) {
    return res.status(503).json({ code: 503, message: '未配置 AI 服务' });
  }

  // 设置 SSE 响应头
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // 关闭 Nginx 缓冲
  res.flushHeaders();

  const systemPrompt = buildSystemPrompt(language, userRole, pageContext);

  const allMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.filter(m => m.role && m.content),
  ];

  try {
    const stream = await client.chat.completions.create({
      model: MODEL_ID,
      messages: allMessages,
      stream: true,
      max_tokens: 2048,
      temperature: 0.7,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        // SSE 格式：data: <json>\n\n
        res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
      }
    }

    // 发送结束标志
    res.write(`data: [DONE]\n\n`);
    res.end();
  } catch (err) {
    console.error('[AI streamChat Error]', err);
    const errMsg = err.status === 401
      ? '豆包 API Key 无效，请在 .env 中配置正确的 ARK_API_KEY'
      : `AI 服务异常: ${err.message}`;
    res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
    res.end();
  }
}

/**
 * 生成宣传物料（非流式）
 * @param {string} productName - 产品名称
 * @param {string} targetLang - 目标语言
 * @param {string} style - 文案风格 formal/casual/promotional
 * @returns {Promise<object>}
 */
async function generateMaterial(productName, targetLang = 'vi', style = 'promotional') {
  const styleMap = {
    formal: '正式商务风格',
    casual: '亲切自然风格',
    promotional: '营销推广风格，突出卖点',
  };

  const langMap = {
    zh: '中文',
    en: '英文',
    vi: '越南语',
    th: '泰语',
  };

  const prompt = `请为广西农产品"${productName}"生成一段${styleMap[style] || '营销推广'}的宣传文案。
目标市场语言：${langMap[targetLang] || '越南语'}
要求：
1. 突出产品的原产地（广西）和品质特点
2. 适合在东南亚市场推广
3. 长度约150-200字
4. 包含一句朗朗上口的宣传口号

请返回JSON格式：
{
  "slogan": "宣传口号",
  "description": "详细文案",
  "keywords": ["关键词1", "关键词2", "关键词3"]
}`;

  const response = await client.chat.completions.create({
    model: MODEL_ID,
    messages: [
      { role: 'system', content: buildSystemPrompt(targetLang, 'visitor') },
      { role: 'user', content: prompt },
    ],
    max_tokens: 1024,
    temperature: 0.8,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content || '{}';
  try {
    return JSON.parse(content);
  } catch {
    return { slogan: '', description: content, keywords: [] };
  }
}

/**
 * 多语言翻译
 * @param {string} text - 原文
 * @param {string} fromLang - 源语言
 * @param {string} toLang - 目标语言
 * @returns {Promise<string>}
 */
async function translate(text, fromLang = 'zh', toLang = 'vi') {
  const langNames = { zh: '中文', en: '英文', vi: '越南语', th: '泰语' };

  const response = await client.chat.completions.create({
    model: MODEL_ID,
    messages: [
      {
        role: 'system',
        content: `你是专业的农产品贸易翻译，擅长${langNames[fromLang]}和${langNames[toLang]}互译。翻译时保留专业术语，风格自然流畅。只返回译文，不要解释。`,
      },
      {
        role: 'user',
        content: `请将以下${langNames[fromLang]}翻译成${langNames[toLang]}：\n\n${text}`,
      },
    ],
    max_tokens: 2048,
    temperature: 0.3,
  });

  return response.choices[0]?.message?.content?.trim() || '';
}

/**
 * 价格建议
 * @param {string} productName - 产品名称
 * @param {string} targetMarket - 目标市场（越南/泰国/马来西亚）
 * @param {number} costPrice - 成本价（元/斤）
 * @returns {Promise<object>}
 */
async function priceSuggest(productName, targetMarket, costPrice) {
  const prompt = `请为广西${productName}出口${targetMarket}市场提供定价建议。
成本价参考：约 ${costPrice} 元/斤

请从以下角度分析：
1. 当前市场行情参考
2. 建议出口价格区间（人民币/元，折合目标货币）
3. 影响价格的关键因素
4. 定价策略建议

返回JSON格式：
{
  "suggestedPriceMin": 最低建议价（元/斤）,
  "suggestedPriceMax": 最高建议价（元/斤）,
  "currency": "CNY",
  "factors": ["影响因素1", "影响因素2"],
  "strategy": "定价策略说明",
  "marketInsight": "市场洞察"
}`;

  const response = await client.chat.completions.create({
    model: MODEL_ID,
    messages: [
      { role: 'system', content: buildSystemPrompt('zh', 'farmer') },
      { role: 'user', content: prompt },
    ],
    max_tokens: 1024,
    temperature: 0.5,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content || '{}';
  try {
    return JSON.parse(content);
  } catch {
    return { strategy: content };
  }
}

module.exports = { buildSystemPrompt, streamChat, generateMaterial, translate, priceSuggest };
