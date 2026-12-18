import React, { useState, useEffect } from 'react'
import { Table, Card, Tag, Button, Space, Tabs, Badge, Spin, message } from 'antd'
import { EyeOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getOrders, updateOrderStatus } from '@/api/orders'

const statusMap = {
  processing: { label: '备货中', color: 'blue' },
  pending: { label: '待确认', color: 'orange' },
  pending_confirm: { label: '待确认', color: 'orange' },
  confirmed: { label: '已确认', color: 'blue' },
  shipped: { label: '运输中', color: 'processing' },
  customs: { label: '清关中', color: 'purple' },
  delivered: { label: '已收货', color: 'green' },
  completed: { label: '已完成', color: 'green' },
  cancelled: { label: '已取消', color: 'default' },
}

export default function MyOrders() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 清除未读订单角标（先写 sessionStorage，再派发事件）
    sessionStorage.setItem('farmer_unread_orders', '0')
    // 延迟一帧确保 Layout 的 event listener 已挂载
    setTimeout(() => window.dispatchEvent(new Event('farmer-orders-read')), 0)

    const fetchOrders = async () => {
      setLoading(true)
      try {
        const res = await getOrders({ pageSize: 100 })
        const list = res?.data?.list || res?.list || []
        setOrders(list)
      } catch (err) {
        console.warn('[MyOrders] API error:', err)
        message.error('加载订单失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  }, [])

  const filterOrders = (tab) => {
    if (tab === 'all') return orders
    if (tab === 'active') return orders.filter(o => ['pending', 'confirmed', 'processing', 'shipped', 'customs'].includes(o.status))
    if (tab === 'completed') return orders.filter(o => ['delivered', 'completed'].includes(o.status))
    return orders.filter(o => o.status === tab)
  }

  const [pending,setPending] = useState(null)
  const advance = async (row,status) => {
    setPending(row.id)
    try {
      const result = await updateOrderStatus(row.id,status)
      setOrders(list => list.map(o=>o.id===row.id ? {...o,status:result.data.status} : o))
      message.success('订单状态已更新')
    } catch(e) {message.error(e.message || '更新失败，请刷新重试')}
    finally {setPending(null)}
  }
  const actions = {pending:['confirmed','确认订单'],confirmed:['processing','开始备货'],processing:['shipped','发货']}
  const columns = [
    {
      title: '订单号',
      dataIndex: 'order_no',
      render: (v, r) => <span className="font-mono text-xs">{v || r.orderNo}</span>
    },
    {
      title: '采购商',
      dataIndex: 'buyer_name',
      render: (v, r) => (
        <span>
          {v || r.buyerName}
          <Tag className="ml-1" color="blue">{r.buyer_country || r.buyerCountry}</Tag>
        </span>
      )
    },
    {
      title: '产品',
      dataIndex: 'product_name',
      render: (v, r) => v || r.productName
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      render: (v, r) => `${(v ?? r.quantityKg)?.toLocaleString()} ${r.unit}`
    },
    {
      title: '金额',
      dataIndex: 'total_amount',
      render: (v, r) => (
        <span className="text-green-600 font-bold">
          ¥{(v ?? r.totalAmount)?.toLocaleString()}
        </span>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: v => {
        const s = statusMap[v] || { label: v, color: 'default' }
        return <Tag color={s.color}>{s.label}</Tag>
      }
    },
    {
      title: '下单时间',
      dataIndex: 'created_at',
      render: (v, r) => (v || r.createdAt)?.slice(0, 10)
    },
    {
      title: '操作',
      render: (_, r) => (
        <Space wrap>
          {actions[r.status] && <Button type="primary" size="small" loading={pending===r.id} onClick={()=>advance(r,actions[r.status][0])}>{actions[r.status][1]}</Button>}
          {['pending','confirmed'].includes(r.status) && <Button size="small" disabled={pending===r.id} onClick={()=>{if(window.confirm('取消这笔订单并退回库存？')) advance(r,'cancelled')}}>取消</Button>}
          <Button size="small" icon={<EyeOutlined />} onClick={() => navigate(`/farmer/logistics/${r.id}`)}>
            物流
          </Button>
        </Space>
      )
    },
  ]

  const activeOrders = orders.filter(o => ['pending', 'confirmed', 'processing', 'shipped', 'customs'].includes(o.status))
  const completedOrders = orders.filter(o => ['delivered', 'completed'].includes(o.status))

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'active', label: '进行中' },
    { key: 'completed', label: '已完成' },
  ]

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-700 mb-4">我的订单</h2>
      <Card className="rounded-xl" style={{ borderColor: '#e8f5e9' }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabs.map(t => ({
            key: t.key,
            label: t.label
          }))}
        />
        <Table
          dataSource={filterOrders(activeTab)}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  )
}
