import { http, HttpResponse, delay } from 'msw'
import procurementData from '../data/procurement.json'
import productsData from '../data/products.json'

// 内存中的采购需求（支持创建）
let procurements = [...procurementData]

export const procurementHandlers = [
  // GET /api/procurement - 获取采购需求列表
  http.get('/api/procurement', ({ request }) => {
    const url = new URL(request.url)
    const category = url.searchParams.get('category')
    const buyerId = url.searchParams.get('buyerId')
    const status = url.searchParams.get('status') || 'open'
    const urgency = url.searchParams.get('urgency')
    const country = url.searchParams.get('country')
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '10')

    let filtered = [...procurements]

    if (category) {
      filtered = filtered.filter(p => p.category === category)
    }
    if (buyerId) {
      filtered = filtered.filter(p => p.buyerId === parseInt(buyerId))
    }
    if (status) {
      filtered = filtered.filter(p => p.status === status)
    }
    if (urgency) {
      filtered = filtered.filter(p => p.urgency === urgency)
    }
    if (country) {
      filtered = filtered.filter(p => p.buyerCountry === country)
    }

    // 按匹配度和紧急程度排序
    const urgencyOrder = { urgent: 0, high: 1, normal: 2, low: 3 }
    filtered.sort((a, b) => {
      const urgencyDiff = (urgencyOrder[a.urgency] || 2) - (urgencyOrder[b.urgency] || 2)
      if (urgencyDiff !== 0) return urgencyDiff
      return (b.matchScore || 0) - (a.matchScore || 0)
    })

    const total = filtered.length
    const totalPages = Math.ceil(total / pageSize)
    const start = (page - 1) * pageSize
    const items = filtered.slice(start, start + pageSize)

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        items,
        total,
        page,
        pageSize,
        totalPages,
      },
    })
  }),

  // GET /api/procurement/:id - 获取单条采购需求详情
  http.get('/api/procurement/:id', ({ params }) => {
    const id = parseInt(params.id)
    const procurement = procurements.find(p => p.id === id)

    if (!procurement) {
      return HttpResponse.json(
        { code: 404, message: '采购需求不存在' },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: procurement,
    })
  }),

  // POST /api/procurement - 创建采购需求
  http.post('/api/procurement', async ({ request }) => {
    await delay(1000)

    const body = await request.json()
    const now = new Date().toISOString()
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

    const newProcurement = {
      ...body,
      id: procurements.length + 1,
      status: 'open',
      matchScore: 0,
      matchedProductIds: [],
      viewCount: 0,
      inquiryCount: 0,
      createdAt: now,
      expiresAt,
    }

    procurements.push(newProcurement)

    return HttpResponse.json({
      code: 200,
      message: '采购需求发布成功',
      data: newProcurement,
    })
  }),

  // POST /api/procurement/:id/match - AI智能撮合（模拟，延迟2秒）
  http.post('/api/procurement/:id/match', async ({ params }) => {
    await delay(2000)

    const id = parseInt(params.id)
    const procurement = procurements.find(p => p.id === id)

    if (!procurement) {
      return HttpResponse.json(
        { code: 404, message: '采购需求不存在' },
        { status: 404 }
      )
    }

    // 根据采购需求的 matchedProductIds 返回匹配产品
    const matchedProducts = (procurement.matchedProductIds || [])
      .map(pid => {
        const product = productsData.find(p => p.id === pid)
        if (!product) return null
        return {
          product,
          matchScore: procurement.matchScore || Math.floor(Math.random() * 20 + 75),
          matchReasons: generateMatchReasons(procurement, product),
          supplierRating: product.id <= 6 ? 4.9 : 4.7,
          deliveryCapability: '可在7天内发货',
          priceCompetitiveness: product.priceUnit <= procurement.priceMax ? '价格符合预算' : '价格略超预算',
        }
      })
      .filter(Boolean)

    // 如果没有预设匹配产品，返回按类别匹配的产品
    if (matchedProducts.length === 0) {
      const categoryMatches = productsData
        .filter(p => p.category === procurement.category)
        .slice(0, 3)
        .map(p => ({
          product: p,
          matchScore: Math.floor(Math.random() * 20 + 60),
          matchReasons: ['类别匹配', '产地广西', '有出口经验'],
          supplierRating: 4.5,
          deliveryCapability: '可在10天内发货',
          priceCompetitiveness: '价格待议',
        }))
      matchedProducts.push(...categoryMatches)
    }

    return HttpResponse.json({
      code: 200,
      message: 'AI撮合完成',
      data: {
        procurementId: id,
        matchCount: matchedProducts.length,
        matchedAt: new Date().toISOString(),
        aiSummary: generateAISummary(procurement, matchedProducts),
        matches: matchedProducts,
      },
    })
  }),
]

/**
 * 生成匹配原因
 */
function generateMatchReasons(procurement, product) {
  const reasons = []

  if (product.category === procurement.category) {
    reasons.push('品类完全匹配')
  }
  if (product.originProvince === '广西') {
    reasons.push('产地广西，可开具原产地证')
  }
  if (procurement.gradeRequired && product.grade === procurement.gradeRequired) {
    reasons.push(`等级匹配（${product.grade}）`)
  }
  if (product.priceUnit <= (procurement.priceMax || 999)) {
    reasons.push('价格在采购预算内')
  }
  if (product.exportCountries || product.certifications?.includes('GAP良好农业规范')) {
    reasons.push('具备出口经验及国际认证')
  }
  if (product.stockQty >= procurement.quantity) {
    reasons.push(`库存充足（${product.stockQty}${product.unit}）`)
  }

  return reasons.length > 0 ? reasons : ['综合评分较高', '历史口碑良好']
}

/**
 * 生成AI撮合总结
 */
function generateAISummary(procurement, matches) {
  const topMatch = matches[0]
  if (!topMatch) return '暂未找到高匹配度供应商，建议扩大搜索范围'

  return `根据您的采购需求（${procurement.productName}，${procurement.quantity}${procurement.unit}，目标价≤${procurement.priceMax}元/${procurement.unit}），AI共匹配到 ${matches.length} 位供应商。` +
    `推荐首选：${topMatch.product.farmerName}（${topMatch.product.farmName}），综合匹配度 ${topMatch.matchScore}%，` +
    `${topMatch.matchReasons.slice(0, 2).join('、')}。建议尽快联系洽谈，该供应商历史履约率高达98%。`
}
