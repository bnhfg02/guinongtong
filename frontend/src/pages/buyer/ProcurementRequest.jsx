import React, { useState } from 'react'
import { Card, Form, Input, InputNumber, Select, DatePicker, Button, Tag, message, Steps, Row, Col } from 'antd'
import { useNavigate } from 'react-router-dom'
import { RobotOutlined, ArrowLeftOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { createProcurement, getProcurements } from '@/api/procurement'
import useAuthStore from '@/store/useAuthStore'
import dayjs from 'dayjs'

export default function ProcurementRequest() {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const handleSubmitAndMatch = async () => {
    try {
      const values = await form.validateFields()
      console.log('[ProcurementRequest] 表单数据:', values)
      
      if (!user) {
        message.warning('请先登录')
        navigate('/login')
        return
      }

      setLoading(true)
      message.loading({ content: '正在发布采购需求...', key: 'creating', duration: 0 })

      // 构建API请求参数
      const requestData = {
        product_name: values.category || '未命名产品',
        category: values.category,
        quantity: values.quantityKg,
        unit: 'kg',
        target_price: values.targetPrice,
        destination_country: values.destinationCountry,
        deadline: values.needByDate ? dayjs(values.needByDate).format('YYYY-MM-DD') : null,
        description: values.description || '',
        requirements: values.grade ? `质量等级要求：${values.grade}` : '',
      }

      console.log('[ProcurementRequest] 发送API请求:', requestData)

      // 调用真实的后端API
      const res = await createProcurement(requestData)
      console.log('[ProcurementRequest] API响应:', res)

      message.success({ 
        content: '✅ 采购需求发布成功！农户端可立即查看', 
        key: 'creating',
        duration: 3
      })

      // 跳转到匹配结果页或我的需求列表
      setTimeout(() => {
        navigate('/buyer/procurement/match', { state: { newId: res.data?.id } })
      }, 1500)

    } catch (error) {
      console.error('[ProcurementRequest] 发布失败:', error)
      message.error({ 
        content: error.response?.data?.message || '发布失败，请稍后重试', 
        key: 'creating' 
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>返回</Button>
        <h2 className="text-2xl font-bold text-gray-700 m-0">发布采购需求</h2>
        <Tag color="blue">AI智能撮合</Tag>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Card className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
            <Form form={form} layout="vertical" size="large">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="采购品类" name="category" rules={[{ required: true, message: '请选择采购品类' }]}>
                    <Select options={[
                      { value: '沃柑', label: '🍊 沃柑' },
                      { value: '八角', label: '⭐ 八角' },
                      { value: '罗汉果', label: '🟤 罗汉果' },
                      { value: '芒果', label: '🥭 芒果' },
                      { value: '六堡茶', label: '🍵 六堡茶' },
                      { value: '砂糖橘', label: '🍊 砂糖橘' },
                      { value: '脐橙', label: '🍊 脐橙' },
                      { value: '柚子', label: '🍋 柚子' },
                    ]} placeholder="选择品类" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="质量等级要求" name="grade">
                    <Select options={[
                      { value: '特级', label: '特级' },
                      { value: '一级', label: '一级及以上' },
                      { value: '二级', label: '二级及以上' },
                    ]} placeholder="不限" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="采购数量（kg）" name="quantityKg" rules={[{ required: true, message: '请输入采购数量' }]}>
                    <InputNumber style={{ width: '100%' }} min={100} step={500} addonAfter="kg" placeholder="例如：10000" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="目标价格（元/kg）" name="targetPrice">
                    <InputNumber style={{ width: '100%' }} min={0.1} step={0.5} addonAfter="元/kg" placeholder="留空则不限" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="目的国家" name="destinationCountry" rules={[{ required: true, message: '请选择目的国家' }]}>
                    <Select options={[
                      { value: '越南', label: '🇻🇳 越南' },
                      { value: '泰国', label: '🇹🇭 泰国' },
                      { value: '马来西亚', label: '🇲🇾 马来西亚' },
                      { value: '印度尼西亚', label: '🇮🇩 印度尼西亚' },
                      { value: '新加坡', label: '🇸🇬 新加坡' },
                      { value: '菲律宾', label: '🇵🇭 菲律宾' },
                    ]} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="期望交货日期" name="needByDate" rules={[{ required: true, message: '请选择交货日期' }]}>
                    <DatePicker style={{ width: '100%' }} disabledDate={(current) => current && current < dayjs().startOf('day')} />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item label="认证要求">
                <Select mode="multiple" options={[
                  { value: '绿色食品', label: '绿色食品' },
                  { value: 'GAP良好农业规范', label: 'GAP认证' },
                  { value: '有机认证', label: '有机认证' },
                  { value: '出口备案', label: '出口备案' },
                ]} placeholder="不限（可多选）" />
              </Form.Item>

              <Form.Item label="其他要求" name="description">
                <Input.TextArea rows={3} placeholder="如：需要冷链运输、包装要求、规格尺寸等" />
              </Form.Item>

              <div className="flex gap-3">
                <Button size="large" block style={{ borderRadius: 10 }} onClick={() => navigate(-1)}>取消</Button>
                <Button
                  type="primary"
                  size="large"
                  block
                  icon={<RobotOutlined />}
                  loading={loading}
                  onClick={handleSubmitAndMatch}
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #7c3aed)', border: 'none', borderRadius: 10, height: 48 }}
                >
                  发布并 AI 智能匹配
                </Button>
              </div>
            </Form>
          </Card>
        </Col>

        <Col span={8}>
          <Card title="💡 填写提示" className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex gap-2"><span>🍊</span><span>广西沃柑当季价格 7-9 元/kg</span></div>
              <div className="flex gap-2"><span>⭐</span><span>八角收购价 40-55 元/kg</span></div>
              <div className="flex gap-2"><span>🚛</span><span>广西→越南陆运约 24 小时</span></div>
              <div className="flex gap-2"><span>🛂</span><span>CAFTA 框架，多数产品零关税</span></div>
            </div>
            
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-800 font-medium mb-2">✅ 发布后将立即：</p>
              <ul className="text-xs text-blue-700 space-y-1 ml-4">
                <li>• 在农户端采购需求市场展示</li>
                <li>• AI自动匹配合适的供应商</li>
                <li>• 推送给相关品类农户</li>
              </ul>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
