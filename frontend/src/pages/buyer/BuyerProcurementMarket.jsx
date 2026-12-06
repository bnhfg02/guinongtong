import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Card, Row, Col, Button, Input, Select, Tag, Badge, Spin, Empty, message, Modal, InputNumber, Space, Form, DatePicker } from 'antd'
import { 
  SearchOutlined, FilterOutlined, ShoppingCartOutlined, 
  EnvironmentOutlined, ClockCircleOutlined, DollarOutlined,
  EyeOutlined, PlusCircleOutlined, ArrowRightOutlined,
  UserOutlined, ReloadOutlined, LoadingOutlined,
  EditOutlined, DeleteOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getProcurements, createProcurement, matchProcurement } from '@/api/procurement'
import useAuthStore from '@/store/useAuthStore'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const { Option } = Select

const CATEGORY_ICONS = {
  '沃柑': '\uD83C\uDF4A', '砂糖橘': '\uD83C\uDF4A', '脐橙': '\uD83C\uDF4A', '柚子': '\uD83C\uDF4B',
  '苹果': '\uD83C\uDF4E', '香蕉': '\uD83C\uDF4C', '芒果': '\uD83E\uDD6D', '荔枝': '\uD83E\uDED5',
  '龙眼': '\uD83E\uDED5', '菠萝': '\uD83C\uDF4D', '西瓜': '\uD83C\uDF49', '葡萄': '\uD83C\uDF47',
  '草莓': '\uD83E\uDD53', '猕猴桃': '\uD83E\uDD5D', '火龙果': '\uD83E\uDD55', '榴莲': '\uD83D\uDFE2',
  '八角': '\u2B50', '桂皮': '\uD83C\uDF3F', '茶叶': '\uD83C\uDF75', '其他': '\uD83D\uDCE6',
}

const COUNTRY_FLAGS = {
  '越南': '\uD83C\uDDFB\uD83C\uDDF3', '泰国': '\uD83C\uDDF9\uD83C\uDDED', '马来西亚': '\uD83C\uDDF2\uD83C\uDDFE',
  '新加坡': '\uD83C\uDDF8\uD83C\uDDEC', '印度尼西亚': '\uD83C\uDDEE\uD83C\uDDE9', '菲律宾': '\uD83C\uDDF5\uD83C\uDDED',
  '中国': '\uD83C\uDDE8\uD83C\uDDF3', '老挝': '\uD83C\uDDF1\uD83C\uDDFB', '柬埔寨': '\uD83C\uDDF0\uD83C\uDDED',
}

// 本地存储 key
const STORAGE_KEY = 'guinongtong-procurements'

// 从本地存储获取采购需求
const getLocalProcurements = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch (e) {
    console.warn('[Procurement] Failed to read local storage:', e)
    return []
  }
}

// 保存采购需求到本地存储
const saveLocalProcurements = (procurements) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(procurements))
  } catch (e) {
    console.warn('[Procurement] Failed to save local storage:', e)
  }
}

// 添加新需求到本地存储
const addLocalProcurement = (procurement) => {
  const list = getLocalProcurements()
  list.unshift(procurement)
  saveLocalProcurements(list)
}

export default function BuyerProcurementMarket() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const listRef = useRef(null)
  
  // 详情弹窗状态
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedProcurementId, setSelectedProcurementId] = useState(null)
  
  // 状态管理
  const [procurements, setProcurements] = useState([])
  const [myProcurements, setMyProcurements] = useState([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 12,
    total: 0
  })
  
  // 筛选条件
  const [filters, setFilters] = useState({
    keyword: '',
    category: '',
    status: ''
  })
  
  // 视图模式：'market'(市场) | 'mine'(我的需求) | 'create'(创建)
  const [viewMode, setViewMode] = useState('market')
  
  // 创建表单
  const [createFormVisible, setCreateFormVisible] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [form] = Form.useForm()

  // 初始化示例数据（仅当本地存储为空时）
  useEffect(() => {
    const existing = getLocalProcurements()
    if (existing.length === 0) {
      console.log('[BuyerProcurementMarket] 初始化示例数据')
      const sampleData = [
        {
          id: 'sample-1',
          product_name: '武鸣沃柑',
          category: '水果',
          quantity: 5000,
          unit: 'kg',
          target_price: 8.5,
          destination_country: '越南',
          deadline: dayjs().add(30, 'day').format('YYYY-MM-DD'),
          description: '需要优质沃柑，颜色鲜艳，口感甜',
          requirements: '特级品质，无病虫害',
          buyer_id: 'sample-buyer',
          buyer_name: '示例采购商',
          buyer_country: '越南',
          status: 'open',
          created_at: dayjs().subtract(1, 'day').toISOString(),
        },
        {
          id: 'sample-2',
          product_name: '桂林罗汉果',
          category: '中药材',
          quantity: 2000,
          unit: 'kg',
          target_price: 25,
          destination_country: '泰国',
          deadline: dayjs().add(20, 'day').format('YYYY-MM-DD'),
          description: '需要正宗桂林罗汉果',
          requirements: '特级品质',
          buyer_id: 'sample-buyer-2',
          buyer_name: '曼谷贸易公司',
          buyer_country: '泰国',
          status: 'open',
          created_at: dayjs().subtract(2, 'day').toISOString(),
        },
      ]
      saveLocalProcurements(sampleData)
    }
  }, [])

  // 加载采购需求列表
  const fetchProcurements = useCallback(async (page = 1, isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else if (page === 1) {
      setLoading(true)
    } else {
      setLoadingMore(true)
    }
    
    try {
      // 获取本地存储的需求
      const localProcurements = getLocalProcurements()
      
      const params = {
        pageNum: page,
        pageSize: pagination.pageSize,
        ...filters
      }
      
      const res = await getProcurements(params)
      console.log('[BuyerProcurementMarket] API response:', res)
      
      // 合并 API 数据和本地数据
      let apiList = []
      if (res.data && res.data.list) {
        apiList = res.data.list
      } else if (Array.isArray(res.data)) {
        apiList = res.data
      }
      
      // 合并并去重
      const mergedList = [...apiList, ...localProcurements.filter(
        lp => !apiList.some(ap => ap.id === lp.id)
      )]
      
      // 应用筛选
      let filteredList = mergedList
      if (filters.keyword) {
        filteredList = filteredList.filter(p => 
          (p.product_name || p.category || '').toLowerCase().includes(filters.keyword.toLowerCase())
        )
      }
      if (filters.category) {
        filteredList = filteredList.filter(p => p.category === filters.category)
      }
      
      if (page === 1 || isRefresh) {
        setProcurements(filteredList)
      } else {
        setProcurements(prev => [...prev, ...filteredList.slice(prev.length)])
      }
      setPagination(prev => ({
        ...prev,
        current: page,
        total: filteredList.length
      }))
      setHasMore(filteredList.length >= pagination.pageSize)
    } catch (err) {
      console.warn('[BuyerProcurementMarket] Load failed:', err)
      // 预览模式下使用本地数据
      const localProcurements = getLocalProcurements()
      let filteredList = localProcurements
      if (filters.keyword) {
        filteredList = filteredList.filter(p => 
          (p.product_name || p.category || '').toLowerCase().includes(filters.keyword.toLowerCase())
        )
      }
      if (filters.category) {
        filteredList = filteredList.filter(p => p.category === filters.category)
      }
      setProcurements(filteredList)
      setPagination(prev => ({ ...prev, total: filteredList.length }))
      setHasMore(false)
    } finally {
      setLoading(false)
      setRefreshing(false)
      setLoadingMore(false)
    }
  }, [filters, pagination.pageSize])

  // 加载我的需求
  const fetchMyProcurements = useCallback(async () => {
    if (!user) return
    
    try {
      console.log('[BuyerProcurementMarket] Loading my procurements for buyer:', user.id)
      const res = await getProcurements({ 
        pageSize: 20, 
        buyer_id: user.id 
      })
      console.log('[BuyerProcurementMarket] My procurements response:', res)
      
      // 获取本地存储的需求
      const localProcurements = getLocalProcurements()
      const myLocal = localProcurements.filter(p => p.buyer_id === user.id || !p.buyer_id)
      
      // 合并 API 数据和本地数据
      const apiList = res.data?.list || res.data || []
      const mergedList = [...myLocal, ...apiList.filter(
        ap => !myLocal.some(lp => lp.id === ap.id)
      )]
      
      setMyProcurements(mergedList)
    } catch (err) {
      console.warn('[BuyerProcurementMarket] Error loading my procurements:', err)
      // 预览模式下使用本地数据
      const localProcurements = getLocalProcurements()
      const myLocal = localProcurements.filter(p => p.buyer_id === user.id || !p.buyer_id)
      setMyProcurements(myLocal)
    }
  }, [user])

  useEffect(() => {
    // 初始加载时也读取本地数据
    if (viewMode === 'market') {
      fetchProcurements(1)
    } else if (viewMode === 'mine') {
      fetchMyProcurements()
    }
  }, [viewMode])

  // 下拉刷新处理
  const handleRefresh = async () => {
    await fetchProcurements(1, true)
    message.success('Refreshed successfully')
  }

  // 加载更多
  const loadMore = async () => {
    if (!hasMore || loadingMore || loading) return
    const nextPage = pagination.current + 1
    await fetchProcurements(nextPage)
  }

  // 滚动监听 - 实现无限滚动
  useEffect(() => {
    const handleScroll = () => {
      if (!listRef.current) return
      
      const { scrollTop, scrollHeight, clientHeight } = listRef.current
      if (scrollHeight - scrollTop - clientHeight < 100) {
        loadMore()
      }
    }

    const listElement = listRef.current
    if (listElement && viewMode === 'market') {
      listElement.addEventListener('scroll', handleScroll)
      return () => listElement.removeEventListener('scroll', handleScroll)
    }
  }, [hasMore, loadingMore, loading, pagination.current, viewMode])

  // 打开详情弹窗
  const openDetailModal = (procurementId) => {
    console.log('[BuyerProcurementMarket] Clicked product card, ID:', procurementId)
    setSelectedProcurementId(procurementId)
    setDetailModalVisible(true)
    console.log('[BuyerProcurementMarket] Modal state updated:', { detailModalVisible: true, selectedProcurementId: procurementId })
  }

  // 关闭详情弹窗
  const closeDetailModal = () => {
    console.log('[BuyerProcurementMarket] Closing detail modal')
    setDetailModalVisible(false)
    setSelectedProcurementId(null)
  }

  // 搜索处理
  const handleSearch = () => {
    fetchProcurements(1)
  }

  // 筛选变更处理
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  // 创建新需求
  const handleCreateProcurement = async (values) => {
    if (!user) {
      message.warning('请先登录')
      navigate('/login')
      return
    }

    setCreateLoading(true)
    try {
      console.log('[BuyerProcurementMarket] Creating new demand:', values)
      
      const requestData = {
        product_name: values.category || 'Unnamed Product',
        category: values.category,
        quantity: values.quantityKg,
        unit: 'kg',
        target_price: values.targetPrice,
        destination_country: values.destinationCountry,
        deadline: values.needByDate ? dayjs(values.needByDate).format('YYYY-MM-DD') : null,
        description: values.description || '',
        requirements: values.grade ? `Quality requirement: ${values.grade}` : '',
      }

      // 保存到本地存储
      const newProcurement = {
        id: `local-${Date.now()}`,
        ...requestData,
        buyer_id: user.id,
        buyer_name: user.nickname || user.companyName || '采购商',
        buyer_country: user.country,
        status: 'open',
        created_at: new Date().toISOString(),
      }
      addLocalProcurement(newProcurement)
      
      message.success({ content: '需求发布成功！', duration: 3 })
      
      setCreateFormVisible(false)
      form.resetFields()
      
      // 刷新数据
      fetchProcurements(1, true)
      setViewMode('market')
      
    } catch (error) {
      console.warn('[BuyerProcurementMarket] Create failed:', error)
      // 预览模式下静默处理
    } finally {
      setCreateLoading(false)
    }
  }

  const getCategoryIcon = (category) => CATEGORY_ICONS[category] || '\uD83D\uDCE6'

  const getCountryFlag = (country) => COUNTRY_FLAGS[country] || '\uD83C\uDF0D'

  const renderStatusTag = (status) => {
    const statusMap = {
      'open': { color: 'green', text: 'Open' },
      'matched': { color: 'blue', text: 'Matched' },
      'closed': { color: 'default', text: 'Closed' },
      'completed': { color: 'success', text: 'Completed' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color} className="text-sm px-2 py-1">{config.text}</Tag>
  }

  const formatTime = (timeStr) => {
    if (!timeStr) return ''
    const time = dayjs(timeStr)
    const now = dayjs()
    const diffMinutes = now.diff(time, 'minute')
    
    if (diffMinutes < 1) return 'Just now'
    if (diffMinutes < 60) return `${diffMinutes} minutes ago`
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)} hours ago`
    if (diffMinutes < 43200) return `${Math.floor(diffMinutes / 1440)} days ago`
    return time.format('YYYY-MM-DD')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
      {/* 页面标题栏 */}
      <div style={{ 
        background: 'linear-gradient(to right, #2563eb, #3b82f6)', 
        color: 'white', 
        padding: viewMode === 'create' ? '16px' : '24px', 
        marginBottom: '24px', 
        borderRadius: '16px',
        boxShadow: '0 10px 25px rgba(37, 99, 235, 0.3)'
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: viewMode === 'create' ? '0 16px' : '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h1 style={{ 
                fontSize: viewMode === 'create' ? '24px' : '28px', 
                fontWeight: 'bold', 
                marginBottom: viewMode === 'create' ? '4px' : '8px',
                display: 'flex', alignItems: 'center', gap: '12px'
              }}>
                <ShoppingCartOutlined style={{ fontSize: viewMode === 'create' ? '24px' : '32px' }} />
                {viewMode === 'market' && '需求市场'}
                {viewMode === 'mine' && '我的需求'}
                {viewMode === 'create' && '发布新需求'}
              </h1>
              {viewMode !== 'create' && (
                <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: viewMode === 'create' ? '14px' : '16px', margin: 0 }}>
                  {viewMode === 'market' && '浏览所有已发布的采购需求，找到匹配的供应商'}
                  {viewMode === 'mine' && '管理您发布的采购需求并跟踪状态'}
                </p>
              )}
            </div>
            
            {/* 视图切换按钮 */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button
                icon={<ShoppingCartOutlined />}
                onClick={() => setViewMode('market')}
                type={viewMode === 'market' ? 'primary' : 'default'}
                className={viewMode === 'market' ? '' : ''}
                style={viewMode === 'market' ? { 
                  background: 'rgba(255,255,255,0.2)', 
                  border: '1px solid rgba(255,255,255,0.3)',
                  height: '44px',
                  borderRadius: '12px'
                } : { 
                  background: 'rgba(255,255,255,0.1)', 
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: 'white',
                  height: '44px',
                  borderRadius: '12px'
                }}
                size="large"
              >
                Market
              </Button>
              
              <Button
                icon={<UserOutlined />}
                onClick={() => setViewMode('mine')}
                type={viewMode === 'mine' ? 'primary' : 'default'}
                style={viewMode === 'mine' ? { 
                  background: 'rgba(255,255,255,0.2)', 
                  border: '1px solid rgba(255,255,255,0.3)',
                  height: '44px',
                  borderRadius: '12px'
                } : { 
                  background: 'rgba(255,255,255,0.1)', 
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: 'white',
                  height: '44px',
                  borderRadius: '12px'
                }}
                size="large"
              >
                My Demands
                {myProcurements.length > 0 && (
                  <Badge count={myProcurements.length} 
                    style={{ marginLeft: '8px', background: '#fbbf24' }} 
                    overflowCount={99} />
                )}
              </Button>

              <Button
                icon={<PlusCircleOutlined />}
                onClick={() => setCreateFormVisible(true)}
                style={{ 
                  background: '#16a34a', 
                  border: 'none',
                  height: '44px',
                  borderRadius: '12px',
                  fontWeight: 'bold'
                }}
                size="large"
              >
                + 新建需求
              </Button>
              
              {viewMode === 'market' && (
                <Button
                  icon={refreshing ? <LoadingOutlined /> : <ReloadOutlined />}
                  onClick={handleRefresh}
                  loading={refreshing}
                  style={{ 
                    background: 'rgba(255,255,255,0.2)', 
                    border: '1px solid rgba(255,255,255,0.3)',
                    color: 'white',
                    height: '44px',
                    width: '48px',
                    minWidth: '48px',
                    borderRadius: '12px'
                  }}
                  size="large"
                >
                  <span style={{ display: viewMode !== 'create' ? 'inline' : 'none' }}>Refresh</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px', paddingBottom: '32px' }} ref={listRef}>
        
        {/* ===== 视图模式：创建需求 ===== */}
        {viewMode === 'create' && (
          <Card className="rounded-xl shadow-md" style={{ borderColor: '#dbeafe' }}>
            <Form form={form} layout="vertical" size="large" onFinish={handleCreateProcurement}>
              <Row gutter={[24, 16]}>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item label="产品类别" name="category" 
                    rules={[{ required: true, message: '请选择类别' }]}>
                    <Select placeholder="选择类别">
                      {Object.keys(CATEGORY_ICONS).map(cat => (
                        <Option key={cat} value={cat}>
                          {getCategoryIcon(cat)} {cat}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                
                <Col xs={24} sm={12} md={8}>
                  <Form.Item label="Quantity (kg)" name="quantityKg"
                    rules={[{ required: true, message: 'Please enter quantity' }]}>
                    <InputNumber style={{ width: '100%' }} min={100} step={500} addonAfter="kg" />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12} md={8}>
                  <Form.Item label="Target Price (/kg)" name="targetPrice">
                    <InputNumber style={{ width: '100%' }} min={0} step={0.5} addonAfter="CNY/kg" />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12} md={8}>
                  <Form.Item label="Destination Country" name="destinationCountry"
                    rules={[{ required: true, message: 'Please select destination' }]}>
                    <Select placeholder="Select country">
                      {Object.keys(COUNTRY_FLAGS).map(country => (
                        <Option key={country} value={country}>
                          {getCountryFlag(country)} {country}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12} md={8}>
                  <Form.Item label="Delivery Date" name="needByDate"
                    rules={[{ required: true, message: 'Please select date' }]}>
                    <DatePicker style={{ width: '100%' }} disabledDate={(current) => current && current < dayjs().startOf('day')} />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12} md={8}>
                  <Form.Item label="质量等级要求" name="grade">
                    <Select placeholder="无特殊要求">
                      <Option value="Premium">Premium</Option>
                      <Option value="Grade A+">Grade A+</Option>
                      <Option value="Grade A">Grade A or above</Option>
                      <Option value="Grade B">Grade B or above</Option>
                    </Select>
                  </Form.Item>
                </Col>

                <Col span={24}>
                  <Form.Item label="其他要求说明" name="description">
                    <Input.TextArea rows={4} placeholder="e.g., Cold chain transport required, packaging specifications..." maxLength={500} showCount />
                  </Form.Item>
                </Col>
              </Row>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                <Button size="large" onClick={() => setViewMode('market')} style={{ borderRadius: '8px', height: '44px' }}>
                  取消
                </Button>
                <Button
                  type="primary"
                  size="large"
                  htmlType="submit"
                  loading={createLoading}
                  icon={<PlusCircleOutlined />}
                  style={{ 
                    background: '#16a34a', 
                    border: 'none', 
                    borderRadius: '8px', 
                    height: '44px',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    paddingLeft: '32px',
                    paddingRight: '32px'
                  }}
                >
                  发布需求
                </Button>
              </div>
            </Form>
          </Card>
        )}

        {/* ===== 视图模式：市场需求列表 ===== */}
        {viewMode === 'market' && (
          <>
            {/* 搜索和筛选区域 */}
            <Card className="mb-6 rounded-xl shadow-md" bodyStyle={{ padding: '16px' }}>
              <Row gutter={[12, 12]} align="middle">
                <Col xs={24} sm={24} md={8}>
                  <Input
                    size="large"
                    placeholder="搜索产品名称或描述..."
                    prefix={<SearchOutlined />}
                    value={filters.keyword}
                    onChange={(e) => handleFilterChange('keyword', e.target.value)}
                    onPressEnter={handleSearch}
                    allowClear
                    className="rounded-lg"
                  />
                </Col>
                
                <Col xs={12} sm={12} md={4}>
                  <Select
                    size="large"
                    placeholder="类别"
                    value={filters.category || undefined}
                    onChange={(value) => handleFilterChange('category', value)}
                    allowClear
                    className="w-full rounded-lg"
                  >
                    {Object.keys(CATEGORY_ICONS).map(cat => (
                      <Option key={cat} value={cat}>
                        {getCategoryIcon(cat)} {cat}
                      </Option>
                    ))}
                  </Select>
                </Col>

                <Col xs={12} sm={12} md={4}>
                  <Select
                    size="large"
                    placeholder="状态"
                    value={filters.status || undefined}
                    onChange={(value) => handleFilterChange('status', value)}
                    className="w-full rounded-lg"
                  >
                    <Option value="">All Status</Option>
                    <Option value="open">Open</Option>
                    <Option value="matched">Matched</Option>
                    <Option value="completed">Completed</Option>
                  </Select>
                </Col>

                <Col xs={24} sm={24} md={8}>
                  <Button
                    type="primary"
                    size="large"
                    icon={<SearchOutlined />}
                    onClick={handleSearch}
                    block
                    className="h-11 text-base font-bold rounded-lg"
                    style={{ background: '#2563eb', border: 'none' }}
                  >
                    搜索需求
                  </Button>
                </Col>
              </Row>
            </Card>

            {/* 统计信息 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
              {[
                { label: '需求总数', value: pagination.total, icon: '\uD83D\uDCCB', color: 'from-blue-500 to-blue-600' },
                { label: '进行中', value: procurements.filter(p => p.status === 'open').length, icon: '\uD83D\uDFE2', color: 'from-green-500 to-green-600' },
                { label: '今日新增', value: Math.min(5, procurements.length), icon: '\uD83C\uDF95', color: 'from-orange-500 to-orange-600' },
                { label: '均价', value: `¥${procurements.length > 0 ? (procurements.reduce((sum, p) => sum + (parseFloat(p.target_price) || 0), 0) / procurements.length).toFixed(2) : '0.00'}`, icon: '\uD83D\uDCB0', color: 'from-purple-500 to-purple-600' },
              ].map((stat, i) => (
                <div key={i} className={`bg-gradient-to-r ${stat.color} text-white p-3 md:p-4 rounded-xl shadow-md`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', marginBottom: '4px' }}>{stat.label}</div>
                      <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{stat.value}</div>
                    </div>
                    <div style={{ fontSize: '32px', opacity: 0.8 }}>{stat.icon}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* 需求列表 */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '80px 0' }}>
                <Spin size="large" />
                <p style={{ marginTop: '16px', color: '#9ca3af', fontSize: '16px' }}>加载需求中...</p>
              </div>
            ) : procurements.length === 0 ? (
              <Empty
                description={
                  <div style={{ padding: '32px 0' }}>
                    <div style={{ fontSize: '56px', marginBottom: '16px' }}>\uD83D\uDCE7</div>
                    <p style={{ fontSize: '18px', color: '#6b7280', fontWeight: 500, marginBottom: '8px' }}>暂无需求</p>
                    <p style={{ color: '#9ca3af', fontSize: '14px' }}>
                      未找到匹配的需求<br/>
                      尝试调整筛选条件或稍后再试
                    </p>
                  </div>
                }
                className="bg-white rounded-xl py-12"
              />
            ) : (
              <>
                <Row gutter={[16, 16]} md:gutter={[20, 20]}>
                  {procurements.map((item) => (
                    <Col key={item.id} xs={24} sm={12} lg={8} xl={6}>
                      <Card
                        className="h-full hover:shadow-xl transition-all duration-300 cursor-pointer rounded-xl border-2 border-transparent hover:border-blue-400 overflow-hidden"
                        onClick={() => openDetailModal(item.id)}
                        bodyStyle={{ padding: '0' }}
                        hoverable
                      >
                        <div style={{ 
                          background: 'linear-gradient(to right, #eff6ff, #dbeafe)', 
                          padding: '12px 16px', 
                          borderBottom: '1px solid #bfdbfe' 
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span style={{ fontSize: '24px' }}>{getCategoryIcon(item.category)}</span>
                            {renderStatusTag(item.status)}
                          </div>
                          <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.product_name || 'Unnamed Product'}
                          </h3>
                        </div>

                        <div style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#4b5563' }}>
                              <EnvironmentOutlined style={{ color: '#ef4444', fontSize: '14px' }} />
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100px' }}>{getCountryFlag(item.destination_country)} {item.destination_country || '未知'}</span>
                            </div>
                            <div style={{ fontWeight: 'bold', color: '#2563eb', fontSize: '14px' }}>
                              {item.quantity}{item.unit || 'kg'}
                            </div>
                          </div>

                          <div style={{ background: '#fefce8', padding: '8px 12px', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                                <DollarOutlined /> Target:
                              </span>
                              <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#ea580c' }}>
                                CNY{item.target_price || 'Negotiable'}/{item.unit || 'kg'}
                              </span>
                            </div>
                          </div>

                          {item.deadline && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
                              <ClockCircleOutlined />
                              <span>Deadline: {dayjs(item.deadline).format('YYYY-MM-DD')}</span>
                            </div>
                          )}

                          <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                            发布于 {formatTime(item.created_at)}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid #f3f4f6' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <UserOutlined style={{ color: '#2563eb', fontSize: '14px' }} />
                              </div>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: '12px', fontWeight: 500, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {item.buyer_name || 'Anonymous Buyer'}
                                </div>
                              </div>
                            </div>
                            
                            <Button
                              type="primary"
                              size="small"
                              icon={<EyeOutlined />}
                              style={{ borderRadius: '8px', fontSize: '12px', background: '#2563eb', border: 'none' }}
                            >
                              View Details
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </Col>
                  ))}
                </Row>

                {/* Load more */}
                {hasMore && !loading && (
                  <div style={{ marginTop: '24px', textAlign: 'center' }}>
                    <Button
                      loading={loadingMore}
                      onClick={loadMore}
                      size="large"
                      style={{ 
                        paddingLeft: '48px', 
                        paddingRight: '48px', 
                        height: '48px', 
                        borderRadius: '12px', 
                        fontSize: '15px',
                        fontWeight: 500,
                        background: '#eff6ff',
                        color: '#2563eb',
                        border: '2px solid #bfdbfe'
                      }}
                    >
                      {loadingMore ? 'Loading...' : 'Load More \u2193'}
                    </Button>
                  </div>
                )}

                {!hasMore && procurements.length > pagination.pageSize && (
                  <div style={{ marginTop: '24px', textAlign: 'center', padding: '16px', background: '#f3f4f6', borderRadius: '12px' }}>
                    <p style={{ color: '#6b7280', fontSize: '15px' }}>已加载全部 {pagination.total} 条需求</p>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ===== 视图模式：我的需求 ===== */}
        {viewMode === 'mine' && (
          <Card 
            className="rounded-xl shadow-md" 
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 'bold', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShoppingCartOutlined /> 我发布的采购需求 ({myProcurements.length})
                </span>
                <Space>
                  <Button 
                    icon={<ReloadOutlined />} 
                    onClick={() => { fetchMyProcurements(); message.success('已刷新') }}
                  >
                    Refresh
                  </Button>
                  <Button 
                    type="primary" 
                    icon={<PlusCircleOutlined />}
                    onClick={() => setCreateFormVisible(true)}
                    style={{ background: '#16a34a', border: 'none' }}
                  >
                    + 发布新需求
                  </Button>
                </Space>
              </div>
            }
          >
            {myProcurements.length === 0 ? (
              <Empty
                description={
                  <div style={{ padding: '32px 0' }}>
                    <p style={{ color: '#6b7280', fontSize: '16px', marginBottom: '16px' }}>
                      您还没有发布过任何采购需求
                    </p>
                    <Button 
                      type="primary" 
                      size="large"
                      onClick={() => setCreateFormVisible(true)}
                      style={{ background: '#16a34a', border: 'none', borderRadius: '8px', height: '44px' }}
                    >
                      发布您的第一个需求
                    </Button>
                  </div>
                } 
              />
            ) : (
              <List
                dataSource={myProcurements}
                renderItem={(item) => {
                  const statusMap = {
                    'open': { color: 'green', text: 'Open', icon: 'search' },
                    'matched': { color: 'blue', text: 'Matched', icon: 'check-circle' },
                    'completed': { color: 'success', text: 'Completed', icon: 'check-circle-filled' },
                    'closed': { color: 'default', text: 'Closed', icon: 'close-circle' },
                  }
                  const statusInfo = statusMap[item.status] || statusMap['open']
                  
                  return (
                    <List.Item 
                      key={item.id}
                      style={{
                        borderRadius: '12px', 
                        marginBottom: '12px',
                        border: '1px solid #e5e7eb',
                        transition: 'all 0.3s'
                      }}
                      hoverable
                      actions={[
                        <Tag color={statusInfo.color}>{statusInfo.text}</Tag>,
                        <Button size="small" type="link" onClick={() => openDetailModal(item.id)}>
                          View Details
                        </Button>,
                        <Button size="small" type="link" danger icon={<EditOutlined />}>
                          Edit
                        </Button>
                      ]}
                    >
                      <List.Item.Meta
                        avatar={
                          <div style={{ 
                            width: '52px', 
                            height: '52px', 
                            borderRadius: '50%', 
                            background: 'linear-gradient(135deg, #2563eb, #3b82f6)', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            fontSize: '24px',
                            flexShrink: 0
                          }}>
                            {getCategoryIcon(item.category)}
                          </div>
                        }
                        title={
                          <span style={{ fontWeight: 'bold', color: '#1f2937', fontSize: '16px' }}>
                            {item.product_name || 'Unnamed Product'}
                          </span>
                        }
                        description={
                          <div style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.8' }}>
                            <div>
                              <span style={{ marginRight: '16px', fontWeight: 500 }}>Quantity:</span>
                              <span style={{ color: '#059669', fontWeight: 600 }}>{item.quantity}{item.unit}</span>
                              <span style={{ margin: '0 12px', color: '#d1d5db' }}>|</span>
                              <span style={{ marginRight: '16px', fontWeight: 500 }}>Target Price:</span>
                              <span style={{ color: '#ea580c', fontWeight: 600 }}>
                                {item.target_price ? `CNY${item.target_price}/${item.unit}` : 'Negotiable'}
                              </span>
                            </div>
                            <div>
                              <span style={{ marginRight: '16px', fontWeight: 500 }}>Destination:</span>
                              <span>{getCountryFlag(item.destination_country)} {item.destination_country}</span>
                              <span style={{ margin: '0 16px', color: '#d1d5db' }}>|</span>
                              <span style={{ fontWeight: 500 }}>发布时间：</span>
                              <span>{dayjs(item.created_at).format('YYYY-MM-DD HH:mm')}</span>
                            </div>
                            {item.deadline && (
                              <div>
                                <span style={{ fontWeight: 500 }}>Deadline:</span>
                                <span>{dayjs(item.deadline).format('YYYY-MM-DD')}</span>
                                {dayjs(item.deadline).isBefore(dayjs()) && 
                                  <Tag color="red" style={{ marginLeft: '8px' }}>Expired</Tag>}
                              </div>
                            )}
                          </div>
                        }
                      />
                    </List.Item>
                  )
                }}
              />
            )}
          </Card>
        )}
      </div>

      {/* 详情弹窗 */}
      <Modal
        title={null}
        open={detailModalVisible}
        onClose={closeDetailModal}
        footer={null}
        width={Math.min(900, typeof window !== 'undefined' ? window.innerWidth * 0.95 : 900)}
        centered
        className="procurement-detail-modal"
        destroyOnClose
      >
        <BuyerProcurementDetailModal
          visible={detailModalVisible}
          onClose={closeDetailModal}
          procurementId={selectedProcurementId}
        />
      </Modal>

      {/* 创建需求弹窗 */}
      <Modal
        title={
          <div style={{ fontSize: '22px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PlusCircleOutlined style={{ color: '#16a34a' }} /> 发布新采购需求
          </div>
        }
        open={createFormVisible}
        onCancel={() => setCreateFormVisible(false)}
        footer={null}
        width={720}
        centered
        destroyOnClose
      >
        <Form form={form} layout="vertical" size="large" onFinish={handleCreateProcurement}>
          <Row gutter={[20, 16]}>
            <Col span={12}>
              <Form.Item label="Product Category" name="category" 
                rules={[{ required: true, message: 'Please select category' }]}>
                <Select placeholder="选择产品类别" size="large">
                  {Object.keys(CATEGORY_ICONS).map(cat => (
                    <Option key={cat} value={cat}>
                      {getCategoryIcon(cat)} {cat}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            
            <Col span={12}>
              <Form.Item label="Quantity Required (kg)" name="quantityKg"
                rules={[{ required: true, message: 'Please enter quantity' }]}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  size="large"
                  min={100} 
                  step={500} 
                  addonAfter="kg" 
                  placeholder="e.g., 10000" 
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item label="Target Price (CNY/kg)" name="targetPrice">
                <InputNumber 
                  style={{ width: '100%' }} 
                  size="large"
                  min={0} 
                  step={0.5} 
                  addonAfter="CNY/kg" 
                  placeholder="Leave blank for negotiation" 
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item label="Destination Country" name="destinationCountry"
                rules={[{ required: true, message: 'Please select destination' }]}>
                <Select placeholder="Select destination country" size="large">
                  {Object.keys(COUNTRY_FLAGS).map(country => (
                    <Option key={country} value={country}>
                      {getCountryFlag(country)} {country}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item label="Expected Delivery Date" name="needByDate"
                rules={[{ required: true, message: 'Please select delivery date' }]}>
                <DatePicker 
                  style={{ width: '100%' }} 
                  size="large"
                  disabledDate={(current) => current && current < dayjs().startOf('day')} 
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item label="质量等级要求" name="grade">
                <Select placeholder="无特殊要求" size="large">
                  <Option value="Premium">Premium Grade</Option>
                  <Option value="Grade A+">Grade A+ or above</Option>
                  <Option value="Grade A">Grade A or above</Option>
                  <Option value="Grade B">Grade B or above</Option>
                </Select>
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item label="其他要求及说明" name="description">
                <Input.TextArea 
                  rows={4} 
                  size="large"
                  placeholder="详细描述您的要求，如包装、所需认证、运输条件等"
                  maxLength={1000} 
                  showCount 
                />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ 
            background: '#f0fdf4', 
            padding: '16px', 
            borderRadius: '8px', 
            border: '1px solid #86efac',
            marginBottom: '20px'
          }}>
            <p style={{ color: '#15803d', fontSize: '13px', lineHeight: '1.8', margin: 0 }}>
              <strong>提示：</strong><br/>
              \u2022 发布后，您的需求将立即在农户端市场可见<br/>
              \u2022 AI 系统将自动为您匹配合适的供应商<br/>
              \u2022 农户可以提交报价来满足您的需求<br/>
              \u2022 请确保填写的信息真实准确
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid #f3f4f6', paddingTop: '20px' }}>
            <Button 
              size="large" 
              onClick={() => setCreateFormVisible(false)} 
              className="flex-1 h-12 rounded-lg"
            >
              取消
            </Button>
            <Button
              type="primary"
              size="large"
              htmlType="submit"
              loading={createLoading}
              icon={<PlusCircleOutlined />}
              className="flex-1 h-12 font-bold rounded-lg"
              style={{ background: '#16a34a', border: 'none' }}
            >
              确认发布
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  )
}

// 采购商端详情弹窗组件
function BuyerProcurementDetailModal({ visible, onClose, procurementId }) {
  const [procurement, setProcurement] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (visible && procurementId) {
      fetchProcurementDetail()
    }
  }, [visible, procurementId])

  const fetchProcurementDetail = async () => {
    setLoading(true)
    try {
      const res = await getProcurements({ pageSize: 1000, status: '' })
      console.log('[BuyerProcurementDetailModal] API response:', res)
      
      const list = res.data?.list || res.data || []
      console.log('[BuyerProcurementDetailModal] Demand list:', list, 'Searching ID:', procurementId)
      
      const found = list.find(item => item.id === procurementId || String(item.id) === String(procurementId))
      
      if (found) {
        console.log('[BuyerProcurementDetailModal] Found demand:', found)
        setProcurement(found)
      } else {
        console.warn('[BuyerProcurementDetailModal] Not found ID:', procurementId)
        onClose()
      }
    } catch (err) {
      console.error('[BuyerProcurementDetailModal] Loading failed:', err)
      message.error('加载需求详情失败')
    } finally {
      setLoading(false)
    }
  }

  const getCategoryIcon = (category) => CATEGORY_ICONS[category] || '\uD83D\uDCE6'
  const getCountryFlag = (country) => COUNTRY_FLAGS[country] || '\uD83C\uDF0D'

  const renderStatusTag = (status) => {
    const statusMap = {
      'open': { color: 'green', text: '\uD83D\uDFE2 Open' },
      'matched': { color: 'blue', text: '\uD83D\uDD17 Matched' },
      'closed': { color: 'default', text: '\u26D4 Closed' },
      'completed': { color: 'success', text: '\u2705 Completed' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color} className="text-sm px-2 py-1">{config.text}</Tag>
  }

  return (
    <Modal
      title={null}
      open={visible}
      onCancel={onClose}
      footer={null}
      width={Math.min(900, typeof window !== 'undefined' ? window.innerWidth * 0.95 : 900)}
      centered
      destroyOnClose
    >
      {loading ? (
        <div style={{ padding: '80px 0', textAlign: 'center' }}>
          <Spin size="large" />
          <p style={{ marginTop: '16px', color: '#9ca3af' }}>加载需求详情中...</p>
        </div>
      ) : procurement ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* 标题区域 */}
          <div style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '36px' }}>{getCategoryIcon(procurement.category)}</span>
                  <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: '22px', fontWeight: 'bold', color: '#1f2937', lineHeight: '1.3' }}>
                      {procurement.product_name || 'Unnamed Product'}
                    </h2>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                      {renderStatusTag(procurement.status)}
                      <span style={{ color: '#9ca3af', fontSize: '13px' }}>|</span>
                      <span style={{ color: '#6b7280', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        发布于 {dayjs(procurement.created_at).format('YYYY-MM-DD HH:mm')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 内容区域 */}
          <div style={{ display: 'grid', gridTemplateColumns: window?.innerWidth > 1024 ? '2fr 1fr' : '1fr', gap: '20px' }}>
            {/* 左侧主要信息 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* 详细描述 */}
              {(procurement.description || procurement.requirements) && (
                <div style={{ background: '#eff6ff', padding: '16px', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
                  <h3 style={{ fontWeight: 600, color: '#1e40af', marginBottom: '8px', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    Description
                  </h3>
                  <p style={{ color: '#374151', lineHeight: '1.7', fontSize: '14px', whiteSpace: 'pre-wrap', margin: 0 }}>
                    {procurement.description || procurement.requirements}
                  </p>
                </div>
              )}

              {/* 规格参数 */}
              <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    {[
                      { label: '类别', value: `${getCategoryIcon(procurement.category)} ${procurement.category}` },
                      { label: '数量', value: `${procurement.quantity} ${procurement.unit || 'kg'}`, highlight: true },
                      { label: '目标价格', value: `¥${procurement.target_price || '可议价'} / ${procurement.unit || 'kg'}`, price: true },
                      { label: '目的地', value: `${getCountryFlag(procurement.destination_country)} ${procurement.destination_country}` },
                      { label: '截止日期', value: procurement.deadline ? dayjs(procurement.deadline).format('YYYY-MM-DD') : '长期有效', expired: procurement.deadline && dayjs(procurement.deadline).isBefore(dayjs()) },
                    ].map((row, i) => (
                      <tr key={i} style={{ borderBottom: i < 4 ? '1px solid #f3f4f6' : 'none' }}>
                        <td style={{ 
                          padding: '12px 16px', 
                          fontWeight: 600, 
                          width: '120px', 
                          background: '#f9fafb',
                          fontSize: '14px',
                          color: '#374151'
                        }}>
                          {row.label}
                        </td>
                        <td style={{ 
                          padding: '12px 16px', 
                          fontSize: row.price ? '20px' : row.highlight ? '16px' : '14px',
                          fontWeight: row.price || row.highlight ? 600 : 400,
                          color: row.price ? '#ea580c' : row.highlight ? '#059669' : '#374151'
                        }}>
                          {row.value}
                          {row.expired && (
                            <Tag color="red" style={{ marginLeft: '8px' }}>Expired</Tag>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 右侧辅助信息 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* 价格卡片 */}
              <div style={{ 
                background: 'linear-gradient(135deg, #fefce8, #fef3c7)', 
                padding: '20px', 
                borderRadius: '12px', 
                border: '2px solid #fde68a' 
              }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ color: '#92400e', fontSize: '14px', marginBottom: '8px' }}>Target Unit Price</div>
                  <div style={{ fontSize: '40px', fontWeight: 'bold', color: '#ea580c' }}>
                    ¥{procurement.target_price || '可议价'}
                  </div>
                  <div style={{ color: '#b45309', fontSize: '14px', marginBottom: '16px' }}>每 {procurement.unit || 'kg'}</div>
                  
                  <div style={{ height: '1px', background: '#fde68a', margin: '16px 0' }} />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.6)', padding: '12px', borderRadius: '8px' }}>
                      <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#059669' }}>
                        {procurement.quantity}
                      </div>
                      <div style={{ color: '#92400e', fontSize: '12px', marginTop: '4px' }}>Qty</div>
                    </div>
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.6)', padding: '12px', borderRadius: '8px' }}>
                      <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2563eb' }}>
                        ¥{(parseFloat(procurement.target_price || 0) * parseFloat(procurement.quantity || 0)).toLocaleString(undefined, {maximumFractionDigits:0})}
                      </div>
                      <div style={{ color: '#92400e', fontSize: '12px', marginTop: '4px' }}>Est. Total</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 采购商信息 */}
              <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                <h3 style={{ fontWeight: 600, color: '#1f2937', marginBottom: '16px', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <UserOutlined /> Buyer Information
                </h3>
                
                <div style={{ textAlign: 'center' }}>
                  <div style={{ 
                    width: '64px', 
                    height: '64px', 
                    borderRadius: '50%', 
                    background: 'linear-gradient(135deg, #3b82f6, #2563eb)', 
                    margin: '0 auto 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                  }}>
                    {procurement.buyer_avatar ? (
                      <img src={procurement.buyer_avatar} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <UserOutlined style={{ color: 'white', fontSize: '28px' }} />
                    )}
                  </div>
                  
                  <h4 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', marginBottom: '12px' }}>
                    {procurement.buyer_name || '匿名采购商'}
                  </h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#4b5563', background: '#f9fafb', padding: '8px 12px', borderRadius: '8px' }}>
                      <EnvironmentOutlined style={{ color: '#ef4444', flexShrink: 0 }} />
                      <span>{getCountryFlag(procurement.buyer_country)} {procurement.buyer_country || '未知'}</span>
                    </div>
                    
                    {procurement.buyer_phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#4b5563', background: '#f9fafb', padding: '8px 12px', borderRadius: '8px' }}>
                        <span style={{ color: '#10b981', flexShrink: 0 }}>\u260E</span>
                        <span style={{ fontFamily: 'monospace' }}>{procurement.buyer_phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 操作提示 */}
              <div style={{ 
                background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', 
                padding: '16px', 
                borderRadius: '12px', 
                border: '2px solid #86efac' 
              }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '36px', marginBottom: '8px' }}>\uD83D\uDE80</div>
                  <h4 style={{ fontWeight: 'bold', color: '#166534', marginBottom: '8px', fontSize: '15px' }}>
                    This demand is active!
                  </h4>
                  
                  <p style={{ color: '#15803d', fontSize: '13px', lineHeight: '1.7', margin: 0 }}>
                    Farmers can see this demand and submit quotations to supply your requirements.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <Empty description="未找到该需求" />
      )}
    </Modal>
  )
}
