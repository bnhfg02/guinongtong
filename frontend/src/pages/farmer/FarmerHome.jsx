import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Button, Badge, List, Tag, Spin } from 'antd'
import { useNavigate } from 'react-router-dom'
import { PlusCircleOutlined } from '@ant-design/icons'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import { getProducts } from '@/api/products'
import { getOrders } from '@/api/orders'
import { useTranslation } from 'react-i18next'
import OptimizedProductImage from '@/components/OptimizedProductImage'

export default function FarmerHome() {
  const navigate = useNavigate()
  const { user, isLoggedIn, token } = useAuthStore()
  const { language } = useLanguageStore()
  const { t } = useTranslation()
  const [greeting, setGreeting] = useState('')
  const [myProducts, setMyProducts] = useState([])
  const [recentOrders, setRecentOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const h = new Date().getHours()
    if (h < 6) {
      setGreeting(t('farmer.greeting.night', '夜深了，注意休息 🌙'))
    } else if (h < 12) {
      setGreeting(t('farmer.greeting.morning', '早上好，今天也要加油！☀️'))
    } else if (h < 18) {
      setGreeting(t('farmer.greeting.afternoon', '下午好，农活顺利！🌾'))
    } else {
      setGreeting(t('farmer.greeting.evening', '晚上好，辛苦了！🌟'))
    }
  }, [language, t])

  useEffect(() => {
    const fetchData = async () => {
      // 未登录时不请求需要认证的 API
      if (!isLoggedIn || !token) {
        setLoading(false)
        return
      }
      
      setLoading(true)
      try {
        const [productsRes, ordersRes] = await Promise.all([
          getProducts({ pageSize: 3, status: 'active' }),
          getOrders({ pageSize: 3 }),
        ])
        // API returns { code, data: { list, total, ... } }
        setMyProducts(productsRes?.data?.list || productsRes?.list || [])
        setRecentOrders(ordersRes?.data?.list || ordersRes?.list || [])
      } catch (err) {
        console.warn('[FarmerHome] Failed to load data from API:', err)
        // Keep empty arrays on error — UI shows empty state gracefully
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [isLoggedIn, token])

  const bigButtons = [
    {
      icon: '📦', label: t('farmer.buttons.addProduct', '发布新产品'), sub: t('farmer.buttons.addProductSub', '3步极简上架'),
      bg: 'from-green-500 to-green-600', path: '/farmer/products/add',
      badge: null
    },
    {
      icon: '🛒', label: t('farmer.buttons.orders', '我的订单'), sub: `${recentOrders.length}${t('farmer.buttons.ordersSub', '个进行中')}`,
      bg: 'from-orange-400 to-orange-500', path: '/farmer/orders',
      badge: recentOrders.length || null
    },
    {
      icon: '📜', label: t('farmer.buttons.certification', '资质管理'), sub: t('farmer.buttons.certificationSub', '上传认证材料'),
      bg: 'from-blue-500 to-blue-600', path: '/farmer/certification',
      badge: null
    },
    {
      icon: '📊', label: t('farmer.buttons.income', '收入统计'), sub: t('farmer.buttons.incomeSub', '查看销售数据'),
      bg: 'from-purple-500 to-purple-600', path: '/farmer/income',
      badge: null
    },
  ]

  return (
    <div className="space-y-6">
      {/* 欢迎横幅 */}
      <div className="rounded-2xl p-6 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #166534 0%, #22c55e 60%, #f97316 100%)' }}>
        <div className="relative z-10">
          <p className="text-green-100 text-lg mb-1">{greeting}</p>
          <h2 className="text-white text-3xl font-bold mb-2">
            {user?.nickname || '农民朋友'} 👋
          </h2>
          <p className="text-green-100">
            🌾 {user?.farmName || '我的农场'} · 广西
          </p>
        </div>
        <div className="absolute right-6 top-4 text-8xl opacity-20">🍊</div>
        <div className="absolute right-20 bottom-2 text-5xl opacity-15">🌿</div>
      </div>

      {/* 数据概览 */}
      <Row gutter={16}>
        {[
          { title: t('farmer.stats.monthlyIncome', '本月收入'), value: 96000, prefix: '¥', suffix: '', color: '#16a34a', icon: '💰' },
          { title: t('farmer.stats.products', '上架产品'), value: myProducts.length || 6, prefix: '', suffix: t('farmer.stats.productsUnit', '个'), color: '#2563eb', icon: '📦' },
          { title: t('farmer.stats.orders', '累计订单'), value: recentOrders.length || 48, prefix: '', suffix: t('farmer.stats.ordersUnit', '笔'), color: '#d97706', icon: '📋' },
          { title: t('farmer.stats.rating', '买家好评'), value: 98, prefix: '', suffix: '%', color: '#9333ea', icon: '⭐' },
        ].map((item, i) => (
          <Col span={6} key={i}>
            <Card className="rounded-xl text-center" style={{ borderColor: '#e8f5e9' }}>
              <div className="text-3xl mb-2">{item.icon}</div>
              <div className="text-2xl font-bold" style={{ color: item.color }}>
                {item.prefix}{item.value.toLocaleString()}{item.suffix}
              </div>
              <div className="text-gray-500 text-sm mt-1">{item.title}</div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 四大功能入口（大按钮） */}
      <div>
        <h3 className="text-xl font-bold text-gray-700 mb-4">🚀 {t('farmer.sections.quickActions', '快速操作')}</h3>
        <Row gutter={16}>
          {bigButtons.map((btn, i) => (
            <Col span={6} key={i}>
              <div
                onClick={() => navigate(btn.path)}
                className={`h-full cursor-pointer rounded-2xl p-6 text-white text-center hover:scale-105 transition-all duration-200 hover:shadow-xl bg-gradient-to-br ${btn.bg} relative`}
              >
                {btn.badge && (
                  <span className="absolute top-3 right-3 leading-none">
                    <Badge count={btn.badge} />
                  </span>
                )}
                <div className="text-5xl mb-3">{btn.icon}</div>
                <div className="text-xl font-bold mb-1">{btn.label}</div>
                <div className="text-white/70 text-sm">{btn.sub}</div>
              </div>
            </Col>
          ))}
        </Row>
      </div>

      <Row gutter={16}>
        {/* 最新产品 */}
        <Col span={12}>
          <Card
            title={<span className="font-bold text-gray-700">📦 {t('farmer.sections.myProducts', '我的产品')}</span>}
            extra={<Button type="link" onClick={() => navigate('/farmer/products')}>{t('farmer.buttons.viewAll', '查看全部')} →</Button>}
            className="rounded-xl"
            style={{ borderColor: '#e8f5e9' }}
          >
            {loading ? (
              <div className="text-center py-8"><Spin /></div>
            ) : myProducts.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-gray-400">{t('farmer.messages.noProducts', '还没有发布产品')}</p>
                <Button
                  type="primary"
                  icon={<PlusCircleOutlined />}
                  onClick={() => navigate('/farmer/products/add')}
                  className="mt-3"
                  style={{ background: '#16a34a', border: 'none' }}
                >
                  {t('farmer.buttons.uploadNow', '立即上架')}
                </Button>
              </div>
            ) : (
              <List
                dataSource={myProducts}
                renderItem={item => (
                  <List.Item
                    className="cursor-pointer hover:bg-green-50 rounded-lg px-2 transition-colors"
                    onClick={() => navigate(`/farmer/products/${item.id}`)}
                  >
                    <div className="flex items-center gap-3 w-full">
                      <OptimizedProductImage
                        src={item.cover_image || item.coverImage}
                        alt={item.name_zh || item.nameZh || '产品图片'}
                        width={48}
                        height={48}
                        objectFit="cover"
                        borderRadius={8}
                        fallbackIcon={
                          (item.category || '').includes('柑') ? '🍊' :
                          (item.category || '').includes('茶') ? '🍵' :
                          (item.category || '').includes('果') ? '🟤' : '🌾'
                        }
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-800">{item.name_zh || item.nameZh}</div>
                        <div className="text-sm text-gray-500">{item.origin || item.originDetail}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-green-600 font-bold">¥{item.price || item.priceUnit}/kg</div>
                        <Tag color={item.status === 'active' || item.status === 'approved' ? 'green' : 'orange'} className="mt-1">
                          {(item.status === 'active' || item.status === 'approved') ? '已上架' : '审核中'}
                        </Tag>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>

        {/* 最新订单 */}
        <Col span={12}>
          <Card
            title={<span className="font-bold text-gray-700">📋 {t('farmer.sections.recentOrders', '最新订单')}</span>}
            extra={<Button type="link" onClick={() => navigate('/farmer/orders')}>{t('farmer.buttons.viewAll', '查看全部')} →</Button>}
            className="rounded-xl"
            style={{ borderColor: '#e8f5e9' }}
          >
            {loading ? (
              <div className="text-center py-8"><Spin /></div>
            ) : recentOrders.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-gray-400">{t('farmer.messages.noOrders', '暂无订单')}</p>
              </div>
            ) : (
              <List
                dataSource={recentOrders}
                renderItem={item => (
                  <List.Item className="cursor-pointer hover:bg-green-50 rounded-lg px-2 transition-colors">
                    <div className="flex items-center justify-between w-full">
                      <div>
                        <div className="font-medium text-gray-800">订单 #{item.order_no || item.orderNo || item.id}</div>
                        <div className="text-sm text-gray-500">
                          {item.buyer_country || item.buyerCountry || '越南'} · {item.quantity || item.quantityKg}kg
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-green-600 font-bold">¥{(item.total_amount || item.totalAmount)?.toLocaleString()}</div>
                        <Tag color="processing" className="mt-1 text-xs">
                          {item.status === 'shipped' ? '运输中' : item.status === 'confirmed' ? '已确认' : '待确认'}
                        </Tag>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* 助手提示 */}
      <div className="rounded-xl p-4 flex items-center gap-4"
        style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
        <div className="text-3xl">🍊</div>
        <div className="flex-1">
          <p className="font-bold text-amber-800">{t('farmer.assistant.title', '桂柑柑提醒你')}</p>
          <p className="text-amber-700 text-sm">
            {t('farmer.assistant.message', '现在越南市场对沃柑需求旺盛，建议多上架特级品，价格可定在 8.5-9.5元/kg 之间')}
          </p>
        </div>
        <Button
          size="small"
          style={{ borderColor: '#d97706', color: '#d97706' }}
          onClick={() => navigate('/farmer/products/add')}
        >
          {t('farmer.buttons.uploadNow', '立即上架')}
        </Button>
      </div>
    </div>
  )
}
