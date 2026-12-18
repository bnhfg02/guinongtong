import React, { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Badge, Avatar, Dropdown, Select, Popover } from 'antd'
import {
  HomeOutlined, AppstoreOutlined, ShoppingCartOutlined,
  SafetyCertificateOutlined, BarChartOutlined, LineChartOutlined,
  LogoutOutlined, SwapOutlined, GlobalOutlined, MessageOutlined, WechatOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import AIFloatWindow from '@/components/ai/AIFloatWindow'
import { SwitchUserModal } from '@/pages/Login'
import { getUnreadCount } from '@/api/chat'

const { Header, Sider, Content } = Layout

export default function FarmerLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { language, setLanguage, languages } = useLanguageStore()
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState(false)
  const [switchOpen, setSwitchOpen] = useState(false)
  const [unreadOrders, setUnreadOrders] = useState(
    parseInt(sessionStorage.getItem('farmer_unread_orders') || '0')
  )
  const [unreadChats, setUnreadChats] = useState(0)

  useEffect(() => {
    const handleRead = () => setUnreadOrders(0)
    const handleNew = () => setUnreadOrders(n => n + 1)
    window.addEventListener('farmer-orders-read', handleRead)
    window.addEventListener('farmer-new-order', handleNew)
    return () => {
      window.removeEventListener('farmer-orders-read', handleRead)
      window.removeEventListener('farmer-new-order', handleNew)
    }
  }, [])

  useEffect(() => {
    const fetchUnreadChats = async () => {
      const { isLoggedIn, token } = useAuthStore.getState()
      if (!isLoggedIn || !token) return // 未登录不请求
      
      try {
        const res = await getUnreadCount()
        setUnreadChats(res.data.count || 0)
      } catch (err) {
        console.error('获取聊天未读消息失败:', err)
      }
    }

    fetchUnreadChats()

    const handleChatRead = () => fetchUnreadChats()
    const handleNewChat = () => fetchUnreadChats()
    window.addEventListener('farmer-chats-read', handleChatRead)
    window.addEventListener('farmer-new-chat', handleNewChat)
    return () => {
      window.removeEventListener('farmer-chats-read', handleChatRead)
      window.removeEventListener('farmer-new-chat', handleNewChat)
    }
  }, [])

  const menuItems = [
    { key: '/farmer',              icon: <HomeOutlined />,              label: t('farmer.nav.home', '我的主页') },
    { key: '/farmer/product-market', icon: <LineChartOutlined />,          label: t('farmer.nav.productMarket', '农产品市场') },
    { key: '/farmer/procurement',   icon: <ShoppingCartOutlined />,      label: t('farmer.nav.procurement', '采购需求市场') },
    { key: '/farmer/products',     icon: <AppstoreOutlined />,          label: t('farmer.nav.products', '我的农产品') },
    {
      key: '/farmer/orders',
      icon: <ShoppingCartOutlined />,
      label: (
        <span className="flex items-center gap-2">
          {t('farmer.buttons.orders', '我的订单')}
          {unreadOrders > 0 && <Badge count={unreadOrders} size="small" />}
        </span>
      ),
    },
    { key: '/farmer/certification', icon: <SafetyCertificateOutlined />, label: t('farmer.buttons.certification', '资质管理') },
    {
      key: '/farmer/chat',
      icon: <WechatOutlined />,
      label: (
        <span className="flex items-center gap-2">
          {t('farmer.nav.chat', '消息中心')}
          {unreadChats > 0 && <Badge count={unreadChats} size="small" />}
        </span>
      ),
    },
    { key: '/farmer/income',        icon: <BarChartOutlined />,          label: t('farmer.buttons.income', '收入统计') },
  ]

  const searchParams = new URLSearchParams(location.search)
  const fromMarket = searchParams.get('from') === 'market'

  const selectedKey = (() => {
    if (fromMarket && location.pathname.startsWith('/farmer/products/')) {
      return '/farmer/product-market'
    }
    return menuItems.find(item =>
      location.pathname === item.key ||
      (item.key !== '/farmer' && location.pathname.startsWith(item.key + '/'))
    )?.key || '/farmer'
  })()

  return (
    <Layout className="min-h-screen gnt-shell">
      {!collapsed && <button className="gnt-shade" aria-label="关闭导航" onClick={()=>setCollapsed(true)}/>}
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        trigger={null}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
        style={{ background: 'linear-gradient(180deg, #166534 0%, #14532d 100%)' }}
      >
        <div className="flex items-center gap-2 px-4 py-5 border-b border-green-700">
          <button className="gnt-logo" aria-label="返回首页" onClick={()=>navigate('/')}><i/></button>
          {!collapsed && (
            <div>
              <div className="text-white font-bold text-base leading-tight">桂农通</div>
              <div className="text-green-300 text-xs">助农小助手</div>
            </div>
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => { navigate(key); if(window.innerWidth<992)setCollapsed(true) }}
          style={{ background: 'transparent', border: 'none', marginTop: 8, fontSize: 14 }}
          theme="dark"
        />
      </Sider>

      <Layout>
        <Header
          className="flex items-center justify-between px-6"
          style={{ background: '#fff', borderBottom: '1px solid #e8f5e9', height: 64, lineHeight: '64px' }}
        >
          <button className="gnt-menu" aria-label="切换导航" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>☰</button>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded-full text-sm font-semibold text-green-700 bg-green-50 border border-green-200">
              🌾 {t('nav.farmerRoleTag', '农民端')}
            </div>
            <span className="text-gray-500 text-sm">{user?.farmName || t('myFarm', '我的农场')}</span>
          </div>

          <div className="flex items-center gap-4">
            <Select
              value={language}
              onChange={setLanguage}
              size="small"
              style={{ width: 130 }}
              options={languages.map(l => ({ value: l.code, label: `${l.flag} ${l.nativeName}` }))}
              suffixIcon={<GlobalOutlined />}
            />

            <div className="text-sm text-gray-600">
              👋 {t('nav.greetingPrefix', '你好，')}<span className="font-semibold text-green-700">{user?.nickname || t('farmerFriend', '农民朋友')}</span>
            </div>

            <Dropdown
              menu={{
                items: [
                  {
                    key: 'switch',
                    icon: <SwapOutlined />,
                    label: (
                      <Popover
                        open={switchOpen}
                        onOpenChange={setSwitchOpen}
                        content={<SwitchUserModal onClose={() => setSwitchOpen(false)} />}
                        trigger="click"
                        placement="left"
                      >
                        <span onClick={e => e.stopPropagation()}>{t('nav.switchAccount', '切换账号')}</span>
                      </Popover>
                    ),
                  },
                  { key: 'logout', icon: <LogoutOutlined />, label: t('nav.logout', '退出登录'), danger: true },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') { logout(); navigate('/login') }
                },
              }}
              placement="bottomRight"
            >
              <Avatar style={{ background: '#16a34a', cursor: 'pointer', fontSize: 16 }} size={36}>
                {(user?.nickname || 'F')[0]}
              </Avatar>
            </Dropdown>
          </div>
        </Header>

        <Content style={{ background: '#f0fdf4', minHeight: 'calc(100vh - 64px)', padding: 24 }}>
          {location.pathname === '/farmer/income' && <p className="gnt-notice">收入趋势为演示数据，不代表真实结算。</p>}
          <Outlet />
        </Content>
      </Layout>

      <AIFloatWindow />
    </Layout>
  )
}
