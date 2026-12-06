import React from 'react'
import { Card, Row, Col, Statistic } from 'antd'
import { ArrowUpOutlined } from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'

export default function IncomeStats() {
  const monthlyData = [28500, 32000, 41000, 38500, 52000, 61000, 48000, 55000, 72000, 83000, 91000, 96000]
  const months = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']

  const option = {
    grid: { top: 20, right: 20, bottom: 30, left: 60 },
    xAxis: { type: 'category', data: months },
    yAxis: { type: 'value', axisLabel: { formatter: v => `¥${(v/10000).toFixed(0)}万` } },
    series: [{
      data: monthlyData,
      type: 'bar',
      itemStyle: { color: '#22c55e', borderRadius: [4, 4, 0, 0] },
      label: { show: true, position: 'top', formatter: v => `¥${(v.value/10000).toFixed(1)}万` }
    }],
    tooltip: { formatter: params => `${params[0].name}: ¥${params[0].value.toLocaleString()}` }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-700 mb-6">收入统计</h2>
      <Row gutter={16} className="mb-6">
        {[
          { title: '本月收入', value: 96000, prefix: '¥', color: '#16a34a' },
          { title: '本年收入', value: 658000, prefix: '¥', color: '#2563eb' },
          { title: '累计订单', value: 248, suffix: '笔', color: '#d97706' },
          { title: '同比增长', value: 32.5, suffix: '%', color: '#9333ea' },
        ].map((s, i) => (
          <Col span={6} key={i}>
            <Card className="rounded-xl text-center" style={{ borderColor: '#e8f5e9' }}>
              <Statistic title={s.title} value={s.value} prefix={s.prefix} suffix={s.suffix}
                valueStyle={{ color: s.color, fontSize: 24, fontWeight: 'bold' }} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card title="月度收入趋势" className="rounded-xl" style={{ borderColor: '#e8f5e9' }}>
        <ReactECharts option={option} style={{ height: 320 }} />
      </Card>
    </div>
  )
}
