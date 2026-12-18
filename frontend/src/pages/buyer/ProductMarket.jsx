import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Input, Select, Tag, Button, Spin, Switch } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getProducts } from '@/api/products'
import useLanguageStore from '@/store/useLanguageStore'

// ✅ 本地存储 key（与 AddProduct 共享）
const PRODUCTS_STORAGE_KEY = 'guinongtong-farmer-products'

// 从本地存储获取商品列表
const getLocalProducts = () => {
  try {
    return JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]')
  } catch (e) {
    return []
  }
}

// ✅ 智能处理图片 URL：自动补全后端基础路径（与农户端保持一致）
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

// ✅ 清洗商品图片数据：确保 URL 有效，无效则返回 null
const getValidCoverImage = (product) => {
  const raw = product.cover_image || product.coverImage || ''
  
  if (!raw) return null
  
  const resolved = resolveImageUrl(raw)
  
  if (resolved === (import.meta.env?.VITE_API_BASE || 'http://localhost:3001')) {
    return null
  }
  
  if (resolved.startsWith('https://images.unsplash.com/') || resolved.includes('/uploads/products/')) {
    return resolved
  }
  
  return null
}

// 默认占位图（根据品类显示不同图标）
const getDefaultPlaceholder = (category) => {
  const icons = {
    citrus: '🍊', tropical: '🥭', specialty: '🌿', spice: '🪵', tea: '🍵',
    '柑橘': '🍊', '芒果': '🥭', '八角': '⭐', '茶叶': '🍵',
    '罗汉果': '🌿', '六堡茶': '🍵', '沙田柚': '🍊', '沙田柚特级': '🍊',
  }
  return icons[category] || '🌾'
}

function ProductCard({ product, language = 'zh', onClick }) {
  const getName = () => {
    const map = {
      zh: product.name_zh || product.nameZh,
      en: product.name_en || product.nameEn,
      vi: product.name_vi || product.nameVi,
      th: product.name_th || product.nameTh,
    }
    return map[language] || product.name_zh || product.nameZh
  }

  return (
    <Card
      hoverable tabIndex={0} role="link" onKeyDown={e=>{if(e.key==='Enter')onClick()}}
      onClick={onClick}
      cover={
        <div className="relative bg-emerald-50">
          {(() => {
            const validUrl = getValidCoverImage(product)
            if (validUrl) {
              return (
                <img
                  src={validUrl}
                  alt={product.name_zh}
                  className="w-full object-cover"
                  style={{ height: 180 }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    e.target.nextSibling.style.display = 'flex'
                  }}
                />
              )
            }
            return null
          })()}
          {/* Fallback 占位：无图片或图片加载失败时显示 */}
          <div
            className="w-full flex items-center justify-center bg-linear-to-br from-emerald-50 to-amber-50"
            style={{ height: 180, display: getValidCoverImage(product) ? 'none' : 'flex' }}
          >
            <span className="text-5xl">{getDefaultPlaceholder(product.category)}</span>
          </div>
          {Array.isArray(product.certifications) && product.certifications.length > 0 && (
            <div className="absolute top-2 left-2 flex flex-wrap gap-1">
              {product.certifications.slice(0, 2).map(c => (
                <span key={c} className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">{c}</span>
              ))}
            </div>
          )}
          <div className="absolute top-2 right-2">
            <Tag color="orange">{product.grade || '标准'}</Tag>
          </div>
        </div>
      }
      className="rounded-xl overflow-hidden"
      styles={{body:{padding:16}}}
    >
      <div className="font-bold text-gray-800 truncate">{getName()}</div>
      <div className="text-xs text-gray-400 mt-1">{product.origin || product.originDetail}</div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-blue-600 font-bold text-lg">
          ¥{product.price || product.priceUnit}/{product.unit || 'kg'}
        </span>
        <span className="text-gray-400 text-xs">
          起订 {(product.min_order_qty || product.minOrderQty || 1)?.toLocaleString()}{product.unit || 'kg'}
        </span>
      </div>
      <div className="flex items-center gap-1 mt-2">
        <span className="text-xs text-gray-400">👁 {product.view_count || product.viewCount || 0}</span>
        <span className="text-xs text-gray-300 mx-1">·</span>
        <span className="text-xs text-gray-400">
          💬 {product.inquiry_count || product.inquiryCount || 0}次询价
        </span>
      </div>
    </Card>
  )
}

export default function ProductMarket() {
  const navigate = useNavigate()
  const { language } = useLanguageStore()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [certOnly, setCertOnly] = useState(false)
  const [sortBy, setSortBy] = useState('default')
  const [allProducts, setAllProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const title = { zh: '产品市场', en: 'Product Market', vi: 'Thị trường sản phẩm', th: 'ตลาดสินค้า' }[language]

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true)
      try {
        const res = await getProducts({ pageSize: 100, status: 'active', lang: language })
        const list = res?.data?.list || res?.list || []
        
        // ✅ 如果API返回空数据，fallback到本地存储
        const localProducts = getLocalProducts()
        if (list.length === 0 && localProducts.length > 0) {
          console.log('[ProductMarket] API返回空数据，使用本地存储的', localProducts.length, '个商品')
          setAllProducts(localProducts)
        } else {
          setAllProducts(list)
        }
      } catch (err) {
        console.warn('[ProductMarket] API error:', err)
        // ✅ 网络错误时 fallback 到本地存储
        const localProducts = getLocalProducts()
        if (localProducts.length > 0) {
          console.log('[ProductMarket] API请求失败，使用本地存储的', localProducts.length, '个商品')
          setAllProducts(localProducts)
        }
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [language])

  const labels = { citrus: '柑橘', tropical: '热带水果', spice: '香料', tea: '茶叶', specialty: '特产' }
  const categories = [...new Set(allProducts.map(p => p.category).filter(Boolean))]
  const keyword = search.trim().toLowerCase()
  let filtered = allProducts
  if (keyword) filtered = filtered.filter(p =>
    [p.name_zh, p.name_en, p.name_vi, p.name_th, p.nameZh, p.nameEn, p.nameVi, p.nameTh]
      .some(name => name?.toLowerCase().includes(keyword))
  )
  if (category !== 'all') filtered = filtered.filter(p => p.category === category)
  if (certOnly) filtered = filtered.filter(p => Array.isArray(p.certifications) && p.certifications.length > 0)
  if (sortBy === 'price_asc') filtered = [...filtered].sort((a, b) => (a.price || a.priceUnit || 0) - (b.price || b.priceUnit || 0))
  if (sortBy === 'price_desc') filtered = [...filtered].sort((a, b) => (b.price || b.priceUnit || 0) - (a.price || a.priceUnit || 0))
  if (sortBy === 'popular') filtered = [...filtered].sort((a, b) => (b.view_count || b.viewCount || 0) - (a.view_count || a.viewCount || 0))

  return (
    <div className="gnt-market">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-700 m-0">{title}</h2>
        <div className="flex gap-2">
          <Switch style={{alignSelf:"center",height:22}}
            checked={certOnly}
            onChange={setCertOnly}
            checkedChildren="仅认证"
            unCheckedChildren="全部"
          />
          <Tag color="green">{filtered.length} 个产品</Tag>
        </div>
      </div>

      <Card className="rounded-xl mb-4" style={{ borderColor: '#dbeafe' }}>
        <Row gutter={16} align="middle">
          <Col xs={24} md={10}>
            <Input
              placeholder={language === 'vi' ? 'Tìm kiếm sản phẩm...' : '搜索产品...'}
              prefix={<SearchOutlined />}
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ borderRadius: 8 }}
              size="large"
            />
          </Col>
          <Col xs={12} md={5}>
            <Select value={category} onChange={setCategory} style={{ width: '100%' }} size="large"
              options={[
                { value: 'all', label: '全部品类' },
                ...categories.map(value => ({ value, label: labels[value] || value })),
              ]} />
          </Col>
          <Col xs={12} md={5}>
            <Select value={sortBy} onChange={setSortBy} style={{ width: '100%' }} size="large"
              options={[
                { value: 'default', label: '默认排序' },
                { value: 'price_asc', label: '价格↑' },
                { value: 'price_desc', label: '价格↓' },
                { value: 'popular', label: '最受欢迎' },
              ]} />
          </Col>
          <Col xs={24} md={4} className="text-right">
            <Button
              onClick={()=>{setSearch('');setCategory('all');setSortBy('default');setCertOnly(false)}}
              size="large"
              block
            >
              重置筛选
            </Button>
          </Col>
        </Row>
      </Card>

      {loading ? (
        <div className="text-center py-16"><Spin size="large" /></div>
      ) : (
        <Row gutter={[16, 16]}>
          {filtered.map(product => (
            <Col xs={24} sm={12} lg={8} xxl={6} key={product.id}>
              <ProductCard
                product={product}
                language={language}
                onClick={() => navigate(`/buyer/market/${product.id}`)}
              />
            </Col>
          ))}
          {filtered.length === 0 && (
            <Col span={24} className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3">🔍</div>
              <p>没有找到符合条件的产品</p>
            </Col>
          )}
        </Row>
      )}
    </div>
  )
}
