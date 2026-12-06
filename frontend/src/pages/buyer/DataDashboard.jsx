import React, { useEffect, useState } from 'react'
import { Card, Row, Col, Tag, Spin } from 'antd'
import ReactECharts from 'echarts-for-react'
import { getOverview, getPriceTrend, getTradeFlow, getDemandHeatmap } from '@/api/analytics'
import analyticsData from '@/mock/data/analytics.json'

// 价格趋势图
function PriceTrendChart({ data }) {
  if (!data) return <div className="h-[280px] flex items-center justify-center text-gray-300">加载中…</div>

  const labels  = data.labels  || data.data?.map(d => d.date.slice(5))  || []
  const prices  = data.prices  || data.data?.map(d => d.price)          || []
  const isPred  = data.isPrediction || data.data?.map(d => d.isPrediction) || prices.map(() => false)
  // 找到预测起始点，将两条线在该点相连
  const firstPredIdx = isPred.findIndex(Boolean)

  const option = {
    backgroundColor: 'transparent',
    grid: { top: 30, right: 20, bottom: 40, left: 55 },
    tooltip: {
      trigger: 'axis',
      formatter: params => {
        const idx = params[0].dataIndex
        return `${labels[idx]}<br/>价格: ¥${prices[idx]}/kg${isPred[idx] ? ' (预测)' : ''}`
      }
    },
    legend: { data: ['实际价格', '预测价格'], top: 5 },
    xAxis: { type: 'category', data: labels, axisLabel: { fontSize: 11, rotate: 30 } },
    yAxis: { type: 'value', name: '元/kg', axisLabel: { formatter: v => `¥${v}` } },
    series: [
      {
        name: '实际价格', type: 'line',
        data: prices.map((p, i) => isPred[i] ? null : p),
        smooth: true,
        lineStyle: { color: '#22c55e', width: 2 },
        itemStyle: { color: '#22c55e' },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(34,197,94,0.3)' }, { offset: 1, color: 'rgba(34,197,94,0.02)' }] } },
        connectNulls: false,
      },
      {
        name: '预测价格', type: 'line',
        // 预测线从最后一个实际价格点开始接续，确保视觉连续
        data: prices.map((p, i) => (isPred[i] || i === firstPredIdx - 1) ? p : null),
        smooth: true,
        lineStyle: { color: '#f97316', width: 2, type: 'dashed' },
        itemStyle: { color: '#f97316' },
        connectNulls: true,
      }
    ]
  }
  return <ReactECharts option={option} style={{ height: 280 }} />
}

// 贸易流向图（横向柱状图）
function TradeFlowChart({ data }) {
  if (!data) return <div className="h-[280px] flex items-center justify-center text-gray-300">加载中…</div>

  // Support both API format (links/nodes) and mock format (array with to/value)
  let countries, values
  if (Array.isArray(data)) {
    countries = data.map(d => d.to)
    values    = data.map(d => d.value)
  } else {
    // API format: sum links by destination
    const destMap = {}
    ;(data.links || []).forEach(l => {
      const dest = (data.nodes || []).find(n => n.id === l.target)?.name || l.target
      destMap[dest] = (destMap[dest] || 0) + l.value
    })
    countries = Object.keys(destMap)
    values    = Object.values(destMap)
  }

  const colors = ['#22c55e', '#3b82f6', '#f97316', '#9333ea', '#06b6d4']
  const option = {
    backgroundColor: 'transparent',
    grid: { top: 10, right: 60, bottom: 10, left: 80, containLabel: true },
    tooltip: { formatter: params => `${params.name}: ${params.value.toLocaleString()} 吨` },
    xAxis: { type: 'value', axisLabel: { formatter: v => `${(v/1000).toFixed(0)}千t` } },
    yAxis: { type: 'category', data: countries },
    series: [{
      type: 'bar',
      data: values.map((v, i) => ({ value: v, itemStyle: { color: colors[i % colors.length], borderRadius: [0, 6, 6, 0] } })),
      label: { show: true, position: 'right', formatter: params => `${(params.value/1000).toFixed(1)}千t` }
    }]
  }
  return <ReactECharts option={option} style={{ height: 280 }} />
}

// 需求热力图
function DemandHeatmap({ data }) {
  if (!data) return <div className="h-[280px] flex items-center justify-center text-gray-300">加载中…</div>

  // API returns { countries, categories, matrix }; mock returns { countries, products, data }
  const countries = data.countries || []
  const products = data.products || data.categories || []
  // Support both API format and mock format
  const rawData = data.matrix || data.data || []
  const heatData = []
  rawData.forEach((row, i) => {
    if (Array.isArray(row)) {
      row.forEach((val, j) => heatData.push([j, i, val]))
    }
  })

  const option = {
    backgroundColor: 'transparent',
    tooltip: { formatter: params => `${countries[params.value[1]]} - ${products[params.value[0]]}: ${params.value[2]}分` },
    grid: { top: 10, right: 20, bottom: 60, left: 80 },
    xAxis: { type: 'category', data: products, axisLabel: { rotate: 30, fontSize: 11 } },
    yAxis: { type: 'category', data: countries },
    visualMap: {
      min: 0, max: 100, calculable: true, orient: 'horizontal',
      left: 'center', bottom: 0,
      inRange: { color: ['#e8f5e9', '#16a34a'] },
      textStyle: { fontSize: 11 }
    },
    series: [{
      name: '需求强度', type: 'heatmap', data: heatData,
      label: { show: true, fontSize: 10 },
      emphasis: { itemStyle: { shadowBlur: 10 } }
    }]
  }
  return <ReactECharts option={option} style={{ height: 280 }} />
}

// 月度出口量柱状图
function MonthlyExportChart({ data }) {
  const months = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']
  // Support both array-of-numbers (legacy) and array-of-objects
  const values = Array.isArray(data)
    ? data.map(d => (typeof d === 'number' ? d : d.volume || 0))
    : months.map(() => 0)

  const option = {
    backgroundColor: 'transparent',
    grid: { top: 20, right: 20, bottom: 30, left: 55 },
    tooltip: { formatter: params => `${params.name}: ${params.value.toLocaleString()} 吨` },
    xAxis: { type: 'category', data: months },
    yAxis: { type: 'value', axisLabel: { formatter: v => `${(v/1000).toFixed(0)}千t` } },
    series: [{
      type: 'bar', data: values,
      itemStyle: {
        color: params => {
          const v = params.value
          if (v > 5000) return '#1d4ed8'
          if (v > 3000) return '#3b82f6'
          return '#93c5fd'
        },
        borderRadius: [4, 4, 0, 0]
      },
      label: { show: true, position: 'top', fontSize: 10, formatter: p => `${(p.value/1000).toFixed(1)}k` }
    }]
  }
  return <ReactECharts option={option} style={{ height: 280 }} />
}

// 数字滚动动画
function AnimatedNumber({ end, prefix = '', suffix = '', decimals = 0 }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    let start = 0
    const step = end / 60
    const timer = setInterval(() => {
      start += step
      if (start >= end) { setValue(end); clearInterval(timer) }
      else setValue(start)
    }, 16)
    return () => clearInterval(timer)
  }, [end])
  const display = decimals > 0 ? value.toFixed(decimals) : Math.floor(value).toLocaleString()
  return <span>{prefix}{display}{suffix}</span>
}

export default function DataDashboard() {
  const [overview, setOverview] = useState(analyticsData.overview)
  const [priceTrend, setPriceTrend] = useState(analyticsData.priceTrend)
  const [tradeFlow, setTradeFlow] = useState(analyticsData.tradeFlow)
  const [demandHeatmap, setDemandHeatmap] = useState(analyticsData.demandHeatmap)
  const [monthlyExport] = useState(analyticsData.monthlyExport)

  useEffect(() => {
    // Load from API, fall back silently to mock data already set
    getOverview().then(res => { if (res?.data) setOverview(res.data) }).catch(() => {})
    getPriceTrend({ product: 'citrus', months: 12 }).then(res => { if (res?.data) setPriceTrend(res.data) }).catch(() => {})
    getTradeFlow().then(res => { if (res?.data) setTradeFlow(res.data) }).catch(() => {})
    getDemandHeatmap().then(res => { if (res?.data) setDemandHeatmap(res.data) }).catch(() => {})
  }, [])

  const kpiCards = [
    { title: '注册农民',  value: overview?.farmerCount || overview?.activeSuppliers || 3248,                       suffix: '位',  icon: '👨‍🌾', color: '#16a34a', trend: '+12%' },
    { title: '东盟采购商', value: overview?.buyerCount  || overview?.activeBuyers   || 892,                        suffix: '位',  icon: '🤝',  color: '#1d4ed8', trend: '+8%'  },
    { title: '累计交易额', value: ((overview?.totalTradeAmount || overview?.totalTradeVolume || 48500000)) / 10000, suffix: '万元', icon: '💰',  color: '#d97706', trend: '+23%', decimals: 0 },
    { title: '在售产品',  value: overview?.productCount  || overview?.totalProducts || 1256,                       suffix: '种',  icon: '📦',  color: '#9333ea', trend: '+15%' },
    { title: '覆盖国家',  value: overview?.coverCountries || 8,                                                     suffix: '个',  icon: '🌏',  color: '#0891b2', trend: '+2'   },
    { title: '成交订单',  value: overview?.successOrders  || overview?.totalOrders  || 15680,                      suffix: '笔',  icon: '✅',  color: '#16a34a', trend: '+31%' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-700 m-0">📊 大数据智能看板</h2>
        <Tag color="blue">实时更新 · {new Date().toLocaleDateString('zh-CN')}</Tag>
      </div>

      {/* KPI 数字 */}
      <Row gutter={[16, 16]}>
        {kpiCards.map((card, i) => (
          <Col span={4} key={i}>
            <Card className="rounded-xl text-center" style={{ borderColor: '#dbeafe' }}>
              <div className="text-3xl mb-2">{card.icon}</div>
              <div className="text-xl font-bold" style={{ color: card.color }}>
                <AnimatedNumber end={card.value} suffix={card.suffix} decimals={card.decimals || 0} />
              </div>
              <div className="text-gray-500 text-xs mt-1">{card.title}</div>
              <div className="text-green-500 text-xs mt-0.5">↑ {card.trend}</div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 4个图表 */}
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title="📈 沃柑价格趋势（近12个月+3月预测）" className="rounded-xl" style={{ borderColor: '#dbeafe' }}
            extra={<Tag color="orange">橙色虚线为AI预测</Tag>}>
            <PriceTrendChart data={priceTrend} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="🌏 广西→东盟贸易流向" className="rounded-xl" style={{ borderColor: '#dbeafe' }}
            extra={<Tag color="green">年累计（吨）</Tag>}>
            <TradeFlowChart data={tradeFlow} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="🔥 东盟各国农产品需求热力图" className="rounded-xl" style={{ borderColor: '#dbeafe' }}
            extra={<Tag color="blue">需求指数 0-100</Tag>}>
            <DemandHeatmap data={demandHeatmap} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="📦 月度出口量统计（吨）" className="rounded-xl" style={{ borderColor: '#dbeafe' }}
            extra={<Tag>全年</Tag>}>
            <MonthlyExportChart data={monthlyExport} />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
