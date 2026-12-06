import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Typography, Badge } from 'antd'
import { SafetyCertificateOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons'

const { Title, Text } = Typography
const API = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

const certTypeMap = {
  organic: { label: '有机认证', color: 'green' },
  gap:     { label: 'GAP认证', color: 'blue' },
  export:  { label: '出口许可', color: 'orange' },
  haccp:   { label: 'HACCP认证', color: 'purple' },
  other:   { label: '其他', color: 'default' },
}

export default function AdminCert() {
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 使用演示数据
    setCerts([
      { id: 'cert-001', product_name: '武鸣沃柑 特级大果', farmer_name: '武鸣沃柑农 李大勇', cert_type: 'organic', cert_no: 'CNCA-2023-GX-0012', issuer: '中国认证认可监督管理委员会', issued_date: '2023-03-01', expiry_date: '2026-03-01', status: 'approved' },
      { id: 'cert-002', product_name: '武鸣沃柑 特级大果', farmer_name: '武鸣沃柑农 李大勇', cert_type: 'gap', cert_no: 'GAP-2023-NNS-0056', issuer: '广西农业农村厅', issued_date: '2023-05-15', expiry_date: '2026-05-15', status: 'approved' },
      { id: 'cert-003', product_name: '玉林八角 出口级', farmer_name: '玉林八角农 王金山', cert_type: 'export', cert_no: 'EXP-2024-GX-1024', issuer: '广西出入境检验检疫局', issued_date: '2024-01-10', expiry_date: '2025-01-10', status: 'approved' },
      { id: 'cert-004', product_name: '桂林罗汉果 精品', farmer_name: '桂林罗汉果农 陈秀英', cert_type: 'haccp', cert_no: 'HACCP-2023-GL-008', issuer: '中国质量认证中心', issued_date: '2023-06-01', expiry_date: '2026-06-01', status: 'approved' },
      { id: 'cert-005', product_name: '百色芒果 特级', farmer_name: '百色芒果农 黄文杰', cert_type: 'organic', cert_no: 'CNCA-2024-GX-0088', issuer: '中国认证认可监督管理委员会', issued_date: '2024-02-01', expiry_date: '2027-02-01', status: 'pending' },
    ])
    setLoading(false)
  }, [])

  const columns = [
    {
      title: '产品', dataIndex: 'product_name', key: 'product_name',
      render: (v, r) => (
        <div>
          <div className="font-medium">{v}</div>
          <div className="text-xs text-gray-400">{r.farmer_name}</div>
        </div>
      )
    },
    {
      title: '证书类型', dataIndex: 'cert_type', key: 'cert_type',
      render: v => {
        const info = certTypeMap[v] || certTypeMap.other
        return <Tag color={info.color} icon={<SafetyCertificateOutlined />}>{info.label}</Tag>
      }
    },
    { title: '证书编号', dataIndex: 'cert_no', key: 'cert_no', render: v => <span className="font-mono text-xs">{v}</span> },
    { title: '颁发机构', dataIndex: 'issuer', key: 'issuer' },
    { title: '到期日', dataIndex: 'expiry_date', key: 'expiry_date',
      render: v => {
        const expired = new Date(v) < new Date()
        return <span className={expired ? 'text-red-500 font-medium' : ''}>{v}{expired ? ' (已过期)' : ''}</span>
      }
    },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: v => (
        <Badge
          status={v === 'approved' ? 'success' : v === 'pending' ? 'processing' : 'error'}
          text={v === 'approved' ? '已通过' : v === 'pending' ? '待审核' : '已拒绝'}
        />
      )
    },
    {
      title: '操作', key: 'action',
      render: (_, r) => (
        <Space>
          <Button size="small" type="link">查看</Button>
          {r.status === 'pending' && (
            <>
              <Button size="small" type="link" icon={<CheckOutlined />} style={{ color: '#16a34a' }}>通过</Button>
              <Button size="small" type="link" icon={<CloseOutlined />} danger>拒绝</Button>
            </>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Title level={3} className="!mb-0">资质审核</Title>
          <Text className="text-gray-500">管理农产品认证证书</Text>
        </div>
        <Badge count={certs.filter(c => c.status === 'pending').length} offset={[4, 0]}>
          <Tag color="orange">待审核</Tag>
        </Badge>
      </div>
      <Card className="rounded-2xl shadow-sm" styles={{ body: { padding: '0 0 8px' } }}>
        <Table dataSource={certs} columns={columns} rowKey="id" loading={loading} size="middle" />
      </Card>
    </div>
  )
}
