import React, { useEffect, useState } from 'react'
import { Card, Row, Col, Table, Tag, Statistic, Progress, Badge, Typography, Space } from 'antd'
import {
  UserOutlined, ShoppingOutlined, AppstoreOutlined,
  RiseOutlined, GlobalOutlined, CheckCircleOutlined, ClockCircleOutlined
} from '@ant-design/icons'

const { Title, Text } = Typography

const API = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${API}/api/analytics/overview`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(r => r.json())
      .then(json => {
        if (json.code === 200) setOverview(json.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const kpiCards = [
    {
      title: '注册农民',
      value: overview?.activeSuppliers ?? 142,
      suffix: '户',
      icon: <UserOutlined />,
      color: '#16a34a',
      bg: '#f0fdf4',
      border: '#bbf7d0',
      desc: '较上月 +8',
    },
    {
      title: '东盟采购商',
      value: overview?.activeBuyers ?? 89,
      suffix: '家',
      icon: <GlobalOutlined />,
      color: '#1d4ed8',
      bg: '#eff6ff',
      border: '#bfdbfe',
      desc: '较上月 +5',
    },
    {
      title: '在售产品',
      value: overview?.totalProducts ?? 286,
      suffix: '个',
      icon: <AppstoreOutlined />,
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
      desc: '覆盖 6 大品类',
    },
    {
      title: '累计订单',
      value: overview?.totalOrders ?? 1258,
      suffix: '单',
      icon: <ShoppingOutlined />,
      color: '#7c3aed',
      bg: '#faf5ff',
      border: '#ddd6fe',
      desc: `本月 ${overview?.recentStats?.deliveredThisMonth ?? 186} 单已完成`,
    },
  ]

  const topProductColumns = [
    { title: '产品', dataIndex: 'name', key: 'name', render: v => <span className="font-medium">{v}</span> },
    {
      title: '品类', dataIndex: 'category', key: 'category',
      render: v => {
        const map = { citrus: '柑橘', spice: '香料', specialty: '特产', tropical: '热带', tea: '茶叶' }
        return <Tag color="blue">{map[v] || v}</Tag>
      }
    },
    { title: '销量', dataIndex: 'sales', key: 'sales', render: (v, r) => `${v} ${r.unit}` },
    {
      title: '收益', dataIndex: 'revenue', key: 'revenue',
      render: v => <span className="font-semibold text-green-700">¥{(v / 10000).toFixed(1)}万</span>
    },
  ]

  const topMarketColumns = [
    {
      title: '国家', dataIndex: 'country', key: 'country',
      render: (v, r) => {
        const flags = { VN: '🇻🇳', TH: '🇹🇭', MY: '🇲🇾', ID: '🇮🇩', PH: '🇵🇭' }
        return <span>{flags[r.countryCode] || ''} {v}</span>
      }
    },
    {
      title: '贸易额', dataIndex: 'volume', key: 'volume',
      render: v => <span className="font-semibold text-blue-700">¥{(v / 10000).toFixed(0)}万</span>
    },
    {
      title: '占比', dataIndex: 'share', key: 'share',
      render: v => <Progress percent={v} size="small" strokeColor="#1d4ed8" format={p => `${p}%`} />
    },
  ]

  const recentOrders = [
    { key: 1, id: 'ORD-2024-1258', product: '武鸣沃柑 5000kg', buyer: '河内农产品贸易公司', amount: '¥18,500', status: 'shipping', time: '2024-01-15 09:23' },
    { key: 2, id: 'ORD-2024-1257', product: '玉林八角 200kg', buyer: '曼谷香料进口商', amount: '¥8,800', status: 'pending', time: '2024-01-15 08:41' },
    { key: 3, id: 'ORD-2024-1256', product: '桂林罗汉果 100kg', buyer: '吉隆坡有机食品', amount: '¥12,000', status: 'completed', time: '2024-01-14 16:30' },
    { key: 4, id: 'ORD-2024-1255', product: '百色芒果 2000kg', buyer: '胡志明市超市集团', amount: '¥14,200', status: 'shipping', time: '2024-01-14 11:15' },
    { key: 5, id: 'ORD-2024-1254', product: '梧州六堡茶 50kg', buyer: '新加坡茶叶经销商', amount: '¥9,500', status: 'completed', time: '2024-01-13 14:22' },
  ]

  const orderColumns = [
    { title: '订单号', dataIndex: 'id', key: 'id', render: v => <span className="text-blue-600 font-mono text-xs">{v}</span> },
    { title: '产品', dataIndex: 'product', key: 'product' },
    { title: '采购商', dataIndex: 'buyer', key: 'buyer' },
    { title: '金额', dataIndex: 'amount', key: 'amount', render: v => <span className="font-semibold text-green-700">{v}</span> },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: v => {
        const map = { pending: ['处理中', 'processing'], shipping: ['运输中', 'warning'], completed: ['已完成', 'success'] }
        const [label, color] = map[v] || [v, 'default']
        return <Badge status={color} text={label} />
      }
    },
    { title: '时间', dataIndex: 'time', key: 'time', render: v => <span className="text-gray-400 text-xs">{v}</span> },
  ]

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <Title level={3} className="!mb-1 !text-gray-800">数据总览</Title>
          <Text className="text-gray-500">桂农智联·东盟跨境农产品平台管理控制台</Text>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-50 border border-green-200">
          <CheckCircleOutlined className="text-green-600" />
          <span className="text-green-700 text-sm font-medium">系统运行正常</span>
        </div>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]}>
        {kpiCards.map(card => (
          <Col xs={24} sm={12} lg={6} key={card.title}>
            <Card
              className="rounded-2xl shadow-sm border"
              style={{ borderColor: card.border, background: card.bg }}
              styles={{ body: { padding: '20px 24px' } }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-gray-500 text-sm mb-1">{card.title}</div>
                  <div className="text-3xl font-bold" style={{ color: card.color }}>
                    {card.value}<span className="text-base ml-1 font-normal">{card.suffix}</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{card.desc}</div>
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
                  style={{ background: card.color + '18' }}>
                  <span style={{ color: card.color }}>{card.icon}</span>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Quick stats row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card title="今日实时" className="rounded-2xl shadow-sm" styles={{ body: { padding: 20 } }}>
            <div className="space-y-3">
              {[
                { label: '新增订单', value: overview?.recentStats?.newOrdersToday ?? 23, color: '#7c3aed', icon: '📦' },
                { label: '待发货', value: overview?.recentStats?.pendingShipments ?? 15, color: '#d97706', icon: '⏳' },
                { label: '运输中', value: overview?.recentStats?.inTransit ?? 42, color: '#1d4ed8', icon: '🚛' },
                { label: '本月完成', value: overview?.recentStats?.deliveredThisMonth ?? 186, color: '#16a34a', icon: '✅' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-1">
                  <span className="text-gray-600">{item.icon} {item.label}</span>
                  <span className="font-bold text-lg" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </Card>
        </Col>

        <Col xs={24} md={16}>
          <Card
            title="月增长率"
            extra={<Tag color="green"><RiseOutlined /> +{overview?.monthlyGrowth ?? 12.5}%</Tag>}
            className="rounded-2xl shadow-sm"
            styles={{ body: { padding: 20 } }}
          >
            <Row gutter={16}>
              {[
                { label: '总交易额', value: `¥${((overview?.totalTradeVolume ?? 4820000) / 10000).toFixed(0)}万`, desc: '累计交易金额' },
                { label: '覆盖国家', value: '5', desc: '越南/泰国/马来西亚等' },
                { label: '口岸通道', value: '3', desc: '凭祥/东兴/北海' },
                { label: 'AI对话', value: '12,480', desc: '本月AI助手使用次数' },
              ].map(stat => (
                <Col xs={12} key={stat.label}>
                  <div className="p-3 rounded-xl bg-gray-50 mb-3">
                    <div className="text-2xl font-bold text-indigo-700">{stat.value}</div>
                    <div className="text-sm text-gray-500 mt-0.5">{stat.label}</div>
                    <div className="text-xs text-gray-400">{stat.desc}</div>
                  </div>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
      </Row>

      {/* Tables Row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="热销产品 Top 5"
            className="rounded-2xl shadow-sm"
            styles={{ body: { padding: '0 0 8px' } }}
          >
            <Table
              dataSource={overview?.topProducts || [
                { name: '武鸣沃柑', category: 'citrus', sales: 8500, unit: '吨', revenue: 5100000 },
                { name: '玉林八角', category: 'spice', sales: 320, unit: '吨', revenue: 1280000 },
                { name: '桂林罗汉果', category: 'specialty', sales: 95, unit: '吨', revenue: 950000 },
                { name: '百色芒果', category: 'tropical', sales: 1200, unit: '吨', revenue: 720000 },
                { name: '梧州六堡茶', category: 'tea', sales: 45, unit: '吨', revenue: 675000 },
              ]}
              columns={topProductColumns}
              pagination={false}
              size="small"
              rowKey="name"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title="主要市场"
            className="rounded-2xl shadow-sm"
            styles={{ body: { padding: '0 0 8px' } }}
          >
            <Table
              dataSource={overview?.topMarkets || [
                { country: '越南', countryCode: 'VN', volume: 1850000, share: 38.4 },
                { country: '泰国', countryCode: 'TH', volume: 1120000, share: 23.2 },
                { country: '马来西亚', countryCode: 'MY', volume: 890000, share: 18.5 },
                { country: '印度尼西亚', countryCode: 'ID', volume: 580000, share: 12.0 },
                { country: '菲律宾', countryCode: 'PH', volume: 380000, share: 7.9 },
              ]}
              columns={topMarketColumns}
              pagination={false}
              size="small"
              rowKey="country"
            />
          </Card>
        </Col>
      </Row>

      {/* Recent orders */}
      <Card
        title="最近订单"
        extra={<a href="/admin/orders" className="text-indigo-600 text-sm">查看全部 →</a>}
        className="rounded-2xl shadow-sm"
        styles={{ body: { padding: '0 0 8px' } }}
      >
        <Table
          dataSource={recentOrders}
          columns={orderColumns}
          pagination={false}
          size="small"
          rowKey="key"
        />
      </Card>
    </div>
  )
}
