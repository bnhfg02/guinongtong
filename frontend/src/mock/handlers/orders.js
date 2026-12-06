import { http, HttpResponse, delay } from 'msw'
import ordersData from '../data/orders.json'

// 内存中的订单数组（支持创建操作）
let orders = [...ordersData]

export const orderHandlers = [
  // GET /api/orders - 获取订单列表
  http.get('/api/orders', ({ request }) => {
    const url = new URL(request.url)
    const buyerId = url.searchParams.get('buyerId')
    const farmerId = url.searchParams.get('farmerId')
    const status = url.searchParams.get('status')
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '10')

    let filtered = [...orders]

    if (buyerId) {
      filtered = filtered.filter(o => o.buyerId === parseInt(buyerId))
    }
    if (farmerId) {
      filtered = filtered.filter(o => o.farmerId === parseInt(farmerId))
    }
    if (status) {
      filtered = filtered.filter(o => o.status === status)
    }

    // 按创建时间降序排列
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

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

  // GET /api/orders/:id - 获取订单详情
  http.get('/api/orders/:id', ({ params }) => {
    const id = parseInt(params.id)
    const order = orders.find(o => o.id === id)

    if (!order) {
      return HttpResponse.json(
        { code: 404, message: '订单不存在' },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: order,
    })
  }),

  // POST /api/orders - 创建订单
  http.post('/api/orders', async ({ request }) => {
    await delay(800)

    const body = await request.json()
    const now = new Date().toISOString()
    const newOrder = {
      ...body,
      id: orders.length + 1,
      orderNo: `GNT${Date.now()}`,
      status: 'pending',
      paymentStatus: 'pending',
      customsStatus: 'not_started',
      createdAt: now,
      updatedAt: now,
    }

    orders.push(newOrder)

    return HttpResponse.json({
      code: 200,
      message: '订单创建成功',
      data: newOrder,
    })
  }),

  // PATCH /api/orders/:id/status - 更新订单状态
  http.patch('/api/orders/:id/status', async ({ params, request }) => {
    await delay(500)

    const id = parseInt(params.id)
    const { status, paymentStatus, customsStatus, notes } = await request.json()

    const orderIndex = orders.findIndex(o => o.id === id)
    if (orderIndex === -1) {
      return HttpResponse.json(
        { code: 404, message: '订单不存在' },
        { status: 404 }
      )
    }

    orders[orderIndex] = {
      ...orders[orderIndex],
      ...(status && { status }),
      ...(paymentStatus && { paymentStatus }),
      ...(customsStatus && { customsStatus }),
      ...(notes && { notes }),
      updatedAt: new Date().toISOString(),
    }

    return HttpResponse.json({
      code: 200,
      message: '订单状态更新成功',
      data: orders[orderIndex],
    })
  }),
]
