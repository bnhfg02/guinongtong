import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Card, Row, Col, Button, Input, Select, Tag, Badge, Spin, Empty, message, Modal, InputNumber, Space } from 'antd'
import { 
  SearchOutlined, FilterOutlined, ShoppingCartOutlined, 
  EnvironmentOutlined, ClockCircleOutlined, DollarOutlined,
  EyeOutlined, PlusCircleOutlined, ArrowRightOutlined,
  UserOutlined, ReloadOutlined, LoadingOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getProcurements, matchProcurement } from '@/api/procurement'
import useAuthStore from '@/store/useAuthStore'
import ProcurementDetailModal from './ProcurementDetail'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const { Option } = Select

// 本地存储 key（与采购商端共享）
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

// 品类图标映射（针对农户友好）
const CATEGORY_ICONS = {
  '沃柑': '🍊',
  '砂糖橘': '🍊',
  '脐橙': '🍊',
  '柚子': '🍋',
  '苹果': '🍎',
  '香蕉': '🍌',
  '芒果': '🥭',
  '荔枝': '🫒',
  '龙眼': '🫒',
  '菠萝': '🍍',
  '西瓜': '🍉',
  '葡萄': '🍇',
  '草莓': '🍓',
  '猕猴桃': '🥝',
  '火龙果': '🐲',
  '榴莲': '🟡',
  '山竹': '🟣',
  '百香果': '🔮',
  '柠檬': '🍋',
  '红枣': '🔴',
  '核桃': '🌰',
  '板栗': '🌰',
  '花生': '🥜',
  '八角': '⭐',
  '桂皮': '🌿',
  '茶叶': '🍵',
  '其他': '📦',
}

// 国家/地区国旗映射
const COUNTRY_FLAGS = {
  '越南': '🇻🇳',
  '泰国': '🇹🇭',
  '马来西亚': '🇲🇾',
  '新加坡': '🇸🇬',
  '印度尼西亚': '🇮🇩',
  '菲律宾': '🇵🇭',
  '中国': '🇨🇳',
  '老挝': '🇱🇦',
  '柬埔寨': '🇰🇭',
  '缅甸': '🇲🇲',
}

export default function ProcurementMarket() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const listRef = useRef(null)
  
  // 详情弹窗状态
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedProcurementId, setSelectedProcurementId] = useState(null)
  
  // 状态管理
  const [procurements, setProcurements] = useState([])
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
    status: ''  // 改为空字符串，获取所有状态的需求
  })
  
  // 匹配弹窗
  const [matchModalVisible, setMatchModalVisible] = useState(false)
  const [selectedProcurement, setSelectedProcurement] = useState(null)
  const [matchForm, setMatchForm] = useState({
    offer_price: '',
    offer_quantity: '',
    message: ''
  })
  const [matching, setMatching] = useState(false)

  // 初始化示例数据（仅当本地存储为空时）
  useEffect(() => {
    const existing = getLocalProcurements()
    if (existing.length === 0) {
      console.log('[FarmerProcurementMarket] 初始化示例数据')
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData))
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
      console.log('[ProcurementMarket] API响应:', res)
      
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
      console.warn('[ProcurementMarket] 加载失败:', err)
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

  useEffect(() => {
    fetchProcurements(1)
  }, [fetchProcurements])

  // 下拉刷新处理
  const handleRefresh = async () => {
    await fetchProcurements(1, true)
    message.success('✅ 刷新成功')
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
      // 距离底部100px时触发加载
      if (scrollHeight - scrollTop - clientHeight < 100) {
        loadMore()
      }
    }

    const listElement = listRef.current
    if (listElement) {
      listElement.addEventListener('scroll', handleScroll)
      return () => listElement.removeEventListener('scroll', handleScroll)
    }
  }, [hasMore, loadingMore, loading, pagination.current])

  // 打开详情弹窗
  const openDetailModal = (procurementId) => {
    console.log('[ProcurementMarket] 点击产品卡片，ID:', procurementId)
    setSelectedProcurementId(procurementId)
    setDetailModalVisible(true)
    console.log('[ProcurementMarket] 弹窗状态已更新:', { detailModalVisible: true, selectedProcurementId: procurementId })
  }

  // 关闭详情弹窗
  const closeDetailModal = () => {
    console.log('[ProcurementMarket] 关闭详情弹窗')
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

  // 分页处理
  const handlePageChange = (page) => {
    fetchProcurements(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 打开匹配弹窗
  const openMatchModal = (procurement) => {
    if (!user) {
      message.warning('请先登录')
      navigate('/login')
      return
    }
    
    setSelectedProcurement(procurement)
    setMatchForm({
      offer_price: procurement.target_price || '',
      offer_quantity: procurement.quantity || '',
      message: ''
    })
    setMatchModalVisible(true)
  }

  // 提交匹配响应
  const handleSubmitMatch = async () => {
    if (!matchForm.offer_price || !matchForm.offer_quantity) {
      message.warning('请填写报价和可供数量')
      return
    }
    
    setMatching(true)
    try {
      await matchProcurement(selectedProcurement.id, matchForm)
      message.success('✅ 报价提交成功！采购商将收到您的报价')
      setMatchModalVisible(false)
    } catch (err) {
      console.error('[ProcurementMarket] 提交匹配失败:', err)
      message.error(err.response?.data?.message || '提交失败，请稍后重试')
    } finally {
      setMatching(false)
    }
  }

  // 获取品类图标
  const getCategoryIcon = (category) => {
    return CATEGORY_ICONS[category] || CATEGORY_ICONS['其他']
  }

  // 获取国家国旗
  const getCountryFlag = (country) => {
    return COUNTRY_FLAGS[country] || '🌏'
  }

  // 格式化时间
  const formatTime = (time) => {
    if (!time) return ''
    return dayjs(time).fromNow()
  }

  // 渲染状态标签
  const renderStatusTag = (status) => {
    const statusMap = {
      'open': { color: 'green', text: '采购中' },
      'matched': { color: 'blue', text: '已匹配' },
      'closed': { color: 'default', text: '已关闭' },
      'completed': { color: 'success', text: '已完成' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color} className="text-sm">{config.text}</Tag>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面标题栏 - 移动端优化 */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-500 text-white py-4 md:py-6 px-4 md:px-6 mb-6 rounded-2xl shadow-lg">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2 flex items-center gap-3">
                <ShoppingCartOutlined style={{ fontSize: '28px', fontSize: '32px' }} />
                采购需求市场
              </h1>
              <p className="text-green-100 text-base md:text-lg hidden sm:block">
                📢 实时查看采购商发布的采购需求，找到合适的买家！
              </p>
            </div>
            
            {/* 刷新按钮 */}
            <Button
              icon={refreshing ? <LoadingOutlined /> : <ReloadOutlined />}
              onClick={handleRefresh}
              loading={refreshing}
              className="bg-white/20 border-white/30 text-white hover:bg-white/30 h-12 w-12 md:w-auto md:px-6 rounded-xl"
              size="large"
            >
              <span className="hidden md:inline">刷新</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 pb-8" ref={listRef} style={{ maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
        {/* 搜索和筛选区域 - 移动端优化 */}
        <Card className="mb-6 rounded-xl shadow-md" bodyStyle={{ padding: '16px' }}>
          <Row gutter={[12, 12]} align="middle">
            <Col xs={24} sm={24} md={8}>
              <Input
                size="large"
                placeholder="🔍 搜索产品名称或描述..."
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
                placeholder="📂 选择品类"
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
                placeholder="📊 需求状态"
                value={filters.status || undefined}
                onChange={(value) => handleFilterChange('status', value)}
                className="w-full rounded-lg"
              >
                <Option value="">📋 全部状态</Option>
                <Option value="open">🟢 采购中</Option>
                <Option value="matched">🔵 已匹配</Option>
                <Option value="completed">✅ 已完成</Option>
              </Select>
            </Col>

            <Col xs={24} sm={24} md={8}>
              <Button
                type="primary"
                size="large"
                icon={<SearchOutlined />}
                onClick={handleSearch}
                block
                className="h-11 md:h-12 text-base md:text-lg font-bold rounded-lg"
                style={{ background: '#16a34a', border: 'none' }}
              >
                🔍 搜索需求
              </Button>
            </Col>
          </Row>
        </Card>

        {/* 统计信息 - 响应式网格 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
          {[
            { label: '总需求数', value: pagination.total, icon: '📋', color: 'from-blue-500 to-blue-600' },
            { label: '采购中', value: procurements.filter(p => p.status === 'open').length, icon: '🟢', color: 'from-green-500 to-green-600' },
            { label: '今日新增', value: Math.min(5, procurements.length), icon: '🆕', color: 'from-orange-500 to-orange-600' },
            { label: '平均单价', value: `¥${procurements.length > 0 ? (procurements.reduce((sum, p) => sum + (parseFloat(p.target_price) || 0), 0) / procurements.length).toFixed(2) : '0.00'}`, icon: '💰', color: 'from-purple-500 to-purple-600' },
          ].map((stat, i) => (
            <div key={i} className={`bg-gradient-to-r ${stat.color} text-white p-3 md:p-4 rounded-xl shadow-md`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white/80 text-xs md:text-sm">{stat.label}</div>
                  <div className="text-xl md:text-2xl font-bold mt-1">{stat.value}</div>
                </div>
                <div className="text-3xl md:text-4xl opacity-80">{stat.icon}</div>
              </div>
            </div>
          ))}
        </div>

        {/* 采购需求列表 */}
        {loading ? (
          <div className="text-center py-20">
            <Spin size="large" />
            <p className="mt-4 text-gray-500 text-base md:text-lg">正在加载采购需求...</p>
          </div>
        ) : procurements.length === 0 ? (
          <Empty
            description={
              <div className="py-8">
                <div className="text-5xl md:text-6xl mb-4">📭</div>
                <p className="text-lg md:text-xl text-gray-600 font-medium mb-2">暂无采购需求</p>
                <p className="text-gray-400 text-sm md:text-base">
                  当前没有符合条件的采购需求<br/>
                  请尝试调整筛选条件或稍后再来查看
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
                    className="h-full hover:shadow-xl transition-all duration-300 cursor-pointer rounded-xl border-2 border-transparent hover:border-green-400 overflow-hidden"
                    onClick={() => openDetailModal(item.id)}
                    bodyStyle={{ padding: '0' }}
                    hoverable
                  >
                    {/* 卡片头部 - 品类和状态 */}
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 md:p-4 border-b border-green-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl md:text-3xl">{getCategoryIcon(item.category)}</span>
                        {renderStatusTag(item.status)}
                      </div>
                      <h3 className="text-base md:text-lg font-bold text-gray-800 line-clamp-1">
                        {item.product_name || '未命名产品'}
                      </h3>
                      </div>

                    {/* 卡片内容 */}
                    <div className="p-3 md:p-4 space-y-2 md:space-y-3">
                      {/* 目的地和数量 */}
                      <div className="flex items-center justify-between text-sm md:text-base">
                        <div className="flex items-center gap-1 md:gap-2 text-gray-700">
                          <EnvironmentOutlined className="text-red-500" style={{ fontSize: '14px' }} />
                          <span className="truncate max-w-[100px] md:max-w-none">{getCountryFlag(item.destination_country)} {item.destination_country || '未知'}</span>
                        </div>
                        <div className="font-bold text-blue-600 text-sm md:text-base">
                          {item.quantity}{item.unit || 'kg'}
                        </div>
                      </div>

                      {/* 价格信息 */}
                      <div className="bg-yellow-50 p-2 md:p-3 rounded-lg border border-yellow-200">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600 flex items-center gap-1 text-xs md:text-sm">
                            <DollarOutlined /> 目标价格:
                          </span>
                          <span className="text-lg md:text-xl font-bold text-orange-600">
                            ¥{item.target_price || '面议'}/{item.unit || 'kg'}
                          </span>
                        </div>
                      </div>

                      {/* 截止时间 */}
                      {item.deadline && (
                        <div className="flex items-center gap-2 text-xs md:text-sm text-gray-500">
                          <ClockCircleOutlined />
                          <span>截止：{dayjs(item.deadline).format('YYYY-MM-DD')}</span>
                        </div>
                      )}

                      {/* 发布时间 */}
                      <div className="text-xs text-gray-400">
                        🕐 发布于 {formatTime(item.created_at)}
                      </div>

                      {/* 采购商信息 */}
                      <div className="flex items-center justify-between pt-2 md:pt-3 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <UserOutlined className="text-blue-500" style={{ fontSize: '14px' }} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs md:text-sm font-medium text-gray-700 truncate">
                              {item.buyer_name || '匿名采购商'}
                            </div>
                            <div className="text-xs text-gray-400">
                              {getCountryFlag(item.buyer_country)} {item.buyer_country || ''}
                            </div>
                          </div>
                        </div>
                        
                        {item.status === 'open' && (
                          <Button
                            type="primary"
                            size="small"
                            icon={<PlusCircleOutlined />}
                            onClick={(e) => {
                              e.stopPropagation()
                              openMatchModal(item)
                            }}
                            className="rounded-lg font-bold text-xs md:text-sm"
                            style={{ background: '#16a34a', border: 'none' }}
                          >
                            我要供货
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>

            {/* 加载更多提示 */}
            {hasMore && !loading && (
              <div className="mt-6 text-center">
                <Button
                  loading={loadingMore}
                  onClick={loadMore}
                  size="large"
                  className="px-12 h-12 rounded-xl text-base font-medium"
                  style={{ background: '#f0fdf4', color: '#16a34a', border: '2px solid #86efac' }}
                >
                  {loadingMore ? '加载中...' : '加载更多需求 ↓'}
                </Button>
              </div>
            )}

            {!hasMore && procurements.length > pagination.pageSize && (
              <div className="mt-6 text-center py-4 bg-gray-100 rounded-xl">
                <p className="text-gray-500 text-base">✅ 已加载全部 {pagination.total} 条采购需求</p>
              </div>
            )}

            {/* 分页器 - 保留作为备选方案 */}
            {pagination.total > pagination.pageSize && false && (
              <div className="mt-8 flex justify-center">
                {/* 简化版分页 - 农户友好 */}
                <div className="flex items-center gap-4 bg-white px-6 py-3 rounded-xl shadow-md">
                  <Button
                    disabled={pagination.current <= 1}
                    onClick={() => handlePageChange(pagination.current - 1)}
                    className="rounded-lg"
                  >
                    ← 上一页
                  </Button>
                  
                  <span className="text-lg font-medium text-gray-700 min-w-[120px] text-center">
                    第 {pagination.current} / {Math.ceil(pagination.total / pagination.pageSize)} 页
                  </span>
                  
                  <Button
                    disabled={pagination.current >= Math.ceil(pagination.total / pagination.pageSize)}
                    onClick={() => handlePageChange(pagination.current + 1)}
                    type="primary"
                    className="rounded-lg"
                    style={{ background: '#16a34a', border: 'none' }}
                  >
                    下一页 →
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 匹配报价弹窗 */}
      <Modal
        title={
          <div className="text-xl font-bold">
            💼 供应报价 - {selectedProcurement?.product_name}
          </div>
        }
        open={matchModalVisible}
        onCancel={() => setMatchModalVisible(false)}
        footer={null}
        width={520}
        centered
        className="rounded-xl"
      >
        {selectedProcurement && (
          <div className="space-y-4">
            {/* 采购需求摘要 */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-600">品类：</span><strong>{getCategoryIcon(selectedProcurement.category)} {selectedProcurement.category}</strong></div>
                <div><span className="text-gray-600">数量：</span><strong>{selectedProcurement.quantity}{selectedProcurement.unit}</strong></div>
                <div><span className="text-gray-600">目标价：</span><strong className="text-orange-600">¥{selectedProcurement.target_price}/{selectedProcurement.unit}</strong></div>
                <div><span className="text-gray-600">目的地：</span><strong>{getCountryFlag(selectedProcurement.destination_country)} {selectedProcurement.destination_country}</strong></div>
              </div>
            </div>

            {/* 报价表单 */}
            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-gray-700 mb-2">
                  💰 您的报价（元/{selectedProcurement.unit}）<span className="text-red-500">*</span>
                </label>
                <InputNumber
                  size="large"
                  placeholder="请输入您的报价"
                  value={matchForm.offer_price}
                  onChange={(value) => setMatchForm({ ...matchForm, offer_price: value })}
                  className="w-full rounded-lg"
                  min={0}
                  precision={2}
                  step={0.5}
                  addonAfter={`元/${selectedProcurement.unit}`}
                />
              </div>

              <div>
                <label className="block text-base font-medium text-gray-700 mb-2">
                  📦 可供数量（{selectedProcurement.unit}）<span className="text-red-500">*</span>
                </label>
                <InputNumber
                  size="large"
                  placeholder="您能提供的数量"
                  value={matchForm.offer_quantity}
                  onChange={(value) => setMatchForm({ ...matchForm, offer_quantity: value })}
                  className="w-full rounded-lg"
                  min={0}
                  addonAfter={selectedProcurement.unit}
                />
              </div>

              <div>
                <label className="block text-base font-medium text-gray-700 mb-2">
                  📝 补充说明（选填）
                </label>
                <Input.TextArea
                  rows={3}
                  placeholder="介绍一下您的产品优势、品质特点等..."
                  value={matchForm.message}
                  onChange={(e) => setMatchForm({ ...matchForm, message: e.target.value })}
                  maxLength={300}
                  showCount
                  className="rounded-lg"
                />
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                size="large"
                onClick={() => setMatchModalVisible(false)}
                className="flex-1 rounded-lg h-12 text-base"
              >
                取消
              </Button>
              <Button
                type="primary"
                size="large"
                icon={<ArrowRightOutlined />}
                loading={matching}
                onClick={handleSubmitMatch}
                className="flex-1 rounded-lg h-12 text-base font-bold"
                style={{ background: '#16a34a', border: 'none' }}
              >
                提交报价 ✓
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* 采购需求详情弹窗 */}
      <ProcurementDetailModal
        visible={detailModalVisible}
        onClose={closeDetailModal}
        procurementId={selectedProcurementId}
      />
    </div>
  )
}
