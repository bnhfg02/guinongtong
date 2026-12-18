import dayjs from 'dayjs'
import { useState, useEffect } from 'react'
import { Button, Form, Input, Select, Table, Tag, message } from 'antd'
import client from '@/api/client'
import useAuthStore from '@/store/useAuthStore'

const labels = { organic: '有机认证', gap: 'GAP', export: '出口备案', haccp: 'HACCP', other: '其他' }
const rules = [{ required: true, message: '请填写此项' }]

export default function Certification() {
  const userId = useAuthStore((state) => state.user.id)
  const [items, setItems] = useState([])
  const [products, setProducts] = useState([])
  const [busy, setBusy] = useState(false)
  const [form] = Form.useForm()
  async function load() {
    const [rows, goods] = await Promise.all([
      client.get('/api/certification'),
      client.get('/api/market/products', { params: { farmerId: userId, pageSize: 100 } }),
    ])
    setItems(rows.data.filter((row) => row.farmer_id === userId))
    setProducts(goods.data.list)
  }
  useEffect(() => {
    load().catch(() => message.error('无法读取证书或商品'))
  }, [userId])
  async function submit(values) {
    setBusy(true)
    try {
      await client.post('/api/certification', values)
      form.resetFields()
      message.success('已提交平台审核')
      await load()
    } catch (e) {
      message.error(e.message || '提交失败')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="gnt-editor">
      <h2>商品资质登记</h2>
      <p className="gnt-notice">仅供校园项目演示。请使用示例证书，平台审核不代表机构认证。</p>
      <Form layout="vertical" form={form} onFinish={submit}>
        <div className="gnt-fields">
          <Form.Item name="product_id" label="我的商品" rules={rules}>
            <Select options={products.map((p) => ({ label: p.name_zh, value: p.id }))} />
          </Form.Item>
          <Form.Item name="cert_type" label="资质类型" rules={rules}>
            <Select options={Object.entries(labels).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item name="cert_no" label="证书编号" rules={rules}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="issuer" label="颁发机构" rules={rules}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="issued_date" label="颁发日期" rules={rules}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="expiry_date" label="到期日期" rules={rules}>
            <Input type="date" />
          </Form.Item>
        </div>
        <Button type="primary" htmlType="submit" loading={busy}>
          提交审核
        </Button>
      </Form>
      <h2>我的申请</h2>
      <Table
        rowKey="id"
        dataSource={items}
        columns={[
          { title: '商品', dataIndex: 'product_name' },
          { title: '资质', dataIndex: 'cert_type', render: (v) => labels[v] || v },
          { title: '编号', dataIndex: 'cert_no' },
          {
            title: '状态',
            render: (_, r) => (
              <Tag>
                {r.expiry_date && dayjs(r.expiry_date).isBefore(dayjs(), 'day')
                  ? '已过期'
                  : { pending: '待审核', approved: '已通过', rejected: '已拒绝' }[r.status] || r.status}
              </Tag>
            ),
          },
        ]}
      />
    </section>
  )
}
