import dayjs from 'dayjs'
import client from '@/api/client'
import { Modal, message } from 'antd'
import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Typography, Badge } from 'antd'
import { SafetyCertificateOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons'

const { Title, Text } = Typography
const API = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

const certTypeMap = {
  organic: { label: '有机认证', color: 'green' },
  gap: { label: 'GAP认证', color: 'blue' },
  export: { label: '出口许可', color: 'orange' },
  haccp: { label: 'HACCP认证', color: 'purple' },
  other: { label: '其他', color: 'default' },
}

export default function AdminCert() {
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      setCerts((await client.get('/api/certification')).data)
    } catch (e) {
      message.error(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])
  const review = async (id, status) => {
    try {
      await client.patch('/api/certification/' + id + '/status', { status })
      await load()
    } catch (e) {
      message.error(e.message)
    }
  }

  const columns = [
    {
      title: '产品',
      dataIndex: 'product_name',
      key: 'product_name',
      render: (v, r) => (
        <div>
          <div className="font-medium">{v}</div>
          <div className="text-xs text-gray-400">{r.farmer_name}</div>
        </div>
      ),
    },
    {
      title: '证书类型',
      dataIndex: 'cert_type',
      key: 'cert_type',
      render: (v) => {
        const info = certTypeMap[v] || certTypeMap.other
        return (
          <Tag color={info.color} icon={<SafetyCertificateOutlined />}>
            {info.label}
          </Tag>
        )
      },
    },
    {
      title: '证书编号',
      dataIndex: 'cert_no',
      key: 'cert_no',
      render: (v) => <span className="font-mono text-xs">{v}</span>,
    },
    { title: '颁发机构', dataIndex: 'issuer', key: 'issuer' },
    {
      title: '到期日',
      dataIndex: 'expiry_date',
      key: 'expiry_date',
      render: (v) => {
        const expired = v && dayjs(v).isBefore(dayjs(), 'day')
        return (
          <span className={expired ? 'text-red-500 font-medium' : ''}>
            {v?.slice(0, 10) || '—'}
            {expired ? ' (已过期)' : ''}
          </span>
        )
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (v) => (
        <Badge
          status={v === 'approved' ? 'success' : v === 'pending' ? 'processing' : 'error'}
          text={v === 'approved' ? '已通过' : v === 'pending' ? '待审核' : '已拒绝'}
        />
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
            onClick={() =>
              Modal.info({
                title: r.product_name,
                content: [r.cert_no, r.issuer, r.farmer_name].join(' · '),
              })
            }
          >
            查看
          </Button>
          {r.status === 'pending' && (
            <>
              <Button
                size="small"
                type="link"
                onClick={() => review(r.id, 'approved')}
                icon={<CheckOutlined />}
                style={{ color: '#16a34a' }}
              >
                通过
              </Button>
              <Button
                size="small"
                type="link"
                onClick={() => review(r.id, 'rejected')}
                icon={<CloseOutlined />}
                danger
              >
                拒绝
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Title level={3} className="!mb-0">
            资质审核
          </Title>
          <Text className="text-gray-500">管理农产品认证证书</Text>
        </div>
        <Badge count={certs.filter((c) => c.status === 'pending').length} offset={[4, 0]}>
          <Tag color="orange">待审核</Tag>
        </Badge>
      </div>
      <Card className="rounded-2xl shadow-sm" styles={{ body: { padding: '0 0 8px' } }}>
        <Table dataSource={certs} columns={columns} rowKey="id" loading={loading} size="middle" />
      </Card>
    </div>
  )
}
