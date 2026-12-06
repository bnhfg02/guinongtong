import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Button, Tag, List, Badge, Spin, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ShopOutlined, FileSearchOutlined, BarChartOutlined, PictureOutlined } from '@ant-design/icons'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import { getProducts } from '@/api/products'
import { getProcurements } from '@/api/procurement'
import { getOrders } from '@/api/orders'
import { useTranslation } from 'react-i18next'
import OptimizedProductImage from '@/components/OptimizedProductImage'

export default function BuyerHome() {
  const navigate = useNavigate()
  const { user, isLoggedIn, token } = useAuthStore()
  const { language } = useLanguageStore()
  const { t } = useTranslation()
  const [hotProducts, setHotProducts] = useState([])
  const [myOrders, setMyOrders] = useState([])
  const [openProcurements, setOpenProcurements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      // 未登录时不请求需要认证的 API
      if (!isLoggedIn || !token) {
        setLoading(false)
        return
      }
      
      setLoading(true)
      try {
        const [productsRes, ordersRes, procurementsRes] = await Promise.all([
          getProducts({ pageSize: 4, status: 'active' }),
          getOrders({ pageSize: 3 }),
          getProcurements({ pageSize: 3 }).catch(() => ({ data: { list: [] } })),
        ])
        setHotProducts(productsRes?.data?.list || productsRes?.list || [])
        setMyOrders(ordersRes?.data?.list || ordersRes?.list || [])
        const procList = procurementsRes?.data?.list || procurementsRes?.list || []
        setOpenProcurements(procList.filter(p => p.status === 'open' || p.status === 'pending').slice(0, 2))
      } catch (err) {
        console.warn('[BuyerHome] Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [isLoggedIn, token])

  return (
    <div className="space-y-6">
      {/* 欢迎横幅 */}
      <div className="rounded-2xl p-6 text-white"
        style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 50%, #3b82f6 100%)' }}>
        <div className="flex justify-between items-start">
          <div>
            <p className="text-blue-200 mb-1">{t('buyer.greeting.welcome', 'Welcome back')} 👋</p>
            <h2 className="text-3xl font-bold mb-1">{user?.nickname || 'Nguyen Van An'}</h2>
            <p className="text-blue-200">{user?.country || '越南'} · {t('buyer.greeting.trader', '中越跨境贸易商')}</p>
            <div className="flex gap-2 mt-3">
              <Tag color="gold">{t('buyer.tags.certified', '认证采购商')}</Tag>
              <Tag color="cyan">{t('buyer.tags.vip', 'VIP会员')}</Tag>
            </div>
          </div>
          <div className="text-right">
            <div className="text-4xl mb-2">🛒</div>
            <div className="text-blue-200 text-sm">{t('buyer.stats.monthlyPurchase', '本月采购额')}</div>
            <div className="text-white text-2xl font-bold">¥128,500</div>
          </div>
        </div>
      </div>

      {/* 快速操作 */}
      <Row gutter={16}>
        {[
          { icon: <ShopOutlined />, label: t('buyer.buttons.market', '产品市场'), sub: t('buyer.buttons.marketSub', '浏览认证农产品'), path: '/buyer/market', color: '#1d4ed8', emoji: '🛒' },
          { icon: <FileSearchOutlined />, label: t('buyer.buttons.procurement', '发布采购'), sub: t('buyer.buttons.procurementSub', 'AI智能撮合'), path: '/buyer/procurement/new', color: '#0891b2', emoji: '📋' },
          { icon: <BarChartOutlined />, label: t('buyer.buttons.dashboard', '数据看板'), sub: t('buyer.buttons.dashboardSub', '市场行情分析'), path: '/buyer/dashboard', color: '#7c3aed', emoji: '📊' },
          { icon: <PictureOutlined />, label: t('buyer.buttons.materials', '宣传物料'), sub: t('buyer.buttons.materialsSub', '四语言AI生成'), path: '/buyer/materials', color: '#16a34a', emoji: '🎨' },
        ].map((btn, i) => (
          <Col span={6} key={i}>
            <div onClick={() => navigate(btn.path)}
              className="cursor-pointer rounded-xl p-5 text-white text-center hover:scale-105 transition-all duration-200 hover:shadow-xl"
              style={{ background: `linear-gradient(135deg, ${btn.color}, ${btn.color}cc)` }}>
              <div className="text-4xl mb-2">{btn.emoji}</div>
              <div className="font-bold">{btn.label}</div>
              <div className="text-white/70 text-xs mt-1">{btn.sub}</div>
            </div>
          </Col>
        ))}
      </Row>

      <Row gutter={16}>
        {/* 热门产品 */}
        <Col span={14}>
          <Card
            title={<span>🔥 {t('buyer.sections.hotProducts', '当季热门产品')}</span>}
            extra={<Button type="link" onClick={() => navigate('/buyer/market')}>{t('buyer.buttons.viewAll', '查看全部')} →</Button>}
            className="rounded-xl"
            style={{ borderColor: '#dbeafe' }}>
            {loading ? (
              <div className="text-center py-8"><Spin /></div>
            ) : (
              <Row gutter={[12, 12]}>
                {hotProducts.map(product => (
                  <Col span={12} key={product.id}>
                    <div
                      onClick={() => navigate(`/buyer/market/${product.id}`)}
                      className="cursor-pointer rounded-xl overflow-hidden border border-gray-100 hover:shadow-md hover:border-blue-300 transition-all">
                      <OptimizedProductImage
                        src={product.cover_image || product.coverImage}
                        alt={product.name_zh || product.nameZh || '热门产品'}
                        width="100%"
                        height={100}
                        objectFit="cover"
                        fallbackIcon={product.category === '沃柑' ? '🍊' : product.category === '八角' ? '⭐' : product.category === '罗汉果' ? '🟤' : '🌾'}
                        showLoading={true}
                        lazy={true}
                      />
                      <div className="p-2">
                        <div className="font-medium text-sm text-gray-700 truncate">
                          {product.name_zh || product.nameZh}
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-blue-600 font-bold text-sm">
                            ¥{product.price || product.priceUnit}/kg
                          </span>
                          <Tag color="green" className="text-xs">{product.grade || '标准'}</Tag>
                        </div>
                        <div className="text-xs text-gray-400 truncate">
                          {(Array.isArray(product.certifications) ? product.certifications : []).join(' · ')}
                        </div>
                      </div>
                    </div>
                  </Col>
                ))}
                {hotProducts.length === 0 && (
                  <Col span={24} className="text-center py-4 text-gray-400">{t('buyer.messages.noHotProducts', '暂无热门产品')}</Col>
                )}
              </Row>
            )}
          </Card>
        </Col>

        {/* 我的采购需求 */}
        <Col span={10}>
          <Card
            title={<span>📋 {t('buyer.sections.myProcurements', '我的采购需求')}</span>}
            extra={<Button type="link" onClick={() => navigate('/buyer/procurement/new')}>+ {t('buyer.buttons.new', '新建')}</Button>}
            className="rounded-xl mb-4"
            style={{ borderColor: '#dbeafe' }}>
            {openProcurements.length > 0 ? openProcurements.map(item => (
              <div key={item.id} className="border border-gray-100 rounded-xl p-3 mb-2 hover:bg-blue-50 cursor-pointer transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-sm">
                      {item.product_name || item.productName || item.category}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {((item.quantity_kg || item.quantityKg || 0) / 1000).toFixed(0)}吨 · {item.destination_country || item.destinationCountry}
                    </div>
                  </div>
                  <Tag color={item.match_score > 80 ? 'green' : 'orange'} className="text-xs">
                    {item.match_score ? `${t('buyer.tags.match', '匹配')}${item.match_score}%` : t('buyer.tags.waiting', '待撮合')}
                  </Tag>
                </div>
              </div>
            )) : (
              <div className="text-center py-4 text-gray-400 text-sm">{t('buyer.messages.noProcurements', '暂无采购需求')}</div>
            )}
            <Button type="dashed" block className="mt-2" onClick={() => navigate('/buyer/procurement/new')}>
              + {t('buyer.buttons.newProcurement', '发布新采购需求')}
            </Button>
          </Card>

          <Card title={<span>📦 {t('buyer.sections.recentOrders', '最新订单')}</span>} className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
            {loading ? (
              <div className="text-center py-4"><Spin /></div>
            ) : myOrders.slice(0, 2).map(order => (
              <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <div className="text-sm font-medium">{order.product_name || order.productName}</div>
                  <div className="text-xs text-gray-400">{order.quantity || order.quantityKg}kg</div>
                </div>
                <div className="text-right">
                  <div className="text-blue-600 font-bold text-sm">
                    ¥{(order.total_amount || order.totalAmount)?.toLocaleString()}
                  </div>
                  <Tag color="processing" className="text-xs mt-0.5">
                    {order.status === 'shipped' ? t('buyer.status.shipping', '运输中') : t('buyer.status.processing', '进行中')}
                  </Tag>
                </div>
              </div>
            ))}
            {!loading && myOrders.length === 0 && (
              <div className="text-center py-4 text-gray-400 text-sm">{t('buyer.messages.noOrders', '暂无订单')}</div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}
