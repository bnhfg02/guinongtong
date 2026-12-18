import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Spin, message } from 'antd'
import { TruckOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getOrders, updateOrderStatus } from '@/api/orders'
import useAuthStore from '@/store/useAuthStore'

export default function BuyerOrders() {
  const navigate = useNavigate()
  const { isLoggedIn, token } = useAuthStore()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 清除未读订单角标（先写 sessionStorage，再派发事件）
    sessionStorage.setItem('buyer_unread_orders', '0')
    setTimeout(() => window.dispatchEvent(new Event('buyer-orders-read')), 0)

    const fetchOrders = async () => {
      // 未登录时不请求需要认证的 API
      if (!isLoggedIn || !token) {
        setLoading(false)
        return
      }
      
      setLoading(true)
      try {
        const res = await getOrders({ pageSize: 100 })
        const list = res?.data?.list || res?.list || []
        setOrders(list)
      } catch (err) {
        console.warn('[BuyerOrders] API error:', err)
        // 预览模式下静默处理
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  }, [isLoggedIn, token])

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
  const actions = {shipped:['delivered','确认收货'],delivered:['completed','完成订单']}
  const columns = [
    {
      title: '订单号',
      dataIndex: 'order_no',
      render: (v, r) => <span className="font-mono text-xs">{v || r.orderNo}</span>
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
        <span className="text-blue-600 font-bold">
          ¥{(v ?? r.totalAmount)?.toLocaleString()}
        </span>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: v => {
        const map = {
          pending: { label: '待确认', color: 'orange' },
          processing: { label: '备货中', color: 'blue' },
  pending_confirm: { label: '待确认', color: 'orange' },
          confirmed: { label: '已确认', color: 'blue' },
          shipped: { label: '运输中', color: 'processing' },
          customs: { label: '清关中', color: 'purple' },
          delivered: { label: '已收货', color: 'green' },
          completed: { label: '已完成', color: 'green' },
          cancelled: { label: '已取消', color: 'default' },
        }
        const s = map[v] || { label: v, color: 'default' }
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
          <Button size="small" icon={<TruckOutlined />} onClick={() => navigate(`/buyer/orders/${r.id}/logistics`)}>
            物流
          </Button>
          <Button size="small" onClick={() => navigate(`/buyer/trace/${r.product_id || r.productId || 'p-citrus-001'}`)}>
            溯源
          </Button>
        </Space>
      )
    },
  ]

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-700 mb-4">我的采购订单</h2>
      <Card className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
        <Table
          dataSource={orders}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  )
}
