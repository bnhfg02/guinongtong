import { http, HttpResponse } from 'msw'
import analyticsData from '../data/analytics.json'

export const analyticsHandlers = [
  // GET /api/analytics/overview - 数据概览
  http.get('/api/analytics/overview', () => {
    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: analyticsData.overview,
    })
  }),

  // GET /api/analytics/price-trend - 价格趋势（支持按产品筛选）
  http.get('/api/analytics/price-trend', ({ request }) => {
    const url = new URL(request.url)
    const product = url.searchParams.get('product') || '沃柑'
    const days = parseInt(url.searchParams.get('days') || '30')

    // 目前只有沃柑数据，其他产品随机生成
    if (product === '沃柑' || !product) {
      const data = analyticsData.priceTrend.data.slice(-days)
      return HttpResponse.json({
        code: 200,
        message: 'success',
        data: {
          ...analyticsData.priceTrend,
          data,
        },
      })
    }

    // 为其他产品生成模拟价格趋势
    const priceRanges = {
      '八角': { min: 20, max: 32 },
      '罗汉果': { min: 38, max: 55 },
      '芒果': { min: 6, max: 15 },
      '六堡茶': { min: 100, max: 150 },
      '沙田柚': { min: 8, max: 18 },
    }
    const range = priceRanges[product] || { min: 5, max: 15 }
    const baseDate = new Date('2025-11-16')
    const simulatedData = []

    for (let i = 0; i < days; i++) {
      const date = new Date(baseDate)
      date.setDate(baseDate.getDate() + i)
      const trend = i / days
      const price = parseFloat(
        (range.min + (range.max - range.min) * (0.3 + trend * 0.4 + (Math.random() - 0.5) * 0.3)).toFixed(1)
      )
      simulatedData.push({
        date: date.toISOString().split('T')[0],
        price: Math.max(range.min, Math.min(range.max, price)),
        isPrediction: i >= days - 5,
      })
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        product,
        unit: '元/kg',
        data: simulatedData,
      },
    })
  }),

  // GET /api/analytics/trade-flow - 贸易流向数据
  http.get('/api/analytics/trade-flow', ({ request }) => {
    const url = new URL(request.url)
    const year = url.searchParams.get('year') || '2025'

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        year,
        flows: analyticsData.tradeFlow,
        totalVolume: analyticsData.tradeFlow.reduce((sum, f) => sum + f.value, 0),
        unit: '吨',
      },
    })
  }),

  // GET /api/analytics/demand-heatmap - 需求热力图
  http.get('/api/analytics/demand-heatmap', () => {
    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: analyticsData.demandHeatmap,
    })
  }),

  // GET /api/analytics/monthly-export - 月度出口数据
  http.get('/api/analytics/monthly-export', ({ request }) => {
    const url = new URL(request.url)
    const year = url.searchParams.get('year') || '2025'
    const months = parseInt(url.searchParams.get('months') || '12')

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        year,
        items: analyticsData.monthlyExport.slice(-months),
      },
    })
  }),

  // GET /api/analytics/category-distribution - 品类分布
  http.get('/api/analytics/category-distribution', () => {
    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: analyticsData.categoryDistribution,
    })
  }),

  // GET /api/analytics/top-products - 热销产品榜
  http.get('/api/analytics/top-products', ({ request }) => {
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get('limit') || '5')

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: analyticsData.topProducts.slice(0, limit),
    })
  }),
]
