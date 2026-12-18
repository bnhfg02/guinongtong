import React from 'react'
import { Card, Table, Tag, Button, Input, Space, Avatar } from 'antd'
import { SearchOutlined, UserOutlined } from '@ant-design/icons'

const MOCK_USERS = [
  { id: 1, nickname: '韦明', username: 'farmer_wuming', role: 'farmer', region: '武鸣区', status: 'active', createdAt: '2024-01-01' },
  { id: 2, nickname: '覃勇', username: 'farmer_yulin', role: 'farmer', region: '玉林市', status: 'active', createdAt: '2024-01-03' },
  { id: 3, nickname: '越南采购-阮明', username: 'buyer_vietnam', role: 'buyer', region: '河内市', status: 'active', createdAt: '2024-01-05' },
  { id: 4, nickname: '泰国采购-素查', username: 'buyer_thailand', role: 'buyer', region: '曼谷', status: 'active', createdAt: '2024-01-08' },
  { id: 5, nickname: '管理员', username: 'admin', role: 'admin', region: '南宁市', status: 'active', createdAt: '2024-01-01' },
]

export default function AdminUsers() {
  const [term,setTerm]=React.useState('')
  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    {
      title: '用户', key: 'user',
      render: (_, r) => (
        <Space>
          <Avatar style={{ background: r.role === 'farmer' ? '#16a34a' : r.role === 'admin' ? '#7c3aed' : '#1d4ed8' }} size={32}>
            {r.nickname[0]}
          </Avatar>
          <div>
            <div className="font-medium">{r.nickname}</div>
            <div className="text-xs text-gray-400">{r.username}</div>
          </div>
        </Space>
      )
    },
    {
      title: '角色', dataIndex: 'role', key: 'role',
      render: v => {
        const map = { farmer: ['农民', 'green'], buyer: ['采购商', 'blue'], admin: ['管理员', 'purple'] }
        const [label, color] = map[v] || [v, 'default']
        return <Tag color={color}>{label}</Tag>
      }
    },
    { title: '地区', dataIndex: 'region', key: 'region' },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: v => <Tag color={v === 'active' ? 'green' : 'red'}>{v === 'active' ? '正常' : '禁用'}</Tag>
    },
    { title: '注册时间', dataIndex: 'createdAt', key: 'createdAt' },
    {
      title: '操作', key: 'action',
      render: (_,r) => (
        <Space>
          <Button size="small" type="link" onClick={()=>window.alert(r.nickname+' · '+r.username+' · '+r.region)}>查看</Button>
          <Button size="small" type="link" disabled danger>禁用</Button>
        </Space>
      )
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-800 m-0">用户管理</h2>
        <Input.Search onChange={e=>setTerm(e.target.value.trim())} placeholder="搜索用户名/昵称" style={{ width: 240 }} prefix={<SearchOutlined />} />
      </div>
      <Card className="rounded-2xl shadow-sm" styles={{ body: { padding: '0 0 8px' } }}>
        <Table dataSource={MOCK_USERS.filter(r=>(r.nickname+r.username).includes(term))} columns={columns} rowKey="id" size="middle" />
      </Card>
    </div>
  )
}
