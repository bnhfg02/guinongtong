'use strict';

const { success } = require('../utils/response');

/**
 * GET /api/analytics/overview
 * 平台数据概览（演示数据）
 */
exports.overview = async (req, res, next) => {
  try {
    const data = {
      totalProducts: 286,
      activeSuppliers: 142,
      activeBuyers: 89,
      totalOrders: 1258,
      totalTradeVolume: 4820000, // 元
      monthlyGrowth: 12.5, // %
      topProducts: [
        { name: '武鸣沃柑', category: 'citrus', sales: 8500, unit: '吨', revenue: 5100000 },
        { name: '玉林八角', category: 'spice', sales: 320, unit: '吨', revenue: 1280000 },
        { name: '桂林罗汉果', category: 'specialty', sales: 95, unit: '吨', revenue: 950000 },
        { name: '百色芒果', category: 'tropical', sales: 1200, unit: '吨', revenue: 720000 },
        { name: '梧州六堡茶', category: 'tea', sales: 45, unit: '吨', revenue: 675000 },
      ],
      topMarkets: [
        { country: '越南', countryCode: 'VN', volume: 1850000, share: 38.4 },
        { country: '泰国', countryCode: 'TH', volume: 1120000, share: 23.2 },
        { country: '马来西亚', countryCode: 'MY', volume: 890000, share: 18.5 },
        { country: '印度尼西亚', countryCode: 'ID', volume: 580000, share: 12.0 },
        { country: '菲律宾', countryCode: 'PH', volume: 380000, share: 7.9 },
      ],
      recentStats: {
        newOrdersToday: 23,
        pendingShipments: 15,
        inTransit: 42,
        deliveredThisMonth: 186,
      },
    };

    return success(res, data, '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/price-trend
 * 价格趋势数据（近12个月）
 */
exports.priceTrend = async (req, res, next) => {
  try {
    const { product = 'citrus', months = 12 } = req.query;

    // 生成近N月价格数据
    const now = new Date();
    const labels = [];
    for (let i = parseInt(months) - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    const priceDataMap = {
      citrus: {
        name: '沃柑',
        unit: '元/公斤',
        basePrice: 4.2,
        seasonal: [1.3, 1.5, 1.2, 0.9, 0.8, 0.7, 0.8, 0.85, 0.9, 1.0, 1.1, 1.2],
      },
      spice: {
        name: '八角',
        unit: '元/公斤',
        basePrice: 40,
        seasonal: [1.0, 1.0, 1.0, 1.0, 0.95, 0.9, 0.85, 0.9, 1.1, 1.15, 1.1, 1.05],
      },
      tropical: {
        name: '芒果',
        unit: '元/公斤',
        basePrice: 6.5,
        seasonal: [0.7, 0.7, 0.8, 0.9, 1.3, 1.5, 1.4, 1.2, 1.0, 0.8, 0.7, 0.7],
      },
      tea: {
        name: '六堡茶',
        unit: '元/公斤',
        basePrice: 150,
        seasonal: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      },
    };

    const productData = priceDataMap[product] || priceDataMap.citrus;
    const startMonth = (now.getMonth() + 12 - parseInt(months) + 1) % 12;

    const prices = labels.map((_, idx) => {
      const monthIdx = (startMonth + idx) % 12;
      const factor = productData.seasonal[monthIdx];
      const noise = (Math.random() - 0.5) * 0.1;
      return +(productData.basePrice * (factor + noise)).toFixed(2);
    });

    // 生成未来3个月预测价格
    const forecastLabels = [];
    const forecastPrices = [];
    for (let i = 1; i <= 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      forecastLabels.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      const monthIdx = (now.getMonth() + i) % 12;
      const factor = productData.seasonal[monthIdx];
      // 预测价格带微小趋势偏差
      const trendBias = i * 0.02;
      forecastPrices.push(+(productData.basePrice * (factor + trendBias)).toFixed(2));
    }

    const allLabels  = [...labels, ...forecastLabels];
    const allPrices  = [...prices, ...forecastPrices];
    const isPrediction = [...prices.map(() => false), ...forecastPrices.map(() => true)];

    return success(res, {
      product: productData.name,
      unit: productData.unit,
      labels: allLabels,
      prices: allPrices,
      isPrediction,
      avgPrice: +(prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2),
      maxPrice: Math.max(...allPrices),
      minPrice: Math.min(...allPrices),
      trend: prices[prices.length - 1] > prices[0] ? 'up' : 'down',
    }, '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/trade-flow
 * 贸易流向数据（桑基图/流向图数据）
 */
exports.tradeFlow = async (req, res, next) => {
  try {
    const data = {
      nodes: [
        { id: 'guangxi', name: '广西', type: 'origin' },
        { id: 'wuming', name: '武鸣', type: 'city' },
        { id: 'yulin', name: '玉林', type: 'city' },
        { id: 'guilin', name: '桂林', type: 'city' },
        { id: 'baise', name: '百色', type: 'city' },
        { id: 'pingxiang', name: '凭祥口岸', type: 'port' },
        { id: 'dongxing', name: '东兴口岸', type: 'port' },
        { id: 'beihai', name: '北海港', type: 'port' },
        { id: 'vietnam', name: '越南', type: 'destination', flag: '🇻🇳' },
        { id: 'thailand', name: '泰国', type: 'destination', flag: '🇹🇭' },
        { id: 'malaysia', name: '马来西亚', type: 'destination', flag: '🇲🇾' },
        { id: 'indonesia', name: '印度尼西亚', type: 'destination', flag: '🇮🇩' },
        { id: 'philippines', name: '菲律宾', type: 'destination', flag: '🇵🇭' },
      ],
      links: [
        { source: 'wuming', target: 'pingxiang', value: 8500, product: '沃柑' },
        { source: 'yulin', target: 'pingxiang', value: 3200, product: '八角' },
        { source: 'guilin', target: 'beihai', value: 950, product: '罗汉果' },
        { source: 'baise', target: 'pingxiang', value: 1200, product: '芒果' },
        { source: 'pingxiang', target: 'vietnam', value: 8500, product: '沃柑' },
        { source: 'pingxiang', target: 'vietnam', value: 2000, product: '八角' },
        { source: 'pingxiang', target: 'thailand', value: 1200, product: '芒果' },
        { source: 'pingxiang', target: 'thailand', value: 1200, product: '八角' },
        { source: 'beihai', target: 'malaysia', value: 950, product: '罗汉果' },
        { source: 'beihai', target: 'indonesia', value: 600, product: '混合' },
        { source: 'dongxing', target: 'vietnam', value: 400, product: '混合' },
      ],
      summary: {
        totalExportVolume: 15050, // 吨
        totalExportValue: 4820000, // 万元
        topRoute: '武鸣→凭祥→越南（沃柑）',
        growthRate: 12.5,
      },
    };

    return success(res, data, '获取成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/demand-heatmap
 * 需求热力图数据（东南亚各国各品类需求）
 */
exports.demandHeatmap = async (req, res, next) => {
  try {
    const data = {
      countries: ['越南', '泰国', '马来西亚', '印度尼西亚', '菲律宾', '新加坡', '缅甸'],
      categories: ['柑橘类', '热带水果', '香料调料', '特色茶叶', '干货特产', '有机蔬菜'],
      matrix: [
        // 越南
        [95, 70, 85, 30, 65, 45],
        // 泰国
        [60, 90, 70, 25, 50, 55],
        // 马来西亚
        [75, 80, 60, 80, 70, 40],
        // 印度尼西亚
        [50, 85, 75, 20, 45, 60],
        // 菲律宾
        [45, 80, 50, 15, 40, 50],
        // 新加坡
        [70, 75, 55, 90, 85, 65],
        // 缅甸
        [35, 50, 45, 10, 30, 35],
      ],
      legend: {
        min: 0,
        max: 100,
        label: '需求指数（0-100）',
      },
      hotspots: [
        { country: '越南', category: '柑橘类', index: 95, trend: 'up' },
        { country: '泰国', category: '热带水果', index: 90, trend: 'stable' },
        { country: '新加坡', category: '特色茶叶', index: 90, trend: 'up' },
        { country: '马来西亚', category: '特色茶叶', index: 80, trend: 'up' },
      ],
    };

    return success(res, data, '获取成功');
  } catch (err) {
    next(err);
  }
};
