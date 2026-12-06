import React, { useEffect, useState } from 'react'
import { Card, Row, Col, Typography, Select, Tag } from 'antd'
import ReactECharts from 'echarts-for-react'
import { getOverview, getPriceTrend, getTradeFlow, getDemandHeatmap } from '@/api/analytics'

const { Title, Text } = Typography

export default function AdminAnalytics() {
  const [overview, setOverview] = useState(null)
  const [priceTrend, setPriceTrend] = useState(null)
  const [tradeFlow, setTradeFlow] = useState(null)
  const [product, setProduct] = useState('citrus')

  useEffect(() => {
    getOverview().then(res => setOverview(res?.data || res)).catch(() => {})
    getTradeFlow().then(res => setTradeFlow(res?.data || res)).catch(() => {})
  }, [])

  useEffect(() => {
    getPriceTrend({ product, months: 6 }).then(res => setPriceTrend(res?.data || res)).catch(() => {})
  }, [product])

  const priceOption = priceTrend ? {
    backgroundColor: 'transparent',
    grid: { top: 30, right: 20, bottom: 40, left: 55 },
    legend: { data: ['实际价格', '预测价格'], top: 5 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: priceTrend.labels || [], axisLabel: { rotate: 30 } },
    yAxis: { type: 'value', axisLabel: { formatter: v => `¥${v}` } },
    series: [
      {
        name: '实际价格', type: 'line',
        data: (priceTrend.prices || []).map((p, i) => priceTrend.isPrediction?.[i] ? null : p),
        smooth: true, lineStyle: { color: '#22c55e', width: 2 },
        itemStyle: { color: '#22c55e' },
        areaStyle: { color: 'rgba(34,197,94,0.2)' },
      },
      {
        name: '预测价格', type: 'line',
        data: (priceTrend.prices || []).map((p, i) => priceTrend.isPrediction?.[i] ? p : null),
        smooth: true, lineStyle: { color: '#f97316', width: 2, type: 'dashed' },
        itemStyle: { color: '#f97316' },
      }
    ]
  } : null

  const tradeOption = tradeFlow ? {
    backgroundColor: 'transparent',
    grid: { top: 10, right: 60, bottom: 10, left: 80, containLabel: true },
    tooltip: {},
    xAxis: { type: 'value' },
    yAxis: {
      type: 'category',
      data: (() => {
        const destMap = {}
        ;(tradeFlow.links || []).forEach(l => {
          const dest = (tradeFlow.nodes || []).find(n => n.id === l.target)?.name || l.target
          destMap[dest] = (destMap[dest] || 0) + l.value
        })
        return Object.keys(destMap)
      })()
    },
    series: [{
      type: 'bar',
      data: (() => {
        const destMap = {}
        ;(tradeFlow.links || []).forEach(l => {
          const dest = (tradeFlow.nodes || []).find(n => n.id === l.target)?.name || l.target
          destMap[dest] = (destMap[dest] || 0) + l.value
        })
        const colors = ['#22c55e', '#3b82f6', '#f97316', '#9333ea', '#06b6d4']
        return Object.values(destMap).map((v, i) => ({ value: v, itemStyle: { color: colors[i % 5], borderRadius: [0, 6, 6, 0] } }))
      })(),
    }]
  } : null

  return (
    <div className="space-y-6">
      <Title level={3} className="!mb-1">数据分析</Title>

      <Row gutter={[16, 16]}>
        {[
          { label: '总交易额', value: `¥${((overview?.totalTradeVolume || 4820000)/10000).toFixed(0)}万`, icon: '💰' },
          { label: '月均增长', value: `+${overview?.monthlyGrowth || 12.5}%`, icon: '📈' },
          { label: '活跃供应商', value: overview?.activeSuppliers || 142, icon: '👨‍🌾' },
          { label: '活跃买家', value: overview?.activeBuyers || 89, icon: '🛒' },
        ].map((item, i) => (
          <Col xs={12} md={6} key={i}>
            <Card className="rounded-xl text-center" styles={{ body: { padding: 16 } }}>
              <div className="text-3xl mb-1">{item.icon}</div>
              <div className="text-xl font-bold text-indigo-700">{item.value}</div>
              <div className="text-sm text-gray-500">{item.label}</div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={
              <div className="flex items-center justify-between">
                <span>价格趋势（含3个月预测）</span>
                <Select value={product} onChange={setProduct} size="small" style={{ width: 100 }}
                  options={[
                    { value: 'citrus', label: '沃柑' },
                    { value: 'spice', label: '八角' },
                    { value: 'tropical', label: '芒果' },
                    { value: 'tea', label: '六堡茶' },
                  ]}
                />
              </div>
            }
            className="rounded-2xl shadow-sm"
          >
            {priceOption
              ? <ReactECharts option={priceOption} style={{ height: 280 }} />
              : <div className="h-64 flex items-center justify-center text-gray-300">加载中…</div>
            }
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title="贸易流向（吨）" className="rounded-2xl shadow-sm">
            {tradeOption
              ? <ReactECharts option={tradeOption} style={{ height: 280 }} />
              : <div className="h-64 flex items-center justify-center text-gray-300">加载中…</div>
            }
          </Card>
        </Col>
      </Row>

      <Card title="热销产品排行" className="rounded-2xl shadow-sm">
        <div className="space-y-3">
          {(overview?.topProducts || [
            { name: '武鸣沃柑', sales: 8500, revenue: 5100000 },
            { name: '玉林八角', sales: 320, revenue: 1280000 },
            { name: '桂林罗汉果', sales: 95, revenue: 950000 },
            { name: '百色芒果', sales: 1200, revenue: 720000 },
            { name: '梧州六堡茶', sales: 45, revenue: 675000 },
          ]).map((p, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                {i + 1}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-green-700 font-bold text-sm">¥{(p.revenue / 10000).toFixed(1)}万</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-400 rounded-full"
                    style={{ width: `${(p.revenue / 5100000 * 100).toFixed(0)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
