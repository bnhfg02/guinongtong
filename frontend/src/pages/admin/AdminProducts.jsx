import client from '@/api/client'
import { Modal, message } from 'antd'
import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Avatar, Typography, Row, Col, Input, Select } from 'antd'
import { SearchOutlined, AppstoreOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'

const { Title, Text } = Typography
const API = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')

  const fetchProducts = async (kw = '', cat = '') => {
    setLoading(true)
    try {
      const { data } = await client.get('/api/market/products', {
        params: { pageNum: 1, pageSize: 100, keyword: kw, category: cat },
      })
      setProducts(data.list)
      setTotal(data.total)
    } catch (e) {
      message.error(e.message || '无法加载商品')
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const columns = [
    {
      title: '产品',
      key: 'product',
      render: (_, r) => (
        <div className="flex items-center gap-3">
          <img src={r.cover_image || undefined} alt="" className="w-10 h-10 rounded object-cover" />
          <div>
            <div className="font-medium">{r.name_zh}</div>
            <div className="text-xs text-gray-400">{r.name_en}</div>
          </div>
        </div>
      ),
    },
    {
      title: '品类',
      dataIndex: 'category',
      key: 'category',
      render: (v) => {
        const map = {
          citrus: '柑橘',
          spice: '香料',
          specialty: '特产',
          tropical: '热带',
          tea: '茶叶',
          vegetable: '蔬菜',
        }
        return <Tag color="blue">{map[v] || v}</Tag>
      },
    },
    { title: '价格', dataIndex: 'price', key: 'price', render: (v, r) => `¥${v}/${r.unit}` },
    {
      title: '库存',
      dataIndex: 'stock',
      key: 'stock',
      render: (v, r) => `${v?.toLocaleString()} ${r.unit}`,
    },
    { title: '产地', dataIndex: 'origin', key: 'origin' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (v) => (
        <Tag color={v === 'active' ? 'green' : 'orange'}>{v === 'active' ? '在售' : '已下架'}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            type="link"
            onClick={() => Modal.info({ title: r.name_zh, content: r.description || r.origin })}
          >
            查看
          </Button>
          <Button
            size="small"
            type="link"
            danger={r.status === 'active'}
            onClick={() => {
              const status = r.status === 'active' ? 'inactive' : 'active'
              Modal.confirm({
                title: (status === 'active' ? '上架' : '下架') + '「' + r.name_zh + '」？',
                onOk: async () => {
                  try {
                    await client.put('/api/products/' + r.id, { status })
                    await fetchProducts(keyword, category)
                  } catch (e) {
                    message.error(e.message || '更新失败')
                  }
                },
              })
            }}
          >
            {r.status === 'active' ? '下架' : '上架'}
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Title level={3} className="!mb-0">
            产品管理
          </Title>
          <Text className="text-gray-500">共 {total} 个产品</Text>
        </div>
        <Space>
          <Select
            placeholder="品类筛选"
            style={{ width: 120 }}
            allowClear
            onChange={(v) => {
              setCategory(v || '')
              fetchProducts(keyword, v || '')
            }}
            options={[
              { value: 'citrus', label: '柑橘' },
              { value: 'spice', label: '香料' },
              { value: 'specialty', label: '特产' },
              { value: 'tropical', label: '热带' },
              { value: 'tea', label: '茶叶' },
            ]}
          />
          <Input.Search
            placeholder="搜索产品名称"
            style={{ width: 200 }}
            onSearch={(v) => {
              setKeyword(v)
              fetchProducts(v, category)
            }}
          />
        </Space>
      </div>
      <Card className="rounded-2xl shadow-sm" styles={{ body: { padding: '0 0 8px' } }}>
        <Table dataSource={products} columns={columns} rowKey="id" loading={loading} size="middle" />
      </Card>
    </div>
  )
}
