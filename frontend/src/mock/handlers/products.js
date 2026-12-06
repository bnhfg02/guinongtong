import { http, HttpResponse, delay } from 'msw'
import productsData from '../data/products.json'
import traceData from '../data/trace_records.json'

export const productHandlers = [
  // GET /api/products - 获取产品列表（支持筛选+分页）
  http.get('/api/products', ({ request }) => {
    const url = new URL(request.url)
    const category = url.searchParams.get('category')
    const lang = url.searchParams.get('lang') || 'zh'
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '10')
    const keyword = url.searchParams.get('keyword') || ''
    const grade = url.searchParams.get('grade')
    const originCity = url.searchParams.get('originCity')

    let filtered = [...productsData]

    // 按分类筛选
    if (category) {
      filtered = filtered.filter(p => p.category === category)
    }

    // 按等级筛选
    if (grade) {
      filtered = filtered.filter(p => p.grade === grade)
    }

    // 按产地城市筛选
    if (originCity) {
      filtered = filtered.filter(p => p.originCity === originCity)
    }

    // 关键词搜索（多语言）
    if (keyword) {
      const kw = keyword.toLowerCase()
      filtered = filtered.filter(p => {
        const nameField = `name${lang.charAt(0).toUpperCase() + lang.slice(1)}`
        const descField = `desc${lang.charAt(0).toUpperCase() + lang.slice(1)}`
        return (
          (p[nameField] || p.nameZh || '').toLowerCase().includes(kw) ||
          (p[descField] || p.descZh || '').toLowerCase().includes(kw) ||
          p.farmerName.includes(keyword) ||
          p.farmName.includes(keyword)
        )
      })
    }

    // 分页
    const total = filtered.length
    const totalPages = Math.ceil(total / pageSize)
    const start = (page - 1) * pageSize
    const items = filtered.slice(start, start + pageSize)

    // 多语言字段映射
    const localizedItems = items.map(p => ({
      ...p,
      name: p[`name${lang.charAt(0).toUpperCase() + lang.slice(1)}`] || p.nameZh,
      desc: p[`desc${lang.charAt(0).toUpperCase() + lang.slice(1)}`] || p.descZh,
    }))

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        items: localizedItems,
        total,
        page,
        pageSize,
        totalPages,
      },
    })
  }),

  // GET /api/products/:id - 获取单个产品详情
  http.get('/api/products/:id', ({ params }) => {
    const id = parseInt(params.id)
    const product = productsData.find(p => p.id === id)

    if (!product) {
      return HttpResponse.json(
        { code: 404, message: '产品不存在' },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: product,
    })
  }),

  // POST /api/products - 创建新产品（模拟，延迟1秒）
  http.post('/api/products', async ({ request }) => {
    await delay(1000)

    const body = await request.json()
    const newProduct = {
      ...body,
      id: Date.now(),
      status: 'pending',
      viewCount: 0,
      inquiryCount: 0,
      createdAt: new Date().toISOString(),
    }

    return HttpResponse.json({
      code: 200,
      message: '产品发布成功，等待审核',
      data: newProduct,
    })
  }),

  // GET /api/products/:id/trace - 获取产品溯源数据
  http.get('/api/products/:id/trace', ({ params }) => {
    const id = parseInt(params.id)

    // 目前只有产品1的溯源数据
    if (id === traceData.productId) {
      return HttpResponse.json({
        code: 200,
        message: 'success',
        data: traceData,
      })
    }

    // 其他产品返回模拟数据（仅包含基本阶段）
    const product = productsData.find(p => p.id === id)
    if (!product) {
      return HttpResponse.json(
        { code: 404, message: '产品不存在' },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        productId: id,
        productName: product.nameZh,
        farmerName: product.farmerName,
        farmName: product.farmName,
        blockchainHash: `0x${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`,
        stages: [
          {
            id: 1,
            stage: 'planting',
            title: '种植记录',
            description: `${product.originDetail}种植基地，按标准化种植规程执行`,
            location: `${product.originProvince}${product.originCity}${product.originDetail}`,
            operator: product.farmerName,
            verified: true,
            occurredAt: product.harvestDate
              ? new Date(new Date(product.harvestDate).getTime() - 270 * 24 * 60 * 60 * 1000).toISOString()
              : '2025-03-01T08:00:00Z',
          },
          {
            id: 2,
            stage: 'harvesting',
            title: '采收',
            description: `${product.harvestDate}完成采收，质量检测合格`,
            location: `${product.originProvince}${product.originCity}${product.originDetail}`,
            operator: product.farmerName,
            verified: true,
            occurredAt: product.harvestDate || '2025-12-01T08:00:00Z',
          },
          {
            id: 3,
            stage: 'packaging',
            title: '包装',
            description: '完成分级包装，贴附溯源二维码标签',
            location: `${product.originCity}农产品加工中心`,
            operator: product.farmerName,
            verified: true,
            occurredAt: product.harvestDate
              ? new Date(new Date(product.harvestDate).getTime() + 2 * 24 * 60 * 60 * 1000).toISOString()
              : '2025-12-03T08:00:00Z',
          },
        ],
      },
    })
  }),
]
