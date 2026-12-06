import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Card, Button, Tag, Descriptions, Image, Row, Col, Spin, message, Empty, Divider } from 'antd'
import { ArrowLeftOutlined, EditOutlined, ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import OptimizedProductImage from '@/components/OptimizedProductImage'  // 优化版图片组件

// ✅ 智能处理图片 URL：自动补全后端基础路径（与其他页面保持一致）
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

// ✅ 清洗 cover_image：只过滤真正无效的数据（空值/base64/blob/SVG）
// 注意：不过度过滤，让 OptimizedProductImage 组件的超时机制和 fallback 处理剩余情况
const getValidCoverImage = (product) => {
  const raw = product.cover_image || ''
  
  // 空值直接返回 null
  if (!raw || raw.trim() === '') return null
  
  // 过滤 base64 数据（太长且不是真正的产品照片）
  if (raw.startsWith('data:')) return null
  
  // 过滤 blob URL（临时URL，不可靠）
  if (raw.startsWith('blob:')) return null
  
  // 过滤 SVG 数据（可能是流程图等非产品图片内容）
  if (raw.includes('<svg') || raw.includes('xmlns=') || raw.endsWith('.svg')) {
    console.warn('[ProductDetail] ⚠️ 检测到SVG数据，已过滤:', raw.substring(0, 60))
    return null
  }
  
  // 解析并补全基础路径 — 让浏览器尝试加载所有有效URL
  return resolveImageUrl(raw)
}

// ✅ 从 images JSON 数组中提取并解析有效的图片 URL 列表
// 只过滤确定无效的格式，其余交给浏览器+超时机制处理
const getResolvedImages = (product) => {
  if (!Array.isArray(product.images)) return []
  
  return product.images
    .map(img => {
      // 兼容多种格式：对象 { url: '...' } 或纯字符串
      const rawUrl = (img && typeof img === 'object') ? (img.url || img.thumbUrl || '') : (typeof img === 'string' ? img : '')
      
      if (!rawUrl || !rawUrl.trim()) return null
      
      // 过滤 base64 数据
      if (rawUrl.startsWith('data:')) return null
      
      // 过滤 blob URL
      if (rawUrl.startsWith('blob:')) return null
      
      // 过滤 SVG 内容
      if (rawUrl.includes('<svg') || rawUrl.includes('xmlns=')) return null
      
      // 解析并返回完整URL
      return resolveImageUrl(rawUrl)
    })
    .filter(Boolean)  // 移除 null 值
}

export default function FarmerProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 演示数据（用于Fallback）
  const DEMO_PRODUCT = {
    id: 'demo-1',
    name_zh: '沃柑 特级',
    name_en: 'Wogan Orange Premium Grade A',
    name_vi: 'Cam Wogan Đặc Biệt Cấp A',
    name_th: 'ส้มวอกั่นพรีเมียมระดับA',
    category: '沃柑',
    grade: '特级',
    price: 9.5,
    unit: 'kg',
    stock: 5000,
    min_order_qty: 500,
    origin: '广西桂林市阳朔县',
    originDetail: '广西桂林市阳朔县白沙镇',
    cover_image: null,
    images: [],
    status: 'active',
    certifications: ['有机认证', '绿色食品', '地理标志产品'],
    hs_code: '0805900090',
    description: '自家果园种植的沃柑特级，果大皮薄肉厚多汁，甜度高水分足。采用有机种植方式，不使用化学农药和化肥。',
    description_zh: '自家果园种植的沃柑特级，果大皮薄肉厚多汁，甜度高水分足。采用有机种植方式，不使用化学农药和化肥。',
    farmer_name: '张三 (农户)',
    farmer_country: '中国',
    farmer_city: '桂林市',
    view_count: 128,
    inquiry_count: 23,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      setError(null)
      
      try {
        console.log('[ProductDetail] 加载商品详情:', id)

        // 如果是演示ID，直接使用演示数据
        if (id?.startsWith('demo-')) {
          console.log('[ProductDetail] 使用演示数据')
          setProduct(DEMO_PRODUCT)
          setLoading(false)
          return
        }

        // 尝试从API获取
        try {
          const { getProduct } = await import('@/api/products')
          const res = await getProduct(id)
          
          console.log('[ProductDetail] API响应:', res)
          
          if (res && (res.data || res.id)) {
            setProduct(res.data || res)
          } else {
            throw new Error('Invalid response format')
          }
          
        } catch (apiErr) {
          console.warn('[ProductDetail] API调用失败，使用演示数据:', apiErr.message)
          setError(apiErr)
          setProduct(DEMO_PRODUCT)
          message.info({
            content: t('productDetail.demoMode', '当前为示例展示模式'),
            duration: 3
          })
        }

      } catch (err) {
        console.error('[ProductDetail] 加载失败:', err)
        setError(err)
        
        // 使用演示数据作为最终fallback
        setProduct(DEMO_PRODUCT)
        
        message.warning({
          content: t('productDetail.loadFailed', '加载详情失败，显示示例数据'),
          duration: 4
        })
      } finally {
        setLoading(false)
      }
    }
    
    fetchProduct()
  }, [id, t])

  // 手动刷新
  const handleRefresh = () => {
    console.log('[ProductDetail] 刷新商品详情')
    setProduct(null)
    setLoading(true)
    setError(null)
    
    // 重新触发useEffect
    window.location.reload()
  }

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '80px 0' }}>
      <Spin size="large" />
      <p style={{ marginTop: '16px', color: '#9ca3af' }}>正在加载商品详情...</p>
    </div>
  )

  if (!product) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 0' }}>
        <Empty
          description={
            <div>
              <p style={{ color: '#6b7280', marginBottom: '12px' }}>商品不存在或已被删除</p>
              <Button type="primary" icon={<ArrowLeftOutlined />} onClick={() => {
                const searchParams = new URLSearchParams(location.search)
                const fromMarket = searchParams.get('from') === 'market'
                navigate(fromMarket ? '/farmer/product-market' : '/farmer/products')
              }}>
                返回{searchParams.get('from') === 'market' ? '农产品市场' : '我的产品'}
              </Button>
            </div>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    )
  }

  const certs = Array.isArray(product.certifications) ? product.certifications : []
  const images = getResolvedImages(product)  // ✅ 使用解析后的有效图片 URL 列表
  const price = parseFloat(product.price) || parseFloat(product.priceUnit) || 0
  const stock = parseInt(product.stock) || parseInt(product.stockQty) || 0
  const isDemo = product.id?.startsWith('demo-')

  // 分类图标映射
  const getCategoryIcon = (category) => {
    const icons = {
      '沃柑': '🍊', '八角': '⭐', '罗汉果': '🟤', 
      '芒果': '🥭', '六堡茶': '🍵', '沙田柚': '🍈'
    }
    return icons[category] || '🌾'
  }

  return (
    <div>
      {/* 头部 */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Button icon={<ArrowLeftOutlined />} onClick={() => {
          const searchParams = new URLSearchParams(location.search)
          const fromMarket = searchParams.get('from') === 'market'
          if (fromMarket) {
            navigate('/farmer/product-market')
          } else {
            navigate('/farmer/products')
          }
        }}>
          返回
        </Button>
        
        <h2 className="text-2xl font-bold text-gray-700 m-0 flex items-center gap-2">
          <span>{getCategoryIcon(product.category)}</span>
          {product.name_zh || product.nameZh || product.displayName || '未命名商品'}
        </h2>
        
        <Tag color={(product.status === 'active' || product.status === 'approved') ? 'green' : 'orange'}>
          {(product.status === 'active' || product.status === 'approved') ? '已上架' : 
           product.status === 'pending' ? '审核中' : 
           product.status === 'draft' ? '草稿' : product.status}
        </Tag>

        {isDemo && (
          <Tag color="orange">示例数据</Tag>
        )}

        {error && !isDemo && (
          <Button 
            size="small" 
            icon={<ReloadOutlined />}
            onClick={handleRefresh}
          >
            重试
          </Button>
        )}
      </div>

      {/* 主要内容 */}
      <Row gutter={[24, 24]}>
        {/* 左侧：图片区域 */}
        <Col xs={24} lg={10}>
          <Card className="rounded-xl overflow-hidden" bodyStyle={{ padding: 16 }}>
            {/* 主图 - 立即加载（不使用懒加载），确保用户一点进来就能看到图片 */}
            <OptimizedProductImage
              src={getValidCoverImage(product)}  // ✅ 使用清洗后的有效 URL
              alt={product.displayName || product.name_zh || '商品主图'}
              height={320}
              objectFit="contain"  // 详情页使用contain，完整展示图片
              fallbackIcon={getCategoryIcon(product.category)}
              fallbackText="暂无图片"
              showLoading={true}
              lazy={false}  // ✅ 主图立即加载，不使用懒加载
              priority="high"  // ✅ 浏览器最高加载优先级
              style={{ borderRadius: 12, marginBottom: 12 }}
            />

            {/* 优化的缩略图 - 使用cover保持美观 */}
            {images.length > 0 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                {images.slice(0, 5).map((imgUrl, i) => (
                  <OptimizedProductImage
                    key={i}
                    src={imgUrl}
                    alt={`商品图片 ${i + 1}`}
                    width={72}
                    height={72}
                    objectFit="cover"
                    showLoading={true}
                    style={{ borderRadius: 8, cursor: 'pointer' }}
                    onClick={() => {
                      // 点击缩略图可预览大图
                      window.open(imgUrl, '_blank')
                    }}
                  />
                ))}
              </div>
            )}

            {/* 操作按钮 */}
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              {!isDemo && (
                <Button 
                  type="primary" 
                  icon={<EditOutlined />}
                  block
                  onClick={() => navigate(`/farmer/products/edit/${id}`)}
                  style={{ background: '#16a34a', border: 'none', borderRadius: 8 }}
                >
                  编辑商品信息
                </Button>
              )}
              {isDemo && (
                <Button 
                  type="primary"
                  block
                  onClick={() => navigate('/farmer/products/add')}
                  style={{ background: '#16a34a', border: 'none', borderRadius: 8 }}
                >
                  发布类似商品
                </Button>
              )}
            </div>
          </Card>
        </Col>

        {/* 右侧：详细信息 */}
        <Col xs={24} lg={14}>
          <Card className="rounded-xl" style={{ borderColor: '#e8f5e9' }} title={
            <span style={{ fontSize: 16, fontWeight: 600 }}>
              📋 商品详细信息
            </span>
          }>
            <Descriptions column={1} size="middle" labelStyle={{ width: 100, color: '#6b7280' }}>
              
              {/* 基本信息 */}
              <Descriptions.Item label="产品名称">
                <div>
                  <strong style={{ fontSize: 15 }}>{product.name_zh || product.nameZh}</strong>
                  {product.name_en && <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{product.name_en}</div>}
                </div>
              </Descriptions.Item>

              <Descriptions.Item label="分类等级">
                <div style={{ display: 'flex', gap: 8 }}>
                  <Tag color="blue">{product.category || '未分类'}</Tag>
                  {product.grade && <Tag color="green">{product.grade}</Tag>}
                </div>
              </Descriptions.Item>

              <Divider style={{ margin: '12px 0' }} />

              {/* 价格与库存 */}
              <Descriptions.Item label="单价">
                <span style={{ fontSize: 22, fontWeight: 'bold', color: '#16a34a' }}>
                  ¥{price.toFixed(2)}
                </span>
                <span style={{ fontSize: 14, color: '#6b7280', marginLeft: 4 }}>/{product.unit || 'kg'}</span>
                
                {product.min_order_qty && (
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                    起订量：{product.min_order_qty} {product.unit || 'kg'}
                  </div>
                )}
              </Descriptions.Item>

              <Descriptions.Item label="库存">
                <span style={{ 
                  fontSize: 16, 
                  fontWeight: 600, 
                  color: stock > 1000 ? '#16a34a' : stock > 0 ? '#f59e0b' : '#dc2626' 
                }}>
                  {stock.toLocaleString()} {product.unit || 'kg'}
                </span>
                <span style={{ marginLeft: 8, fontSize: 12, color: stock > 100 ? '#16a34a' : '#dc2626' }}>
                  {stock > 1000 ? '库存充足' : stock > 100 ? '库存较少' : stock > 0 ? '库存紧张' : '缺货'}
                </span>
              </Descriptions.Item>

              <Divider style={{ margin: '12px 0' }} />

              {/* 产地与认证 */}
              <Descriptions.Item label="产地">
                <span>{product.origin || product.originDetail || '未知产地'}</span>
              </Descriptions.Item>

              <Descriptions.Item label="认证资质">
                {certs.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {certs.map((cert, i) => (
                      <Tag key={i} color="green" style={{ margin: 0 }}>{cert}</Tag>
                    ))}
                  </div>
                ) : (
                  <Tag color="default">暂无认证</Tag>
                )}
              </Descriptions.Item>

              <Descriptions.Item label="HS编码">
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: 4 }}>
                  {product.hs_code || product.hsCode || '—'}
                </code>
              </Descriptions.Item>

              <Divider style={{ margin: '12px 0' }} />

              {/* 供应商信息 */}
              <Descriptions.Item label="供应商">
                <div>
                  <strong>{product.farmer_name || product.farmerName || '未知农户'}</strong>
                  {product.farmer_city && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                    📍 {product.farmer_country || ''} {product.farmer_city || ''}
                  </div>}
                </div>
              </Descriptions.Item>

              {/* 数据统计 */}
              <Descriptions.Item label="数据统计">
                <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                  <span>👁️ 浏览 {product.view_count || product.viewCount || 0}</span>
                  <span>💬 询价 {product.inquiry_count || product.inquiryCount || 0}</span>
                </div>
              </Descriptions.Item>

              {/* 描述信息（如果有） */}
              {product.description_zh || product.description && (
                <>
                  <Divider style={{ margin: '12px 0' }} />
                  <Descriptions.Item label="商品描述" span={1}>
                    <div style={{ 
                      lineHeight: 1.7, 
                      color: '#374151',
                      whiteSpace: 'pre-wrap',
                      maxHeight: 200,
                      overflowY: 'auto',
                      padding: '8px 12px',
                      background: '#f9fafb',
                      borderRadius: 6,
                    }}>
                      {product.description_zh || product.description}
                    </div>
                  </Descriptions.Item>
                </>
              )}

            </Descriptions>
          </Card>
        </Col>
      </Row>

      {/* 底部提示（如果是演示数据） */}
      {isDemo && (
        <div style={{
          marginTop: 20,
          padding: '14px 20px',
          background: '#fffbeb',
          border: '1px solid #fde68a',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          fontSize: 13,
          color: '#92400e',
        }}>
          <span style={{ fontSize: 18, flexShrink: 0 }}>💡</span>
          <div>
            <strong>示例说明：</strong>您正在查看的是示例商品数据。
            这有助于了解商品详情页的布局和信息展示方式。
            点击上方"发布类似商品"按钮，开始创建您的真实农产品！
          </div>
        </div>
      )}
    </div>
  )
}
