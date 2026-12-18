import React, { useState } from 'react'
import { Card, Form, Input, Switch, Button, Divider, Row, Col, Typography, message, Select } from 'antd'
import { SaveOutlined, KeyOutlined, GlobalOutlined, BellOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

export default function AdminSettings() {
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const handleSave = async () => {
    setSaving(true)
    await new Promise(r => setTimeout(r, 800))
    message.info('当前为设置预览，未写入服务器')
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      <Title level={3} className="!mb-1">系统设置</Title>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<span><GlobalOutlined className="mr-2" />平台基础信息</span>} className="rounded-2xl shadow-sm">
            <Form layout="vertical" initialValues={{
              platform_name: '桂农智联',
              platform_name_en: 'GuiNongTong',
              platform_slogan: '东盟跨境助农小助手',
              contact_email: 'support@gnt.com',
              contact_phone: '4008001234',
              default_currency: 'CNY',
            }}>
              <Form.Item label="平台名称" name="platform_name">
                <Input />
              </Form.Item>
              <Form.Item label="英文名称" name="platform_name_en">
                <Input />
              </Form.Item>
              <Form.Item label="平台口号" name="platform_slogan">
                <Input />
              </Form.Item>
              <Form.Item label="联系邮箱" name="contact_email">
                <Input />
              </Form.Item>
              <Form.Item label="联系电话" name="contact_phone">
                <Input />
              </Form.Item>
              <Form.Item label="默认货币" name="default_currency">
                <Select options={[
                  { value: 'CNY', label: '人民币 CNY' },
                  { value: 'USD', label: '美元 USD' },
                  { value: 'VND', label: '越南盾 VND' },
                ]} />
              </Form.Item>
              <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}
                style={{ background: '#7c3aed', border: 'none' }}>
                预览设置
              </Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title={<span><BellOutlined className="mr-2" />功能开关</span>} className="rounded-2xl shadow-sm">
            <div className="space-y-4">
              {[
                { label: 'AI 智能助手', desc: '启用沃柑娃娃 AI 对话功能', default: true },
                { label: 'AI 物料生成', desc: '允许用户使用 AI 生成宣传物料', default: true },
                { label: '供需撮合', desc: '启用 AI 智能供需匹配', default: true },
                { label: '区块链溯源', desc: '开启全链路溯源记录上链', default: true },
                { label: '新用户注册', desc: '允许新用户自主注册', default: false },
                { label: '在线支付', desc: '启用平台在线支付功能（待上线）', default: false },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <div className="font-medium text-gray-800">{item.label}</div>
                    <div className="text-xs text-gray-400">{item.desc}</div>
                  </div>
                  <Switch defaultChecked={item.default} />
                </div>
              ))}
            </div>
          </Card>

          <Card title={<span><KeyOutlined className="mr-2" />API 配置</span>} className="rounded-2xl shadow-sm mt-4">
            <Form layout="vertical">
              <Form.Item label="豆包 API Key" help="用于 AI 对话和物料生成">
                <Input.Password placeholder="ARK-xxxxxxxxxxxxxxxx" />
              </Form.Item>
              <Form.Item label="AI 模型">
                <Select defaultValue="doubao-pro-4k" options={[
                  { value: 'doubao-pro-4k', label: '豆包 Pro 4K' },
                  { value: 'doubao-pro-32k', label: '豆包 Pro 32K' },
                  { value: 'doubao-lite-4k', label: '豆包 Lite 4K' },
                ]} />
              </Form.Item>
              <Button type="primary" loading={saving} onClick={handleSave}
                style={{ background: '#7c3aed', border: 'none' }}>
                预览 API 配置
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
