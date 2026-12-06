import React, { useState, useEffect } from 'react'
import { Modal, Button, Tag, Descriptions, Spin, Empty, Input, InputNumber, message, Divider, Image, Upload } from 'antd'
import {
  ShoppingCartOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  UserOutlined,
  PhoneOutlined,
  PlusCircleOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  CalendarOutlined,
  TagsOutlined
} from '@ant-design/icons'
import { getProcurements, matchProcurement } from '@/api/procurement'
import useAuthStore from '@/store/useAuthStore'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const CATEGORY_ICONS = {
  '沃柑': '🍊', '砂糖橘': '🍊', '脐橙': '🍊', '柚子': '🍋',
  '苹果': '🍎', '香蕉': '🍌', '芒果': '🥭', '荔枝': '🫒',
  '龙眼': '🫒', '菠萝': '🍍', '西瓜': '🍉', '葡萄': '🍇',
  '草莓': '🍓', '猕猴桃': '🥝', '火龙果': '🐲', '榴莲': '🟡',
  '八角': '⭐', '桂皮': '🌿', '茶叶': '🍵', '其他': '📦',
}

const COUNTRY_FLAGS = {
  '越南': '🇻🇳', '泰国': '🇹🇭', '马来西亚': '🇲🇾',
  '新加坡': '🇸🇬', '印度尼西亚': '🇮🇩', '菲律宾': '🇵🇭',
  '中国': '🇨🇳', '老挝': '🇱🇦', '柬埔寨': '🇰🇭',
}

export default function ProcurementDetailModal({ visible, onClose, procurementId }) {
  const { user } = useAuthStore()
  
  const [procurement, setProcurement] = useState(null)
  const [loading, setLoading] = useState(false)
  
  const [matchModalVisible, setMatchModalVisible] = useState(false)
  const [matchForm, setMatchForm] = useState({
    offer_price: '',
    offer_quantity: '',
    message: ''
  })
  const [matching, setMatching] = useState(false)

  useEffect(() => {
    if (visible && procurementId) {
      fetchProcurementDetail()
    }
  }, [visible, procurementId])

  const fetchProcurementDetail = async () => {
    setLoading(true)
    try {
      const res = await getProcurements({ pageSize: 1000, status: 'open' })
      console.log('[ProcurementDetailModal] API响应:', res)
      
      const list = res.data?.list || res.data || []
      console.log('[ProcurementDetailModal] 需求列表:', list, '查找ID:', procurementId)
      
      const found = list.find(item => item.id === procurementId || String(item.id) === String(procurementId))
      
      if (found) {
        console.log('[ProcurementDetailModal] 找到需求:', found)
        setProcurement(found)
      } else {
        console.warn('[ProcurementDetailModal] 未找到ID为', procurementId, '的需求')
        // 预览模式下静默处理
        onClose()
      }
    } catch (err) {
      console.warn('[ProcurementDetailModal] 加载失败:', err)
      // 预览模式下静默处理
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitMatch = async () => {
    if (!user) {
      message.warning('请先登录')
      return
    }

    if (!matchForm.offer_price || !matchForm.offer_quantity) {
      message.warning('请填写报价和可供数量')
      return
    }
    
    setMatching(true)
    try {
      await matchProcurement(procurementId, matchForm)
      message.success('✅ 报价提交成功！采购商将收到您的报价')
      setMatchModalVisible(false)
    } catch (err) {
      console.warn('[ProcurementDetailModal] 提交失败:', err)
      // 预览模式下静默处理
    } finally {
      setMatching(false)
    }
  }

  const getCategoryIcon = (category) => CATEGORY_ICONS[category] || '📦'
  const getCountryFlag = (country) => COUNTRY_FLAGS[country] || '🌏'

  const renderStatusTag = (status) => {
    const statusMap = {
      'open': { color: 'green', text: '🟢 采购中' },
      'matched': { color: 'blue', text: '🔵 已匹配' },
      'closed': { color: 'default', text: '⚪ 已关闭' },
      'completed': { color: 'success', text: '✅ 已完成' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color} className="text-sm px-2 py-1">{config.text}</Tag>
  }

  return (
    <>
      <Modal
        title={null}
        open={visible}
        onCancel={onClose}
        footer={null}
        width={Math.min(900, window.innerWidth * 0.95)}
        centered
        className="procurement-detail-modal"
        destroyOnClose
      >
        {loading ? (
          <div className="py-20 text-center">
            <Spin size="large" />
            <p className="mt-4 text-gray-500">正在加载采购需求详情...</p>
          </div>
        ) : procurement ? (
          <div className="space-y-5">
            {/* 标题区域 */}
            <div className="border-b pb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-4xl md:text-5xl">{getCategoryIcon(procurement.category)}</span>
                    <div className="flex-1">
                      <h2 className="text-xl md:text-2xl font-bold text-gray-800 leading-tight">
                        {procurement.product_name || '未命名产品'}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {renderStatusTag(procurement.status)}
                        <span className="text-gray-400 text-sm">|</span>
                        <span className="text-gray-500 text-sm flex items-center gap-1">
                          <CalendarOutlined />
                          发布于 {dayjs(procurement.created_at).format('YYYY-MM-DD HH:mm')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {procurement.status === 'open' && (
                  <Button
                    type="primary"
                    size="large"
                    icon={<PlusCircleOutlined />}
                    onClick={() => setMatchModalVisible(true)}
                    className="h-12 px-6 font-bold rounded-xl shadow-lg whitespace-nowrap"
                    style={{ background: '#16a34a', border: 'none' }}
                  >
                    💼 我要供货
                  </Button>
                )}
              </div>
            </div>

            {/* 内容区域 - 响应式布局 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* 左侧：主要信息（占2列） */}
              <div className="lg:col-span-2 space-y-4">
                
                {/* 详细描述 */}
                {(procurement.description || procurement.requirements) && (
                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                    <h3 className="font-bold text-base text-gray-800 mb-2 flex items-center gap-2">
                      <FileTextOutlined /> 需求详细描述
                    </h3>
                    <p className="text-gray-700 leading-relaxed text-sm whitespace-pre-wrap">
                      {procurement.description || procurement.requirements}
                    </p>
                  </div>
                )}

                {/* 规格参数表格 */}
                <Descriptions 
                  bordered 
                  column={1} 
                  size="middle" 
                  className="rounded-xl overflow-hidden bg-white"
                  labelStyle={{ fontWeight: 600, width: '120px', background: '#f9fafb' }}
                >
                  <Descriptions.Item label={
                    <span className="flex items-center gap-2">
                      <TagsOutlined /> 产品类别
                    </span>
                  }>
                    <span className="font-medium text-base">
                      {getCategoryIcon(procurement.category)} {procurement.category}
                    </span>
                  </Descriptions.Item>
                  
                  <Descriptions.Item label={
                    <span className="flex items-center gap-2">
                      📏 采购数量
                    </span>
                  }>
                    <span className="font-medium text-lg text-green-600">
                      {procurement.quantity} {procurement.unit || 'kg'}
                    </span>
                  </Descriptions.Item>

                  <Descriptions.Item label={
                    <span className="flex items-center gap-2">
                      <DollarOutlined /> 目标价格
                    </span>
                  }>
                    <span className="font-medium text-xl text-orange-600">
                      ¥{procurement.target_price || '面议'} / {procurement.unit || 'kg'}
                    </span>
                  </Descriptions.Item>

                  <Descriptions.Item label={
                    <span className="flex items-center gap-2">
                      <EnvironmentOutlined /> 目的地
                    </span>
                  }>
                    <span className="font-medium text-base">
                      {getCountryFlag(procurement.destination_country)} {procurement.destination_country}
                    </span>
                  </Descriptions.Item>

                  <Descriptions.Item label={
                    <span className="flex items-center gap-2">
                      <ClockCircleOutlined /> 截止时间
                    </span>
                  }>
                    <span className={`font-medium ${dayjs(procurement.deadline).isBefore(dayjs()) ? 'text-red-500 line-through' : 'text-gray-800'} text-base`}>
                      {procurement.deadline ? dayjs(procurement.deadline).format('YYYY年MM月DD日') : '长期有效'}
                      {procurement.deadline && dayjs(procurement.deadline).isBefore(dayjs()) && (
                        <Tag color="red" className="ml-2">已过期</Tag>
                      )}
                    </span>
                  </Descriptions.Item>

                  <Descriptions.Item label={
                    <span className="flex items-center gap-2">
                      📋 需求类型
                    </span>
                  }>
                    <Tag color="blue" className="text-sm">
                      {procurement.procurement_type || '普通采购'}
                    </Tag>
                  </Descriptions.Item>
                </Descriptions>

                {/* 相关附件区域 */}
                {procurement.attachments && procurement.attachments.length > 0 && (
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <h3 className="font-bold text-base text-gray-800 mb-3 flex items-center gap-2">
                      <PaperClipOutlined /> 相关附件 ({procurement.attachments.length})
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {procurement.attachments.map((file, index) => (
                        <div key={index} className="bg-white p-3 rounded-lg border hover:border-blue-300 transition-colors cursor-pointer">
                          <div className="flex items-center gap-2">
                            <PaperClipOutlined className="text-blue-500 text-lg" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-gray-700 truncate font-medium">
                                {file.name || `附件${index + 1}`}
                              </p>
                              <p className="text-xs text-gray-400">
                                {file.size || '未知大小'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 已匹配的供应商列表 */}
                {procurement.matches && procurement.matches.length > 0 && (
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-4 py-3 border-b">
                      <h3 className="font-bold text-base text-gray-800 flex items-center gap-2">
                        👥 已收到 {procurement.matches.length} 个供货响应
                      </h3>
                    </div>
                    <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
                      {procurement.matches.map((match) => (
                        <div key={match.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                <UserOutlined className="text-green-600" />
                              </div>
                              <div>
                                <div className="font-semibold text-gray-800 text-sm">
                                  {match.farmer_name || '匿名农户'}
                                </div>
                                <div className="text-xs text-gray-500">
                                  报价于 {dayjs(match.created_at).fromNow()}
                                </div>
                              </div>
                            </div>
                            
                            <div className="text-right">
                              <div className="text-orange-600 font-bold text-base">
                                ¥{match.offer_price}/{procurement.unit}
                              </div>
                              <div className="text-green-600 text-xs mt-1">
                                可供: {match.offer_quantity}{procurement.unit}
                              </div>
                              <Tag 
                                color={match.status === 'pending' ? 'processing' : 'success'} 
                                className="mt-1 text-xs"
                              >
                                {match.status === 'pending' ? '等待确认' : '已确认'}
                              </Tag>
                            </div>
                          </div>
                          
                          {match.message && (
                            <div className="mt-2 pt-2 border-t border-gray-200 bg-white p-2 rounded">
                              <p className="text-gray-600 text-xs"><strong>备注：</strong>{match.message}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 右侧：价格和采购商信息（占1列） */}
              <div className="space-y-4">
                {/* 价格信息卡片 */}
                <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-5 rounded-xl border-2 border-yellow-300 shadow-sm">
                  <div className="text-center">
                    <div className="text-gray-600 text-sm mb-2 font-medium">目标采购单价</div>
                    <div className="text-4xl font-bold text-orange-600 mb-1">
                      ¥{procurement.target_price || '面议'}
                    </div>
                    <div className="text-gray-500 text-sm mb-4">每 {procurement.unit || 'kg'}</div>
                    
                    <Divider className="my-3" />

                    <div className="grid grid-cols-2 gap-3">
                      <div className="text-center bg-white/60 p-3 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {procurement.quantity}
                        </div>
                        <div className="text-gray-500 text-xs mt-1">采购数量</div>
                      </div>
                      <div className="text-center bg-white/60 p-3 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          ¥{(parseFloat(procurement.target_price || 0) * parseFloat(procurement.quantity || 0)).toLocaleString(undefined, {maximumFractionDigits:0})}
                        </div>
                        <div className="text-gray-500 text-xs mt-1">预计总价</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 采购商信息卡片 */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="font-bold text-base text-gray-800 mb-4 flex items-center gap-2">
                    <UserOutlined /> 采购商信息
                  </h3>
                  
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 mx-auto mb-3 flex items-center justify-center shadow-md">
                      {procurement.buyer_avatar ? (
                        <img src={procurement.buyer_avatar} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <UserOutlined className="text-white text-2xl" />
                      )}
                    </div>
                    
                    <h4 className="text-lg font-bold text-gray-800 mb-3">
                      {procurement.buyer_name || '匿名采购商'}
                    </h4>
                    
                    <div className="space-y-2 text-left text-sm">
                      <div className="flex items-center gap-2 text-gray-700 bg-gray-50 p-2 rounded">
                        <EnvironmentOutlined className="text-red-500 flex-shrink-0" />
                        <span className="truncate">{getCountryFlag(procurement.buyer_country)} {procurement.buyer_country || '未知地区'}</span>
                      </div>
                      
                      {procurement.buyer_phone && (
                        <div className="flex items-center gap-2 text-gray-700 bg-gray-50 p-2 rounded">
                          <PhoneOutlined className="text-green-500 flex-shrink-0" />
                          <span className="font-mono">{procurement.buyer_phone}</span>
                        </div>
                      )}

                      {procurement.budget_range && (
                        <div className="flex items-center gap-2 text-gray-700 bg-yellow-50 p-2 rounded border border-yellow-200">
                          <DollarOutlined className="text-orange-500 flex-shrink-0" />
                          <span>预算范围: {procurement.budget_range}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 操作提示卡片 */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border-2 border-green-300">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🚀</div>
                    <h4 className="font-bold text-gray-800 mb-2 text-base">准备好供货了吗？</h4>
                    
                    {procurement.status === 'open' ? (
                      <>
                        <p className="text-gray-600 text-xs mb-3 leading-relaxed">
                          这个采购需求正在寻找供应商<br/>
                          立即提交您的报价，让采购商看到您！
                        </p>
                        <Button
                          type="primary"
                          block
                          icon={<PlusCircleOutlined />}
                          onClick={() => setMatchModalVisible(true)}
                          className="h-11 font-bold rounded-xl shadow-md"
                          style={{ background: '#16a34a', border: 'none' }}
                        >
                          立即提交报价 →
                        </Button>
                      </>
                    ) : (
                      <div className="text-gray-500 py-2">
                        <WarningOutlined className="text-xl mb-1 block" />
                        <p className="text-xs">此采购需求已关闭或已完成</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <Empty description="未找到该采购需求" />
        )}
      </Modal>

      {/* 报价提交子弹窗 */}
      <Modal
        title={
          <div className="text-xl font-bold flex items-center gap-2">
            <ShoppingCartOutlined /> 提交供货报价
          </div>
        }
        open={matchModalVisible}
        onCancel={() => setMatchModalVisible(false)}
        footer={null}
        width={520}
        centered
        destroyOnClose
      >
        {procurement && (
          <div className="space-y-4">
            {/* 需求摘要 */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-gray-600">产品：</span><strong>{getCategoryIcon(procurement.category)} {procurement.product_name}</strong></div>
                <div><span className="text-gray-600">数量：</span><strong className="text-green-600">{procurement.quantity}{procurement.unit}</strong></div>
                <div><span className="text-gray-600">目标价：</span><strong className="text-orange-600">¥{procurement.target_price}/{procurement.unit}</strong></div>
                <div><span className="text-gray-600">目的地：</span><strong>{getCountryFlag(procurement.destination_country)} {procurement.destination_country}</strong></div>
              </div>
            </div>

            {/* 报价表单 */}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  💰 您的报价（元/{procurement.unit}）<span className="text-red-500">*</span>
                </label>
                <InputNumber
                  size="large"
                  placeholder={`参考目标价: ¥${procurement.target_price}`}
                  value={matchForm.offer_price}
                  onChange={(value) => setMatchForm({ ...matchForm, offer_price: value })}
                  className="w-full"
                  min={0}
                  precision={2}
                  step={0.5}
                  addonAfter={`元/${procurement.unit}`}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  📦 可供数量（{procurement.unit}）<span className="text-red-500">*</span>
                </label>
                <InputNumber
                  size="large"
                  placeholder={`采购商需要: ${procurement.quantity}${procurement.unit}`}
                  value={matchForm.offer_quantity}
                  onChange={(value) => setMatchForm({ ...matchForm, offer_quantity: value })}
                  className="w-full"
                  min={0}
                  addonAfter={procurement.unit}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  📝 补充说明（选填）
                </label>
                <Input.TextArea
                  rows={3}
                  placeholder="介绍一下您产品的优势、品质特点、产地优势等..."
                  value={matchForm.message}
                  onChange={(e) => setMatchForm({ ...matchForm, message: e.target.value })}
                  maxLength={500}
                  showCount
                />
              </div>
            </div>

            {/* 温馨提示 */}
            <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
              <p className="text-xs text-yellow-800 leading-relaxed">
                ⚠️ <strong>温馨提示：</strong><br/>
                • 提交报价后，采购商将在24小时内查看<br/>
                • 请确保报价真实有效，诚信经营<br/>
                • 如需修改报价，请联系平台客服
              </p>
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-3 pt-3 border-t">
              <Button
                size="large"
                onClick={() => setMatchModalVisible(false)}
                className="flex-1 h-11 rounded-lg"
              >
                取消返回
              </Button>
              <Button
                type="primary"
                size="large"
                icon={<CheckCircleOutlined />}
                loading={matching}
                onClick={handleSubmitMatch}
                className="flex-1 h-11 font-bold rounded-lg"
                style={{ background: '#16a34a', border: 'none' }}
              >
                ✓ 确认提交
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
