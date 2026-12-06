import { http, HttpResponse } from 'msw'
import logisticsData from '../data/logistics.json'
import traceData from '../data/trace_records.json'

export const logisticsHandlers = [
  // GET /api/logistics/:orderId - 获取订单物流信息
  http.get('/api/logistics/:orderId', ({ params }) => {
    const orderId = parseInt(params.orderId)
    const logistics = logisticsData.find(l => l.orderId === orderId)

    if (!logistics) {
      return HttpResponse.json(
        { code: 404, message: '暂无物流信息' },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: logistics,
    })
  }),

  // GET /api/logistics/track/:trackingNo - 通过运单号查询物流
  http.get('/api/logistics/track/:trackingNo', ({ params }) => {
    const trackingNo = params.trackingNo
    const logistics = logisticsData.find(l => l.trackingNo === trackingNo)

    if (!logistics) {
      return HttpResponse.json(
        { code: 404, message: '未找到该运单号对应的物流信息' },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: logistics,
    })
  }),

  // GET /api/trace/:productId - 获取产品溯源记录
  http.get('/api/trace/:productId', ({ params }) => {
    const productId = parseInt(params.productId)

    if (productId === traceData.productId) {
      return HttpResponse.json({
        code: 200,
        message: 'success',
        data: traceData,
      })
    }

    // 对其他产品返回简化的溯源信息
    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        productId,
        blockchainHash: `0x${productId.toString(16).padStart(4, '0')}${Math.random().toString(16).slice(2, 18)}`,
        stages: [],
        message: '该产品溯源数据正在上链中',
      },
    })
  }),

  // GET /api/logistics - 获取物流列表
  http.get('/api/logistics', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')
    const transportMode = url.searchParams.get('transportMode')

    let filtered = [...logisticsData]

    if (status) {
      filtered = filtered.filter(l => l.status === status)
    }
    if (transportMode) {
      filtered = filtered.filter(l => l.transportMode === transportMode)
    }

    return HttpResponse.json({
      code: 200,
      message: 'success',
      data: {
        items: filtered,
        total: filtered.length,
      },
    })
  }),
]
