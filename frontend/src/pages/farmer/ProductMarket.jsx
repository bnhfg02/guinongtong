import React, { useState, useEffect, useCallback } from 'react'
import { Card, Row, Col, Button, Input, Select, Tag, Badge, Spin, Empty, message, Tabs, Statistic, Progress, Table, Tooltip, Avatar } from 'antd'
import {
  ShoppingCartOutlined, RiseOutlined, FallOutlined,
  LineChartOutlined, BarChartOutlined,
  EyeOutlined, StarOutlined, FireOutlined,
  DollarOutlined, BoxPlotOutlined, TeamOutlined,
  SearchOutlined, EnvironmentOutlined, PlusCircleOutlined,
  ReloadOutlined, ApiOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getMarketProducts, getMarketStats, getMarketCategories, refreshMarketData } from '@/api/market'
import useAuthStore from '@/store/useAuthStore'
import OptimizedProductImage from '@/components/OptimizedProductImage'  // 优化版图片组件
import UltimateImageDiagnose from '@/components/UltimateImageDiagnose'  // 终极诊断组件
import APIDiagnostic from '@/components/APIDiagnostic'
import dayjs from 'dayjs'

const { Option } = Select

// 分类颜色和图标映射
const CATEGORY_CONFIG = {
  '沃柑': { color: '#f97316', icon: '🍊' },
  '八角': { color: '#8b5cf6', icon: '⭐' },
  '罗汉果': { color: '#78716c', icon: '🟤' },
  '芒果': { color: '#eab308', icon: '🥭' },
  '六堡茶': { color: '#059669', icon: '🍵' },
  '沙田柚': { color: '#84cc16', icon: '🍈' },
}

const getCategoryColor = (category) => {
  return CATEGORY_CONFIG[category]?.color || '#6b7280'
}

const getCategoryIcon = (category) => {
  return CATEGORY_CONFIG[category]?.icon || '🌾'
}

// ✅ 智能处理图片 URL：补全基础路径 + 验证有效性
const resolveImageUrl = (src) => {
  if (!src || typeof src !== 'string') return ''
  
  // 已是完整 URL
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('blob:')) {
    return src
  }
  
  // 相对路径，补全后端基础 URL
  if (src.startsWith('/')) {
    const baseUrl = import.meta.env?.VITE_API_BASE || 'http://localhost:3001'
    const cleanBaseUrl = baseUrl.replace(/\/+$/, '')
    return `${cleanBaseUrl}${src}`
  }
  
  return src
}

// ✅ 清洗商品图片数据：只过滤真正无效的数据（空值/base64/blob）
const getValidCoverImage = (product) => {
  const raw = product.cover_image || ''
  
  // 空值直接返回 null
  if (!raw || raw.trim() === '') return null
  
  // 过滤 base64 数据（通常不是产品照片）
  if (raw.startsWith('data:')) return null
  
  // 过滤 blob URL（临时URL，不可靠）
  if (raw.startsWith('blob:')) return null
  
  // 解析并补全基础路径
  return resolveImageUrl(raw)
}

// 农产品分类配置（使用i18n）
const getProductCategories = (t) => [
  { key: 'all', name: t('farmer.productMarket.allProducts'), icon: '\uD83C\uDF4E', color: '#16a34a' },
  { key: 'citrus', name: t('farmer.productMarket.citrusFruits'), icon: '\uD83C\uDF4A', color: '#f97316' },
  { key: 'tropical', name: t('farmer.productMarket.tropical'), icon: '\uD83E\uDD6D', color: '#eab308' },
  { key: 'spices', name: t('farmer.productMarket.spicesHerbs'), icon: '\u2B50', color: '#8b5cf6' },
  { key: 'tea', name: t('farmer.productMarket.tea'), icon: '\uD83C\uDF75', color: '#059669' },
  { key: 'dried', name: t('farmer.productMarket.driedGoods'), icon: '\uD83C\uDF45', color: '#dc2626' },
]

// 模拟市场数据
const MOCK_MARKET_DATA = {
  trends: {
    overall: '+5.2%',
    citrus: '+3.8%',
    tropical: '-2.1%',
    spices: '+12.5%',
    tea: '+1.9%'
  },
  hotProducts: [
    { id: 1, name: 'Wogan Orange (Premium)', price: 9.5, change: +0.3, volume: '50,000kg', trend: 'up' },
    { id: 2, name: 'Shatang Mandarin', price: 7.2, change: -0.5, volume: '35,000kg', trend: 'down' },
    { id: 3, name: 'Star Anise (Grade A)', price: 52.0, change: +2.1, volume: '8,000kg', trend: 'up' },
    { id: 4, name: 'Luohan Guo', price: 85.0, change: +5.0, volume: '12,000kg', trend: 'up' },
    { id: 5, name: 'Mango (Thai)', price: 12.5, change: -1.2, volume: '25,000kg', trend: 'down' },
  ],
  priceComparison: {
    current: {
      avg: 28.5,
      min: 4.5,
      max: 85.0
    },
    lastWeek: {
      avg: 27.1,
      min: 4.2,
      max: 82.0
    },
    lastMonth: {
      avg: 26.8,
      min: 4.0,
      max: 80.0
    }
  }
}

export default function ProductMarket() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { user } = useAuthStore()
  
  // 状态管理
  const [products, setProducts] = useState([])
  const [stats, setStats] = useState(null)  // 市场统计数据
  const [categories, setCategories] = useState([])  // 分类列表
  const [loading, setLoading] = useState(false)
  const [activeCategory, setActiveCategory] = useState('all')
  const [activeTab, setActiveTab] = useState('market')
  const [sortBy, setSortBy] = useState('newest')  // 默认最新
  const [retryCount, setRetryCount] = useState(0)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)  // 最后更新时间
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true)  // 自动刷新开关
  const [usingFallback, setUsingFallback] = useState(false)  // 是否使用演示数据
  const [showDiagnostic, setShowDiagnostic] = useState(false)  // 是否显示API诊断工具
  const [diagnoseMode, setDiagnoseMode] = useState(false)  // 🔴 图片诊断模式（默认关闭）

  // 筛选条件
  const [filters, setFilters] = useState({
    keyword: '',
    category: '',
    priceRange: '',
    origin: ''
  })

  // 模拟数据（用于演示和fallback）
  const DEMO_PRODUCTS = [
    {
      id: 'demo-1',
      name_zh: '沃柑 特级',
      name_en: 'Wogan Orange Premium',
      category: '沃柑',
      grade: '特级',
      price: 9.5,
      unit: 'kg',
      stock: 5000,
      min_order_qty: 500,
      origin: '广西桂林',
      cover_image: null,
      images: [],
      farmer_name: '张三 (农户)',
      farmer_country: '中国',
      status: 'active',
      created_at: new Date().toISOString(),
      isOwner: false,
      isActive: true,
      inStock: true,
      formattedPrice: '¥9.50',
      displayName: '沃柑 特级',
      displayDescription: '自家果园种植的沃柑特级，果大皮薄肉厚多汁，甜度高水分足。',
    },
    {
      id: 'demo-2',
      name_zh: '八角 一级',
      name_en: 'Star Anise Grade A',
      category: '八角',
      grade: '一级',
      price: 52.0,
      unit: 'kg',
      stock: 800,
      min_order_qty: 100,
      origin: '广西南宁',
      cover_image: null,
      images: [],
      farmer_name: '李四 (农户)',
      farmer_country: '中国',
      status: 'active',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      isOwner: false,
      isActive: true,
      inStock: true,
      formattedPrice: '¥52.00',
      displayName: '八角 一级',
      displayDescription: '广西正宗八角，香味浓郁，品质上乘，适合调味和药用。',
    },
    {
      id: 'demo-3',
      name_zh: '芒果 金煌芒',
      name_en: 'Mango Golden',
      category: '芒果',
      grade: '特级',
      price: 12.5,
      unit: 'kg',
      stock: 3000,
      min_order_qty: 200,
      origin: '广西百色',
      cover_image: null,
      images: [],
      farmer_name: '王五 (农户)',
      farmer_country: '中国',
      status: 'active',
      created_at: new Date(Date.now() - 172800000).toISOString(),
      isOwner: false,
      isActive: true,
      inStock: true,
      formattedPrice: '¥12.50',
      displayName: '芒果 金煌芒',
      displayDescription: '金煌芒果实硕大，果肉金黄，香甜多汁，纤维少。',
    }
  ]

  // 加载市场数据（带重试机制和fallback）
  const fetchProducts = useCallback(async (isRetry = false) => {
    if (isRetry) {
      setRetryCount(prev => prev + 1)
    }

    setLoading(true)
    setError(null)

    console.log('[ProductMarket] ════════════════════════════════════')
    console.log('[ProductMarket] 🚀 开始加载市场数据...')
    console.log('[ProductMarket] 📋 当前筛选:', { activeCategory, filters, sortBy })

    try {
      // 并行加载商品列表、统计数据、分类信息
      const [productsRes, statsRes, categoriesRes] = await Promise.allSettled([
        getMarketProducts({
          pageSize: 20,
          category: activeCategory !== 'all' ? activeCategory : undefined,
          keyword: filters.keyword || undefined,
          sortBy: sortBy,
        }),
        getMarketStats(),
        getMarketCategories().catch(() => null),  // 分类接口失败不阻塞
      ])

      // 处理商品列表响应
      if (productsRes.status === 'fulfilled') {
        const res = productsRes.value
        console.log('[ProductMarket] ✅ Products API 原始响应:', res)
        console.log('[ProductMarket] 📊 响应类型:', typeof res, Array.isArray(res) ? '数组' : '对象')
        console.log('[ProductMarket] 🔍 完整res结构:', JSON.stringify(res).substring(0, 500))

        let list = []
        let parseSuccess = false

        // ══════════════════════════════════════
        // 策略1: 标准分页格式 { data: { list: [...] } }
        // ══════════════════════════════════════
        if (!parseSuccess && res && typeof res === 'object' && !Array.isArray(res)) {
          console.log('[ProductMarket] 📋 尝试策略1: 对象格式')

          // 检查各种可能的嵌套路径
          const possiblePaths = [
            { path: 'res.data.list', value: res?.data?.list },
            { path: 'res.data', value: res?.data },
            { path: 'res.list', value: res?.list },
            { path: 'res.result', value: res?.result },
            { path: 'res.items', value: res?.items },
          ]

          for (const p of possiblePaths) {
            console.log(`[ProductMarket]   检查 ${p.path}:`, 
              Array.isArray(p.value) ? `✅ 数组(${p.value.length}项)` : typeof p.value)

            if (Array.isArray(p.value) && p.value.length > 0) {
              list = p.value
              parseSuccess = true
              console.log(`[ProductMarket] ✅ 成功! 使用 ${p.path}, 数量: ${list.length}`)
              break
            }
          }

          // 如果所有路径都不是有效数组，尝试找任何数组字段
          if (!parseSuccess && res.data) {
            console.log('[ProductMarket] 📋 尝试递归查找数组...')
            const findArrays = (obj, depth = 0) => {
              if (depth > 3 || !obj) return []
              if (Array.isArray(obj) && obj.length > 0 && obj[0]?.id) return obj
              if (typeof obj === 'object') {
                for (const key of Object.keys(obj)) {
                  const result = findArrays(obj[key], depth + 1)
                  if (result.length > 0) return result
                }
              }
              return []
            }
            const found = findArrays(res)
            if (found.length > 0) {
              list = found
              parseSuccess = true
              console.log(`[ProductMarket] ✅ 递归找到数组! 数量: ${list.length}`)
            }
          }
        }

        // ══════════════════════════════════════
        // 策略2: 直接数组 [...]
        // ══════════════════════════════════════
        if (!parseSuccess && Array.isArray(res)) {
          list = res
          parseSuccess = true
          console.log('[ProductMarket] ✅ 策略2成功: 响应是数组, 数量:', list.length)
        }

        // ══════════════════════════════════════
        // 最终结果处理
        // ══════════════════════════════════════
        console.log('[ProductMarket] 📈 解析结果:', {
          success: parseSuccess,
          count: Array.isArray(list) ? list.length : 0,
          isList: Array.isArray(list),
          type: typeof list
        })

        // 强制使用解析到的数据（即使为空也不fallback到演示数据）
        if (parseSuccess || statsTotal > 0) {
          setProducts(Array.isArray(list) ? list : [])
          setUsingFallback(false)
          
          if (parseSuccess && list.length > 0) {
            message.success({
              content: `✅ 成功加载 ${list.length} 个真实商品`,
              duration: 3,
              key: 'products-loaded'
            })
          } else if (statsTotal > 0 && (!Array.isArray(list) || list.length === 0)) {
            // 有统计数据但列表为空 - 显示警告但不使用演示数据
            console.error('[ProductMarket] 🔴 数据不一致警告')
            message.warning({
              content: `⚠️ 统计显示${statsTotal}个商品，但列表为空`,
              duration: 5,
              key: 'data-inconsistency'
            })
          }
        } else {
          // 🔴 关键修复：区分首次加载和自动刷新
          if (isInitialLoad) {
            // 首次加载且API确实无数据 → 使用演示数据（带默认图片）
            console.log('[ProductMarket] 🔄 首次加载使用演示数据')
            list = DEMO_PRODUCTS.map(product => ({
              ...product,
              // 为演示数据设置默认图片，避免显示空白
              cover_image: product.cover_image || '/uploads/products/32811742-48bd-43c2-8067-34c70eea2b35.jpg'
            }))
            setProducts(list)
            setUsingFallback(true)
          } else {
            // 🔴 自动刷新时：保留现有数据，不替换为空/演示数据！
            console.warn('[ProductMarket] ⚠️ 自动刷新获取数据失败，保留当前显示的数据')
            // 不执行 setProducts()，保持现有商品列表不变
          }
        }

      } else {
        // API调用失败
        console.error('[ProductMarket] ❌ Products API 失败:', productsRes.reason)
        console.error('[ProductMarket] ❌ 错误详情:', {
          message: productsRes.reason?.message,
          code: productsRes.reason?.code,
          status: productsRes.reason?.response?.status,
          isAuthError: productsRes.reason?.response?.status === 401
        })

        // 区分认证错误和其他错误
        if (productsRes.reason?.response?.status === 401) {
          console.warn('[ProductMarket] 🔒 认证失败(401)，需要重新登录')
          message.warning({
            content: '⚠️ 登录已过期，请刷新页面重新登录',
            duration: 5,
            key: 'market-auth-error'
          })
        }

        // 🔴 关键修复：区分首次加载和自动刷新
        if (isInitialLoad) {
          // 首次加载API失败 → 使用演示数据（带默认图片）
          console.log('[ProductMarket] 🔄 首次加载失败，使用演示数据')
          setProducts(DEMO_PRODUCTS.map(product => ({
            ...product,
            cover_image: product.cover_image || '/uploads/products/32811742-48bd-43c2-8067-34c70eea2b35.jpg'
          })))
          setUsingFallback(true)
        } else {
          // 自动刷新时API失败 → 保留现有数据，不替换！
          console.warn('[ProductMarket] ⚠️ 自动刷新API调用失败，保留当前显示的数据')
        }
      }

      // 处理统计响应
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data)
      } else {
        // 设置默认统计数据
        setStats({
          overview: {
            totalActive: DEMO_PRODUCTS.length,
            todayNew: 2,
          },
          lastUpdated: new Date().toISOString(),
        })
      }

      // 处理分类响应
      if (categoriesRes.status === 'fulfilled' && categoriesRes.value?.data) {
        setCategories(categoriesRes.value.data)
      }
      
      setLastUpdated(new Date())
      setRetryCount(0) // 成功后重置重试计数
      
    } catch (err) {
      console.error('[ProductMarket] Load failed:', {
        message: err.message,
        code: err.code,
        response: err.response?.data,
        status: err.response?.status,
        isNetworkError: !err.response && !!err.request
      })
      
      setError(err)
      
      // 使用演示数据作为最终fallback
      console.log('[ProductMarket] 所有尝试失败，使用演示数据')
      setProducts(DEMO_PRODUCTS)
      setStats({
        overview: {
          totalActive: DEMO_PRODUCTS.length,
          todayNew: 1,
        },
        lastUpdated: new Date().toISOString(),
      })
      
      // 根据错误类型显示提示（但不阻断用户体验）
      if (!err.response && err.request) {
        message.warning({
          content: t('farmer.productMarket.loadFailed'),
          duration: 4,
          style: { marginTop: '20vh' }
        })
      }
    } finally {
      setLoading(false)
    }
  }, [filters, activeCategory, sortBy, retryCount, t])

  // 初始加载 + 依赖变化时重新加载
  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])
  
  // 自动刷新机制（每30秒）
  useEffect(() => {
    if (!autoRefreshEnabled) return
    
    const interval = setInterval(() => {
      console.log('[ProductMarket] 自动刷新市场数据...')
      fetchProducts(false)  // 不计入重试计数
    }, 30000)  // 30秒刷新一次

    return () => clearInterval(interval)
  }, [autoRefreshEnabled, fetchProducts])
  
  // 手动重试
  const handleRetry = () => {
    console.log('[ProductMarket] Manual retry, attempt:', retryCount + 1)
    fetchProducts(true)
  }

  // 手动刷新
  const handleRefresh = async () => {
    setLoading(true)
    try {
      await refreshMarketData()
      message.success(t('market.refreshSuccess', '数据已刷新'))
      await fetchProducts(false)
    } catch (err) {
      console.warn('[ProductMarket] refresh failed:', err)
      // 预览模式下静默处理
    } finally {
      setLoading(false)
    }
  }

  // 分类切换处理
  const handleCategoryChange = (category) => {
    setActiveCategory(category)
    console.log('[ProductMarket] Category changed to:', category)
  }

  // 排序处理
  const handleSortChange = (value) => {
    setSortBy(value)
    let sorted = [...products]
    
    switch(value) {
      case 'price-asc':
        sorted.sort((a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0))
        break
      case 'price-desc':
        sorted.sort((a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0))
        break
      case 'newest':
        sorted.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        break
      default:
        // popular - 保持原顺序
        break
    }
    
    setProducts(sorted)
    message.success(`Sorted by ${value}`)
  }

  // 渲染价格走势图（简化版）
  const renderPriceChart = () => {
    const dataPoints = [65, 72, 68, 75, 82, 78, 85, 88, 84, 90, 87, 92]
    const maxValue = Math.max(...dataPoints)
    
    return (
      <div style={{ padding: '20px', background: 'white', borderRadius: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Price Index (30 Days)</h4>
          <Tag color="green" icon={<RiseOutlined />}>+5.2%</Tag>
        </div>
        
        <div style={{ height: '200px', display: 'flex', alignItems: 'flex-end', gap: '6px', padding: '10px 0', borderBottom: '2px solid #e5e7eb' }}>
          {dataPoints.map((value, index) => (
            <Tooltip title={`Day ${index + 1}: ${value}`} key={index}>
              <div
                style={{
                  flex: 1,
                  background: value > dataPoints[index - 1] ? '#10b981' : '#ef4444',
                  height: `${(value / maxValue) * 100}%`,
                  borderRadius: '4px 4px 0 0',
                  minHeight: '4px',
                  transition: 'all 0.3s',
                  cursor: 'pointer',
                  opacity: 0.8
                }}
                onMouseEnter={(e) => {
                  e.target.style.opacity = '1'
                  e.target.style.transform = 'scaleY(1.1)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.opacity = '0.8'
                  e.target.style.transform = 'scaleY(1)'
                }}
              />
            </Tooltip>
          ))}
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '12px', color: '#6b7280' }}>
          <span>30 days ago</span>
          <span>Today</span>
        </div>
      </div>
    )
  }

  // 渲染品类分布图
  const renderCategoryDistribution = () => {
    const categories = [
      { name: 'Citrus', percent: 35, count: 156, color: '#f97316' },
      { name: 'Spices', percent: 25, count: 112, color: '#8b5cf6' },
      { name: 'Tropical', percent: 22, count: 98, color: '#eab308' },
      { name: 'Tea', percent: 12, count: 54, color: '#059669' },
      { name: 'Others', percent: 6, count: 27, color: '#6b7280' },
    ]
    
    return (
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px' }}>
        <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 600 }}>
          <BarChartOutlined style={{ marginRight: '8px', color: '#2563eb' }} />
          Category Distribution
        </h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {categories.map((cat) => (
            <div key={cat.name}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '13px' }}>
                <span style={{ fontWeight: 500 }}>{cat.name}</span>
                <span style={{ color: '#6b7280' }}>{cat.count} items ({cat.percent}%)</span>
              </div>
              <div style={{ height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                <div 
                  style={{ 
                    width: `${cat.percent}%`, 
                    height: '100%', 
                    background: cat.color,
                    borderRadius: '4px',
                    transition: 'width 0.5s ease'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // 渲染热门产品排行
  const renderHotProducts = () => {
    const columns = [
      {
        title: 'Rank',
        dataIndex: 'rank',
        key: 'rank',
        width: 60,
        render: (_, __, index) => (
          <div style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: index < 3 ? ['#fef3c7', '#fee2e2', '#ede9fe'][index] : '#f3f4f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '12px',
            color: index < 3 ? ['#92400e', '#dc2626', '#7c3aed'][index] : '#6b7280'
          }}>
            {index + 1}
          </div>
        )
      },
      {
        title: 'Product',
        dataIndex: 'name',
        key: 'name',
        render: (text) => (
          <span style={{ fontWeight: 500, fontSize: '14px' }}>{text}</span>
        )
      },
      {
        title: 'Price (CNY/kg)',
        dataIndex: 'price',
        key: 'price',
        width: 120,
        sorter: (a, b) => a.price - b.price,
        render: (price) => (
          <span style={{ fontWeight: 600, color: '#ea580c', fontSize: '14px' }}>
            ¥{price?.toFixed(2)}
          </span>
        )
      },
      {
        title: 'Change',
        dataIndex: 'change',
        key: 'change',
        width: 100,
        render: (change) => (
          <span style={{
            color: change >= 0 ? '#16a34a' : '#dc2626',
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            {change >= 0 ? <RiseOutlined /> : <FallOutlined />}
            {Math.abs(change).toFixed(1)}%
          </span>
        )
      },
      {
        title: 'Volume',
        dataIndex: 'volume',
        key: 'volume',
        width: 110,
        render: (volume) => (
          <span style={{ color: '#4b5563', fontSize: '13px' }}>{volume}</span>
        )
      },
      {
        title: 'Action',
        key: 'action',
        width: 100,
        render: (_, record) => (
          <Button 
            type="primary" 
            size="small"
            onClick={() => navigate(`/farmer/products`)}
            style={{ background: '#2563eb', border: 'none', borderRadius: '6px' }}
          >
            View Details
          </Button>
        )
      }
    ]
    
    return (
      <Table
        dataSource={MOCK_MARKET_DATA.hotProducts}
        columns={columns}
        pagination={false}
        size="middle"
        rowKey="id"
        style={{ background: 'white', borderRadius: '12px' }}
      />
    )
  }

  // 渲染价格对比分析
  const renderPriceComparison = () => {
    const comparisonData = [
      { period: 'Current', avg: 28.5, min: 4.5, max: 85.0, range: 80.5 },
      { period: 'Last Week', avg: 27.1, min: 4.2, max: 82.0, range: 77.8 },
      { period: 'Last Month', avg: 26.8, min: 4.0, max: 80.0, range: 76.0 },
    ]
    
    return (
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px' }}>
        <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 600 }}>
          <BoxPlotOutlined style={{ marginRight: '8px', color: '#8b5cf6' }} />
          Price Comparison Analysis
        </h4>
        
        <Table
          dataSource={comparisonData}
          pagination={false}
          size="small"
          columns={[
            {
              title: 'Period',
              dataIndex: 'period',
              key: 'period',
              render: (text) => <strong>{text}</strong>
            },
            {
              title: 'Avg Price',
              dataIndex: 'avg',
              key: 'avg',
              render: (val) => <span style={{ color: '#ea580c', fontWeight: 600 }}>¥{val}</span>
            },
            {
              title: 'Min',
              dataIndex: 'min',
              key: 'min',
              render: (val) => <span style={{ color: '#16a34a' }}>¥{val}</span>
            },
            {
              title: 'Max',
              dataIndex: 'max',
              key: 'max',
              render: (val) => <span style={{ color: '#dc2626' }}>¥{val}</span>
            },
            {
              title: 'Price Range',
              dataIndex: 'range',
              key: 'range',
              render: (val) => `¥${val}`
            }
          ]}
          rowKey="period"
        />
        
        <div style={{ marginTop: '16px', padding: '12px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #86efac' }}>
          <p style={{ margin: 0, fontSize: '13px', color: '#15803d', lineHeight: '1.6' }}>
            <strong>Analysis:</strong> Market prices show an upward trend of 6.3% over the past month. 
            Citrus and spice categories leading the growth. Consider adjusting your pricing strategy accordingly.
          </p>
        </div>
      </div>
    )
  }

  // Tab内容配置
  const tabItems = [
    {
      key: 'market',
      label: (
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ShoppingCartOutlined /> {t('farmer.productMarket.marketOverview')}
        </span>
      ),
      children: (
        <div style={{ display: 'grid', gridTemplateColumns: window?.innerWidth > 1024 ? '2fr 1fr' : '1fr', gap: '20px' }}>
          {/* 左侧：产品列表 */}
          <div>
            {/* 分类导航 */}
            <Card className="mb-4 rounded-xl shadow-sm" styles={{ body: { padding: '12px' } }}>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                {getProductCategories(t).map(cat => (
                  <Button
                    key={cat.key}
                    type={activeCategory === cat.key ? 'primary' : 'default'}
                    size="small"
                    onClick={() => handleCategoryChange(cat.key)}
                    style={{
                      borderRadius: '20px',
                      whiteSpace: 'nowrap',
                      background: activeCategory === cat.key ? cat.color : undefined,
                      borderColor: activeCategory === cat.key ? cat.color : undefined,
                      color: activeCategory === cat.key ? 'white' : undefined
                    }}
                  >
                    <span style={{ marginRight: '4px' }}>{cat.icon}</span>
                    {cat.name}
                  </Button>
                ))}
              </div>
            </Card>

            {/* 筛选和排序 */}
            <Card className="mb-4 rounded-xl shadow-sm" styles={{ body: { padding: '12px' } }}>
              <Row gutter={[12, 12]} align="middle">
                <Col xs={24} sm={12} md={10}>
                  <Input
                    placeholder={t('farmer.productMarket.searchPlaceholder')}
                    prefix={<SearchOutlined />}
                    value={filters.keyword}
                    onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
                    allowClear
                    onPressEnter={fetchProducts}
                  />
                </Col>
                <Col xs={24} sm={12} md={14}>
                  <Select
                    value={sortBy}
                    onChange={handleSortChange}
                    style={{ width: '100%' }}
                    size="small"
                  >
                    <Option value="popular">{t('farmer.productMarket.mostPopular')}</Option>
                    <Option value="price-asc">{t('farmer.productMarket.priceLowHigh')}</Option>
                    <Option value="price-desc">{t('farmer.productMarket.priceHighLow')}</Option>
                    <Option value="newest">{t('farmer.productMarket.newest')}</Option>
                  </Select>
                </Col>
              </Row>
            </Card>

            {/* 产品列表 */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 0' }}>
                <Spin size="large" />
                <p style={{ marginTop: '12px', color: '#9ca3af' }}>{t('farmer.productMarket.loadingData')}</p>
              </div>
            ) : products.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                {products.slice(0, 9).map(product => (
                  <Card
                    key={product.id}
                    hoverable
                    className="rounded-xl overflow-hidden"
                    style={{ 
                      border: product.isOwner ? '2px solid #16a34a' : '1px solid #e5e7eb',
                      position: 'relative'
                    }}
                    onClick={() => navigate(`/farmer/products/${product.id}?from=market`)}
                    styles={{ body: { padding: 0 } }}
                  >
                    {product.isOwner && (
                      <div style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        background: '#16a34a',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        zIndex: 1,
                      }}>
                        我的商品
                      </div>
                    )}
                    {/* 优化的商品图片 - 保持原始质量，无裁剪无变形 */}
                    {diagnoseMode ? (
                      <UltimateImageDiagnose product={product} />
                    ) : (
                      <OptimizedProductImage
                        src={getValidCoverImage(product)}  // ✅ 使用清洗后的有效 URL
                        alt={product.displayName || product.name_zh || '农产品'}
                        height={160}
                        objectFit="cover"  // 商品卡片使用cover以保持美观
                        fallbackIcon={getCategoryIcon(product.category)}
                        lazy={true}
                        showLoading={true}
                        style={{ borderRadius: '8px 8px 0 0' }}
                      />
                    )}
                    <div style={{ padding: '12px' }}>
                      <h4 style={{ 
                        margin: '0 0 6px 0', 
                        fontSize: '15px', 
                        fontWeight: 600, 
                        color: '#1f2937',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {product.displayName || product.name_zh || product.nameZh || '未命名商品'}
                      </h4>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', fontSize: '12px', color: '#6b7280' }}>
                        <Tag color="blue" style={{ margin: 0 }}>{product.category || '未分类'}</Tag>
                        {product.grade && <Tag color="green" style={{ margin: 0 }}>{product.grade}</Tag>}
                        {product.inStock !== undefined && (
                          <span style={{ color: product.inStock ? '#16a34a' : '#dc2626' }}>
                            {product.stockStatus || (product.stock > 0 ? '有货' : '缺货')}
                          </span>
                        )}
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#ea580c' }}>
                          {product.formattedPrice || `¥${(product.price || 0).toFixed(2)}`}
                          <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: 'normal' }}>/kg</span>
                        </span>
                        <Tag color="green" style={{ borderRadius: '12px' }}>Active</Tag>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#6b7280' }}>
                        <EnvironmentOutlined />
                        <span>{product.origin || product.originDetail || 'Guangxi'}</span>
                        <span style={{ margin: '0 auto 0 8px' }}>|</span>
                        <EyeOutlined />
                        <span>View</span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <Empty 
                  description={t('farmer.productMarket.noProducts')}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
                {error && (
                  <div style={{ marginTop: 16 }}>
                    <Button 
                      type="primary" 
                      icon={<ReloadOutlined />}
                      onClick={handleRetry}
                      style={{ borderRadius: 8 }}
                    >
                      {t('farmer.productMarket.retry')} {retryCount > 0 && `(${retryCount})`}
                    </Button>
                  </div>
                )}
              </div>
            )}
            
            {products.length > 9 && (
              <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <Button 
                  type="primary" 
                  size="large"
                  onClick={() => navigate('/farmer/products')}
                  style={{ 
                    background: '#2563eb', 
                    border: 'none',
                    borderRadius: '8px',
                    paddingLeft: '32px',
                    paddingRight: '32px'
                  }}
                >
                  {t('farmer.productMarket.viewAllProducts', { count: products.length })}
                </Button>
              </div>
            )}
          </div>
          
          {/* 右侧：统计和分析 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* 市场概览统计 */}
            <Card className="rounded-xl shadow-sm">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Statistic
                    title={t('farmer.productMarket.marketOverview')}
                    value={stats?.overview?.totalActive || products.length}
                    suffix={t('farmer.productMarket.activeListings')}
                    styles={{ value: { color: '#16a34a', fontWeight: 'bold' } }}
                    prefix={<ShoppingCartOutlined style={{ marginRight: '8px' }} />}
                  />
                  {/* 数据源标识 */}
                  {usingFallback && (
                    <Tag color="warning" style={{ fontSize: 11, marginLeft: 8 }}>📋 示例数据</Tag>
                  )}
                  {!usingFallback && products.length > 0 && (
                    <Tag color="success" style={{ fontSize: 11, marginLeft: 8 }}>✅ 真实数据</Tag>
                  )}
                  {/* API诊断按钮 */}
                  <Tooltip title="点击查看API连接状态和诊断信息">
                    <Button
                      type="link"
                      size="small"
                      icon={<ApiOutlined />}
                      onClick={() => setShowDiagnostic(!showDiagnostic)}
                      style={{ marginLeft: 4, padding: '0 4px' }}
                    >
                      诊断
                    </Button>
                  </Tooltip>
                </div>
                <Button
                  icon={<ReloadOutlined />}
                  size="small"
                  onClick={handleRefresh}
                  loading={loading}
                  title={t('market.refresh', '刷新数据')}
                >
                  {lastUpdated ? dayjs(lastUpdated).format('HH:mm:ss') : ''}
                </Button>
              </div>
              <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                <div style={{ textAlign: 'center', padding: '12px', background: '#eff6ff', borderRadius: '8px' }}>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#2563eb' }}>
                    ¥{products.length > 0 
                      ? (products.reduce((sum, p) => sum + (parseFloat(p.price) || 0), 0) / products.length).toFixed(1)
                      : '28.5'
                    }
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>{t('farmer.productMarket.avgPrice')}</div>
                </div>
                <div style={{ textAlign: 'center', padding: '12px', background: '#f0fdf4', borderRadius: '8px' }}>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#16a34a' }}>+{stats?.overview?.todayNew || 2}%</div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>{t('farmer.productMarket.monthlyGrowth')}</div>
                </div>
              </div>
            </Card>
            
            {/* 快速操作 */}
            <Card className="rounded-xl shadow-sm">
              <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 600 }}>{t('farmer.productMarket.quickActions')}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Button 
                  icon={<PlusCircleOutlined />} 
                  block 
                  onClick={() => navigate('/farmer/products/add')}
                  style={{ height: '40px', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontWeight: 500 }}
                >
                  {t('farmer.productMarket.listNewProduct')}
                </Button>
                <Button 
                  icon={<EyeOutlined />} 
                  block 
                  onClick={() => navigate('/farmer/products')}
                  style={{ height: '40px', borderRadius: '8px' }}
                >
                  {t('farmer.productMarket.myProducts')}
                </Button>
                <Button 
                  icon={<LineChartOutlined />} 
                  block 
                  onClick={() => setActiveTab('trends')}
                  style={{ height: '40px', borderRadius: '8px' }}
                >
                  {t('farmer.productMarket.viewPriceTrends')}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )
    },
    {
      key: 'trends',
      label: (
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <LineChartOutlined /> {t('farmer.productMarket.priceTrends')}
        </span>
      ),
      children: (
        <div style={{ display: 'grid', gridTemplateColumns: window?.innerWidth > 1024 ? '2fr 1fr' : '1fr', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {renderPriceChart()}
            
            <Card className="rounded-xl shadow-sm">
              <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 600 }}>
                <RiseOutlined style={{ marginRight: '8px', color: '#16a34a' }} />
                Category Performance
              </h4>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {Object.entries(MOCK_MARKET_DATA.trends).filter(([key]) => key !== 'overall').map(([category, trend]) => (
                  <div key={category} style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    padding: '12px',
                    background: parseFloat(trend) >= 0 ? '#f0fdf4' : '#fef2f2',
                    borderRadius: '8px',
                    border: `1px solid ${parseFloat(trend) >= 0 ? '#86efac' : '#fecaca'}`
                  }}>
                    <span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{category}</span>
                    <span style={{ 
                      fontWeight: 700, 
                      fontSize: '16px',
                      color: parseFloat(trend) >= 0 ? '#16a34a' : '#dc2626',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      {parseFloat(trend) >= 0 ? <RiseOutlined /> : <FallOutlined />}
                      {trend}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {renderCategoryDistribution()}
            {renderPriceComparison()}
          </div>
        </div>
      )
    },
    {
      key: 'ranking',
      label: (
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <FireOutlined /> {t('farmer.productMarket.hotRankings')}
        </span>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {renderHotProducts()}
          
          <Card className="rounded-xl shadow-sm" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>🏆</div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 'bold', color: '#92400e' }}>
                Top Performer This Week
              </h3>
              <p style={{ margin: 0, color: '#b45309', fontSize: '15px', lineHeight: 1.6 }}>
                Star Anise (Grade A) leads the market with a <strong>+12.5%</strong> price surge!
              </p>
              <Button 
                type="primary" 
                size="large"
                style={{ 
                  marginTop: '16px',
                  background: '#f59e0b', 
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600
                }}
              >
                View Full Ranking
              </Button>
            </div>
          </Card>
        </div>
      )
    }
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
      {/* 页面标题 */}
      <div style={{ 
        background: 'linear-gradient(to right, #059669, #10b981)', 
        color: 'white', 
        padding: '24px', 
        marginBottom: '24px', 
        borderRadius: '16px',
        boxShadow: '0 10px 25px rgba(5, 150, 105, 0.3)'
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                🌾 {t('farmer.productMarket.title')}
                {/* 🔴 临时诊断模式切换按钮 */}
                <Button
                  size="small"
                  type={diagnoseMode ? 'primary' : 'default'}
                  danger={diagnoseMode}
                  onClick={() => setDiagnoseMode(!diagnoseMode)}
                  style={{ 
                    fontSize: 11, 
                    height: 24,
                    marginLeft: 8,
                  }}
                >
                  {diagnoseMode ? '🔍 诊断中' : '🔧 诊断模式'}
                </Button>
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '16px', margin: 0 }}>
                {t('farmer.productMarket.subtitle')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* API诊断工具面板 */}
      {showDiagnostic && (
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px', marginBottom: '16px' }}>
          <APIDiagnostic visible={showDiagnostic} onClose={() => setShowDiagnostic(false)} />
        </div>
      )}

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px', paddingBottom: '32px' }}>
        {/* Tab 导航 */}
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          type="card"
          size="large"
          items={tabItems}
          style={{ marginBottom: '20px' }}
        />

        {/* 底部快捷入口 */}
        <Card className="mt-6 rounded-xl shadow-md" style={{ background: 'linear-gradient(135deg, #ecfdf5, #f0fdf4)', borderColor: '#86efac' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '36px' }}>🚀</div>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#166534' }}>
                  {t('farmer.productMarket.readyToList')}
                </h3>
                <p style={{ margin: '4px 0 0 0', color: '#15803d', fontSize: '14px' }}>
                  {t('farmer.productMarket.joinPlatform')}
                </p>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <Button 
                size="large"
                onClick={() => navigate('/farmer/products/add')}
                style={{ 
                  background: '#16a34a', 
                  border: 'none',
                  borderRadius: '8px',
                  height: '44px',
                  paddingLeft: '24px',
                  paddingRight: '24px',
                  fontWeight: 600
                }}
              >
                {t('farmer.productMarket.listNow')}
              </Button>
              <Button 
                size="large"
                onClick={() => navigate('/farmer/procurement')}
                style={{ 
                  background: '#2563eb', 
                  border: 'none',
                  borderRadius: '8px',
                  height: '44px',
                  paddingLeft: '24px',
                  paddingRight: '24px',
                  fontWeight: 600
                }}
              >
                {t('farmer.productMarket.viewDemands')}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
