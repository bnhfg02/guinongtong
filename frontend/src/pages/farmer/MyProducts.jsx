import React, { useState, useEffect } from 'react'
import { Table, Card, Button, Tag, Image, Space, Input, Select, message, Spin, Empty, Tooltip } from 'antd'
import { PlusOutlined, SearchOutlined, EditOutlined, EyeOutlined, ReloadOutlined, ApiOutlined } from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getMarketProducts } from '@/api/market'
import useAuthStore from '@/store/useAuthStore'
import APIDiagnostic from '@/components/APIDiagnostic'

// ✅ 辅助函数：补全图片 URL 的基础路径
const resolveImageUrl = (src) => {
  if (!src || typeof src !== 'string') return ''
  
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('blob:')) {
    return src
  }
  
  if (src.startsWith('/')) {
    const baseUrl = import.meta.env?.VITE_API_BASE || 'http://localhost:3001'
    const cleanBaseUrl = baseUrl.replace(/\/+$/, '')
    return `${cleanBaseUrl}${src}`
  }
  
  return src
}

// 本地存储 key（与 AddProduct 共享）
const PRODUCTS_STORAGE_KEY = 'guinongtong-farmer-products'

// 从本地存储获取商品列表
const getLocalProducts = () => {
  try {
    return JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]')
  } catch (e) {
    return []
  }
}

export default function MyProducts() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const { user, isLoggedIn, token } = useAuthStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [dataSource, setDataSource] = useState('unknown')
  const [diagnosticInfo, setDiagnosticInfo] = useState(null)
  const [showDiagnostic, setShowDiagnostic] = useState(false)

  // 演示数据（用于Fallback）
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
      status: 'active',
      certifications: ['有机认证', '绿色食品'],
      view_count: 128,
      inquiry_count: 23,
      created_at: new Date().toISOString(),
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
      status: 'active',
      certifications: ['地理标志'],
      view_count: 89,
      inquiry_count: 15,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    }
  ]

  // 通用加载数据函数
  const loadProducts = async () => {
    console.log('[MyProducts] 🚀 开始加载商品列表...')
    setLoading(true)
    
    // 1. 先读取本地存储（优先！）
    let localProducts = []
    try {
      localProducts = getLocalProducts()
      console.log('[MyProducts] 📦 本地存储读取结果:', localProducts.length, '个商品')
      console.log('[MyProducts] 📦 本地存储数据:', localProducts)
    } catch (e) {
      console.error('[MyProducts] ❌ 读取本地存储失败:', e)
      localProducts = []
    }
    
    if (localProducts.length > 0) {
      console.log('[MyProducts] ✅ 使用本地存储数据')
      setData(localProducts)
      setDataSource('local')
      setLoading(false)
      return  // 有本地数据就直接使用，不需要等API
    } else {
      console.log('[MyProducts] 本地存储为空')
    }
    
    // 2. 再尝试API（不阻塞）
    try {
      const res = await getMarketProducts({ pageSize: 100, farmerId: user?.id })
      const list = res?.data?.list || res?.list || []
      if (list.length > 0) {
        console.log('[MyProducts] ✅ 使用API数据')
        setData(list)
        setDataSource('api')
      } else {
        console.log('[MyProducts] API没有返回数据，使用演示数据')
        setData(DEMO_PRODUCTS)
        setDataSource('demo')
      }
    } catch (e) {
      console.warn('[MyProducts] API失败:', e.message)
      console.log('[MyProducts] 使用演示数据')
      setData(DEMO_PRODUCTS)
      setDataSource('demo')
    } finally {
      setLoading(false)
    }
  }

  // ✅ 始终优先读取本地存储
  useEffect(() => {
    console.log('[MyProducts] 页面加载或路由变化，强制刷新数据')
    loadProducts()
  }, [user?.id, location.pathname])

  // ✅ 监听新产品发布事件
  useEffect(() => {
    const handleProductAdded = (e) => {
      console.log('[MyProducts] 📥 收到新商品添加事件:', e.detail)
      loadProducts()
    }

    window.addEventListener('farmer-product-added', handleProductAdded)
    return () => window.removeEventListener('farmer-product-added', handleProductAdded)
  }, [])

  // 手动刷新
  const handleRefresh = () => {
    console.log('[MyProducts] 手动刷新')
    setLoading(true)
    setError(null)
    loadProducts()
  }

  const filtered = data.filter(p => {
    const name = p.name_zh || p.nameZh || p.displayName || ''
    const matchSearch = !search || name.includes(search) || (p.category || '').includes(search)
    const pStatus = p.status
    const matchStatus = statusFilter === 'all' || pStatus === statusFilter ||
      (statusFilter === 'approved' && pStatus === 'active')
    return matchSearch && matchStatus
  })

  const statusColor = {
    active: 'green', approved: 'green', pending: 'orange',
    rejected: 'red', draft: 'default', offline: 'default', deleted: 'default'
  }
  const statusLabel = {
    active: '已上架', approved: '已上架', pending: '审核中',
    rejected: '未通过', draft: '草稿', offline: '已下架', deleted: '已删除'
  }

  const columns = [
    {
      title: '商品',
      dataIndex: 'name_zh',
      render: (_, record) => {
        // ✅ 使用解析后的完整 URL
        const imageUrl = resolveImageUrl(record.cover_image)
        
        return (
        <div className="flex items-center gap-3">
          <div 
            style={{ 
              width: 56, 
              height: 56, 
              borderRadius: 8,
              background: imageUrl 
                ? `url(${imageUrl}) center/cover` 
                : `linear-gradient(135deg, #f9731622, #f9731644)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24,
              flexShrink: 0
            }}
          >
            {!imageUrl && (
              <span>{(record.category || '🌾').includes('柑') ? '🍊' : 
                     (record.category || '🌾').includes('芒') ? '🥭' :
                     (record.category || '🌾').includes('茶') ? '🍵' : '🌾'}</span>
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="font-medium text-sm">{record.displayName || record.name_zh || record.nameZh || '未命名商品'}</div>
            <div className="text-xs text-gray-400 mt-1 flex items-center gap-2 flex-wrap">
              <Tag color="blue" style={{ margin: 0, fontSize: 10 }}>{record.category || '未分类'}</Tag>
              {record.grade && <Tag color="green" style={{ margin: 0, fontSize: 10 }}>{record.grade}</Tag>}
              <span>·</span>
              <span>{record.origin || record.originDetail || '未知产地'}</span>
            </div>
          </div>
        </div>
        )
      },
    },
    {
      title: '价格',
      dataIndex: 'price',
      render: (v, record) => {
        const price = v ?? record.priceUnit ?? 0
        const formattedPrice = `¥${parseFloat(price).toFixed(2)}`
        return <span className="text-green-600 font-bold text-base">{formattedPrice}/{record.unit || 'kg'}</span>
      },
      sorter: (a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0),
    },
    {
      title: '库存',
      dataIndex: 'stock',
      render: (v, record) => {
        const stock = v ?? record.stockQty ?? 0
        const stockNum = parseInt(stock) || 0
        let color = '#16a34a' // 绿色 - 充足
        if (stockNum < 100) color = '#dc2626' // 红色 - 缺货
        else if (stockNum < 1000) color = '#f59e0b' // 黄色 - 较少
        
        return (
          <span style={{ color, fontWeight: 600 }}>
            {stockNum.toLocaleString()} {record.unit || 'kg'}
          </span>
        )
      },
    },
    {
      title: '浏览/询价',
      render: (_, r) => (
        <span className="text-gray-500">
          {r.view_count ?? r.viewCount ?? 0} / {r.inquiry_count ?? r.inquiryCount ?? 0}
        </span>
      ),
    },
    {
      title: '认证',
      dataIndex: 'certifications',
      render: certs => {
        const certList = Array.isArray(certs) ? certs : []
        return (
          <div className="flex flex-wrap gap-1">
            {certList.map(c => (
              <Tag key={c} color="green" className="text-xs">{c}</Tag>
            ))}
            {certList.length === 0 && <Tag color="default">暂无认证</Tag>}
          </div>
        )
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: v => <Tag color={statusColor[v] || 'default'}>{statusLabel[v] || v}</Tag>,
    },
    {
      title: '操作',
      render: (_, record) => (
        <Space size="small">
          <Button 
            size="small" 
            icon={<EyeOutlined />} 
            onClick={() => {
              console.log('[MyProducts] 查看商品:', record.id, record.name_zh)
              // 如果是演示数据，显示提示
              if (record.id?.startsWith('demo-')) {
                message.info('这是示例商品，请发布真实商品后查看详情')
                return
              }
              navigate(`/farmer/products/${record.id}`)
            }}
          >
            查看
          </Button>
          <Button 
            size="small" 
            icon={<EditOutlined />} 
            type="primary" 
            ghost 
            onClick={() => {
              console.log('[MyProducts] 编辑商品:', record.id)
              if (record.id?.startsWith('demo-')) {
                message.info('这是示例商品，无法编辑')
                return
              }
              navigate(`/farmer/products/edit/${record.id}`)
            }}
          >
            编辑
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      {/* API诊断工具面板 */}
      {showDiagnostic && (
        <div style={{ marginBottom: 16 }}>
          <APIDiagnostic visible={showDiagnostic} onClose={() => setShowDiagnostic(false)} />
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h2 className="text-2xl font-bold text-gray-700 m-0">我的农产品</h2>
          {error && (
            <Button 
              size="small" 
              icon={<ReloadOutlined />} 
              onClick={handleRefresh}
              loading={loading}
            >
              刷新
            </Button>
          )}
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="large"
          onClick={() => navigate('/farmer/products/add')}
          style={{ background: '#16a34a', border: 'none', borderRadius: 10 }}
        >
          发布新产品
        </Button>
      </div>

      <Card className="rounded-xl" style={{ borderColor: '#e8f5e9' }}>
        {/* 筛选栏 */}
        <div className="flex gap-3 mb-4 flex-wrap">
          <Input
            placeholder="搜索产品名称或分类"
            prefix={<SearchOutlined />}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 240, borderRadius: 8 }}
            allowClear
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 140 }}
            options={[
              { value: 'all', label: '全部状态' },
              { value: 'approved', label: '已上架' },
              { value: 'pending', label: '审核中' },
              { value: 'draft', label: '草稿' },
            ]}
          />
          
          {/* 数据统计 */}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '16px', alignItems: 'center', fontSize: '14px', color: '#6b7280' }}>
            <span>共 <strong style={{ color: '#16a34a' }}>{filtered.length}</strong> 个商品</span>
            
            {/* 数据源标识 */}
            {dataSource === 'api' && (
              <Tag color="success" icon="✅" style={{ fontSize: 11 }}>真实数据</Tag>
            )}
            {dataSource === 'demo' && (
              <Tag color="warning" icon="📋" style={{ fontSize: 11 }}>示例数据</Tag>
            )}
            
            {/* 诊断信息（点击可展开） */}
            {diagnosticInfo && (
              <Tooltip title={
                <div style={{ maxWidth: 300 }}>
                  <div><strong>类型:</strong> {diagnosticInfo.type}</div>
                  {diagnosticInfo.errorType && <div><strong>错误:</strong> {diagnosticInfo.errorType}</div>}
                  {diagnosticInfo.errorMessage && <div><strong>消息:</strong> {diagnosticInfo.errorMessage}</div>}
                  {diagnosticInfo.suggestion && <div><strong>建议:</strong> {diagnosticInfo.suggestion}</div>}
                  {diagnosticInfo.responseTime && <div><strong>耗时:</strong> {diagnosticInfo.responseTime}ms</div>}
                  <div><strong>时间:</strong> {new Date(diagnosticInfo.timestamp).toLocaleTimeString()}</div>
                </div>
              }>
              <Tag
                color={diagnosticInfo.type === 'success' ? 'success' : diagnosticInfo.type === 'error' ? 'error' : 'default'}
                style={{ fontSize: 11, cursor: 'help' }}
              >
                🔍 诊断
              </Tag>
              </Tooltip>
            )}
            
            {/* API诊断工具按钮 */}
            <Tooltip title="点击打开API连接诊断面板">
              <Button
                type="link"
                size="small"
                icon={<ApiOutlined />}
                onClick={() => setShowDiagnostic(!showDiagnostic)}
                style={{ padding: '0 4px', marginLeft: 4 }}
              >
                API诊断
              </Button>
            </Tooltip>
          </div>
        </div>

        {/* 表格 */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <Spin size="large" />
            <p style={{ marginTop: '12px', color: '#9ca3af' }}>正在加载商品列表...</p>
          </div>
        ) : filtered.length > 0 ? (
          <Table
            dataSource={filtered}
            columns={columns}
            rowKey="id"
            loading={false}
            pagination={{ 
              pageSize: 10, 
              showTotal: total => `共 ${total} 个产品`,
              showSizeChanger: false,
              showQuickJumper: true,
            }}
            scroll={{ x: 1000 }}
            size="middle"
          />
        ) : (
          /* 空状态 */
          <Empty
            description={
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#6b7280', marginBottom: '8px' }}>
                  {search || statusFilter !== 'all' 
                    ? '没有找到符合条件的商品' 
                    : '您还没有发布任何商品'}
                </p>
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />}
                  onClick={() => navigate('/farmer/products/add')}
                  style={{ background: '#16a34a', border: 'none', borderRadius: 8 }}
                >
                  立即发布第一个产品
                </Button>
                {error && (
                  <div style={{ marginTop: '12px' }}>
                    <Button 
                      size="small" 
                      icon={<ReloadOutlined />}
                      onClick={handleRefresh}
                    >
                      重试加载
                    </Button>
                  </div>
                )}
              </div>
            }
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        )}
      </Card>

      {/* 底部提示（如果使用的是演示数据） */}
      {dataSource === 'demo' && !loading && (
        <div style={{
          marginTop: '16px',
          padding: '14px 20px',
          background: diagnosticInfo?.type === 'error' ? '#fef2f2' : '#fffbeb',
          border: `1px solid ${diagnosticInfo?.type === 'error' ? '#fecaca' : '#fde68a'}`,
          borderRadius: 10,
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px',
          fontSize: '13px',
          color: diagnosticInfo?.type === 'error' ? '#991b1b' : '#92400e',
        }}>
          <span style={{ fontSize: 18, flexShrink: 0 }}>
            {diagnosticInfo?.type === 'error' ? '⚠️' : '💡'}
          </span>
          <div style={{ flex: 1 }}>
            {diagnosticInfo?.type === 'error' ? (
              <>
                <strong>数据加载异常：</strong>
                <div style={{ marginTop: 4 }}>
                  {diagnosticInfo.errorMessage}
                  {diagnosticInfo.suggestion && (
                    <span> · {diagnosticInfo.suggestion}</span>
                  )}
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Button 
                    size="small" 
                    type="primary"
                    icon={<ReloadOutlined />}
                    onClick={handleRefresh}
                    style={{ background: '#16a34a', border: 'none', borderRadius: 6 }}
                  >
                    重新加载
                  </Button>
                  <span style={{ fontSize: 12, color: '#666' }}>
                    或启动后端服务后刷新页面
                  </span>
                </div>
              </>
            ) : (
              <>
                <strong>示例展示模式：</strong>当前显示的为示例商品数据，帮助您了解界面功能。
                点击上方<strong>"发布新产品"</strong>按钮，上架您的真实农产品后，将在此处显示真实数据。
              </>
            )}
          </div>
        </div>
      )}

      {/* 成功加载提示（可选，首次加载时显示） */}
      {dataSource === 'api' && diagnosticInfo && !loading && (
        <div style={{
          marginTop: '12px',
          padding: '10px 16px',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '12px',
          color: '#166534',
        }}>
          <span>✅</span>
          <span>
            <strong>{diagnosticInfo.message}</strong>
            {diagnosticInfo.responseTime && <span> · 耗时 {diagnosticInfo.responseTime}ms</span>}
          </span>
        </div>
      )}
    </div>
  )
}
