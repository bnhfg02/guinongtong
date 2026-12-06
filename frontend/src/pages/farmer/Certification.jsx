import React, { useState } from 'react'
import { Card, Row, Col, Tag, Button, Upload, Modal, Form, Select, DatePicker, Input, Progress, Alert, List, Badge } from 'antd'
import { UploadOutlined, CheckCircleOutlined, ExclamationCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'

const CERT_TYPES = [
  { type: '绿色食品', icon: '🌿', color: '#16a34a', desc: '无公害、无污染的安全优质食品', required: ['生产记录', '检测报告', '申请表'] },
  { type: 'GAP良好农业规范', icon: '✅', color: '#2563eb', desc: '符合国际农业生产标准', required: ['田间档案', '操作规程', 'GAP申请表'] },
  { type: '有机认证', icon: '🌱', color: '#9333ea', desc: '纯天然有机种植，不使用化学农药', required: ['转换期证明', '有机检测报告', '生产基地图'] },
  { type: '出口备案', icon: '📋', color: '#d97706', desc: '获得出口资格，可直接跨境贸易', required: ['营业执照', '基地地图', '检测报告'] },
]

const mockCerts = [
  { id: 1, type: '绿色食品', certNo: 'LB-21-2024130126A20', issuer: '中国绿色食品发展中心', issueDate: '2024-01-15', expireDate: '2026-01-14', status: 'approved' },
  { id: 2, type: 'GAP良好农业规范', certNo: 'GAP2024CN00892', issuer: '中国GAP认证机构', issueDate: '2024-03-10', expireDate: '2026-03-09', status: 'approved' },
]

export default function Certification() {
  const [modalVisible, setModalVisible] = useState(false)
  const [form] = Form.useForm()

  const getDaysRemaining = (expireDate) => {
    const diff = new Date(expireDate) - new Date()
    return Math.floor(diff / (1000 * 60 * 60 * 24))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-700">资质证书管理</h2>
        <Button type="primary" icon={<PlusOutlined />}
          onClick={() => setModalVisible(true)}
          style={{ background: '#16a34a', border: 'none', borderRadius: 10 }}>
          申请新认证
        </Button>
      </div>

      {/* 已有认证 */}
      <h3 className="text-lg font-semibold text-gray-700 mb-3">📜 我的认证证书</h3>
      <Row gutter={16} className="mb-6">
        {mockCerts.map(cert => {
          const days = getDaysRemaining(cert.expireDate)
          const isExpiringSoon = days < 90
          return (
            <Col span={12} key={cert.id}>
              <Card className="rounded-xl" style={{ borderColor: isExpiringSoon ? '#fbbf24' : '#e8f5e9' }}>
                {isExpiringSoon && (
                  <Alert message={`证书将在 ${days} 天后到期，请尽快续期！`} type="warning" showIcon className="mb-3" />
                )}
                <div className="flex items-start justify-between">
                  <div>
                    <Tag color="green" className="mb-2">{cert.type}</Tag>
                    <div className="font-bold text-gray-700">{cert.certNo}</div>
                    <div className="text-sm text-gray-500 mt-1">颁发机构：{cert.issuer}</div>
                    <div className="text-sm text-gray-500">有效期：{cert.issueDate} 至 {cert.expireDate}</div>
                  </div>
                  <Badge status="success" text="有效" />
                </div>
                <Progress
                  percent={Math.max(0, Math.round((days / 730) * 100))}
                  strokeColor={isExpiringSoon ? '#f97316' : '#16a34a'}
                  className="mt-3"
                  size="small"
                  format={() => `剩余${days}天`}
                />
              </Card>
            </Col>
          )
        })}
      </Row>

      {/* 可申请的认证 */}
      <h3 className="text-lg font-semibold text-gray-700 mb-3">🏆 可申请的认证</h3>
      <Row gutter={16}>
        {CERT_TYPES.map(cert => {
          const owned = mockCerts.find(c => c.type === cert.type)
          return (
            <Col span={12} key={cert.type} className="mb-4">
              <Card className="rounded-xl hover:shadow-md transition-shadow"
                style={{ borderColor: owned ? '#e8f5e9' : '#e5e7eb' }}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-3xl">{cert.icon}</span>
                  <div>
                    <div className="font-bold" style={{ color: cert.color }}>{cert.type}</div>
                    <div className="text-xs text-gray-500">{cert.desc}</div>
                  </div>
                  {owned ? (
                    <Tag color="green" className="ml-auto">已持有</Tag>
                  ) : (
                    <Button size="small" type="primary" ghost className="ml-auto"
                      style={{ borderColor: cert.color, color: cert.color }}
                      onClick={() => { form.setFieldsValue({ certType: cert.type }); setModalVisible(true) }}>
                      申请
                    </Button>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  所需材料：{cert.required.join(' · ')}
                </div>
              </Card>
            </Col>
          )
        })}
      </Row>

      {/* 申请模态框 */}
      <Modal title="申请认证" open={modalVisible} onCancel={() => setModalVisible(false)}
        footer={null} width={500}>
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item label="认证类型" name="certType" rules={[{ required: true }]}>
            <Select options={CERT_TYPES.map(c => ({ value: c.type, label: `${c.icon} ${c.type}` }))} />
          </Form.Item>
          <Form.Item label="上传材料">
            <Upload beforeUpload={() => false} multiple>
              <Button icon={<UploadOutlined />}>点击上传</Button>
            </Upload>
            <div className="text-xs text-gray-400 mt-1">支持 PDF、JPG、PNG 格式</div>
          </Form.Item>
          <Form.Item>
            <div className="flex gap-3">
              <Button block onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" block
                style={{ background: '#16a34a', border: 'none' }}
                onClick={() => { setModalVisible(false); }}>
                提交申请
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
