import useAuthStore from '@/store/useAuthStore'
import { Modal, message } from 'antd'
import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Badge, Typography, Select, Input } from 'antd'
import { TruckOutlined } from '@ant-design/icons'

const { Title, Text } = Typography
const API = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

const statusMap = {
  pending:         { label: '待确认', color: 'orange' },
  pending_confirm: { label: '待确认', color: 'orange' },
  confirmed:       { label: '已确认', color: 'blue' },
  processing:      { label: '处理中', color: 'processing' },
  shipped:         { label: '运输中', color: 'cyan' },
  customs:         { label: '清关中', color: 'purple' },
  delivered:       { label: '已收货', color: 'green' },
  completed:       { label: '已完成', color: 'green' },
  cancelled:       { label: '已取消', color: 'default' },
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [filterStatus, setFilterStatus] = useState('')

  const fetchOrders = async (status = '') => {
    setLoading(true)
    const token = useAuthStore.getState().token
    const params = new URLSearchParams({ pageNum: 1, pageSize: 50 })
    if (status) params.set('status', status)
    try {
      const res = await fetch(`${API}/api/orders?${params}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      const json = await res.json()
      if(!res.ok) throw new Error(json.message)
      setOrders(json.data?.list || [])
      setTotal(json.data?.total || 0)
    } catch(e) {message.error(e.message)}
    setLoading(false)
  }

  useEffect(() => { fetchOrders() }, [])

  const columns = [
    {
      title: '订单号', dataIndex: 'order_no', key: 'order_no',
      render: v => <span className="font-mono text-xs text-blue-600">{v}</span>
    },
    { title: '农民', dataIndex: 'farmer_name', key: 'farmer_name' },
    { title: '采购商', dataIndex: 'buyer_name', key: 'buyer_name',
      render: (v, r) => <span>{v} <Tag color="blue">{r.buyer_country || r.destination_country}</Tag></span>
    },
    { title: '产品', dataIndex: 'product_name', key: 'product_name' },
    { title: '数量', dataIndex: 'quantity', key: 'quantity', render: (v, r) => `${v?.toLocaleString()} ${r.unit || 'kg'}` },
    {
      title: '金额', dataIndex: 'total_amount', key: 'total_amount',
      render: v => <span className="font-bold text-green-700">¥{(+v)?.toLocaleString()}</span>
    },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: v => {
        const s = statusMap[v] || { label: v, color: 'default' }
        return <Tag color={s.color}>{s.label}</Tag>
      }
    },
    { title: '时间', dataIndex: 'created_at', key: 'created_at', render: v => v?.slice(0, 10) },
    {
      title: '操作', key: 'action',
      render: (_, row) => <Button type="link" onClick={() => Modal.info({
        title: row.order_no,
        content: <div>{row.product_name} · {row.quantity} {row.unit}<br/>{row.farmer_name} → {row.buyer_name}<br/>{row.destination_country} {row.port_of_entry}</div>
      })}>详情</Button>
    }
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Title level={3} className="!mb-0">订单管理</Title>
          <Text className="text-gray-500">共 {total} 笔订单</Text>
        </div>
        <Select
          placeholder="状态筛选"
          style={{ width: 140 }}
          allowClear
          onChange={v => { setFilterStatus(v || ''); fetchOrders(v || '') }}
          options={Object.entries(statusMap).filter(([k]) => !k.includes('pending_')).map(([k, v]) => ({ value: k, label: v.label }))}
        />
      </div>
      <Card className="rounded-2xl shadow-sm" styles={{ body: { padding: '0 0 8px' } }}>
        <Table dataSource={orders} columns={columns} rowKey="id" loading={loading} size="middle" />
      </Card>
    </div>
  )
}
