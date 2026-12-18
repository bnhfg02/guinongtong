import React, { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Select, Popover, Badge } from 'antd'
import {
  HomeOutlined, ShopOutlined, FileSearchOutlined, ShoppingOutlined,
  ShoppingCartOutlined, BarChartOutlined, PictureOutlined, MessageOutlined, 
  WechatOutlined, LogoutOutlined, SwapOutlined, GlobalOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import AIFloatWindow from '@/components/ai/AIFloatWindow'
import { SwitchUserModal } from '@/pages/Login'
import { getUnreadCount } from '@/api/chat'

const { Header, Sider, Content } = Layout

export default function BuyerLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { language, setLanguage, languages } = useLanguageStore()
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState(false)
  const [switchOpen, setSwitchOpen] = useState(false)
  const [unreadChats, setUnreadChats] = useState(0)

  const menuItems = [
    { key: '/buyer',                   icon: <HomeOutlined />,        label: t('buyer.buttons.nav.home', '主页') },
    { key: '/buyer/demand-market',      icon: <ShoppingCartOutlined />,label: t('buyer.buttons.nav.demandMarket', '需求市场') },
    { key: '/buyer/market',            icon: <ShopOutlined />,        label: t('nav.products', '产品市场') },
    { key: '/buyer/procurement/new',   icon: <FileSearchOutlined />,  label: t('buyer.buttons.procurement', '发布采购') },
    {
      key: '/buyer/orders',
      icon: <ShoppingOutlined />,
      label: t('buyer.buttons.nav.orders', '我的订单'),
    },
    { key: '/buyer/dashboard',         icon: <BarChartOutlined />,    label: t('buyer.buttons.dashboard', '数据看板') },
    {
      key: '/buyer/chat',
      icon: <Badge count={unreadChats} size="small"><WechatOutlined /></Badge>,
      label: t('buyer.buttons.nav.chat', '消息中心'),
    },
    { key: '/buyer/materials',         icon: <PictureOutlined />,     label: t('buyer.buttons.materials', '宣传物料') },
  ]

  const selectedKey = (() => {
    const matches = menuItems.filter(item =>
      location.pathname === item.key ||
      (item.key !== '/buyer' && location.pathname.startsWith(item.key + '/'))
    )
    if (matches.length > 0) {
      return matches.reduce((longest, current) =>
        current.key.length > longest.key.length ? current : longest
      ).key
    }
    if(location.pathname.startsWith('/buyer/trace/')) return '/buyer/market'
    return '/buyer'
  })()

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
    window.addEventListener('buyer-chats-read', handleChatRead)
    window.addEventListener('buyer-new-chat', handleNewChat)
    return () => {
      window.removeEventListener('buyer-chats-read', handleChatRead)
      window.removeEventListener('buyer-new-chat', handleNewChat)
    }
  }, [])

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
        width={240}
        style={{ background: 'linear-gradient(180deg, #1e3a5f 0%, #1e40af 100%)' }}
      >
        <div className="flex items-center gap-2 px-4 py-5 border-b border-blue-700">
          <button className="gnt-logo" aria-label="返回首页" onClick={()=>navigate('/')}><i/></button>
          {!collapsed && (
            <div>
              <div className="text-white font-bold text-base leading-tight">桂农通</div>
              <div className="text-blue-300 text-xs">GuiNongTong · ASEAN</div>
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
          style={{ background: '#fff', borderBottom: '1px solid #dbeafe', height: 64, lineHeight: '64px' }}
        >
          <button className="gnt-menu" aria-label="切换导航" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>☰</button>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded-full text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-200">
              🛒 {t('nav.buyerRoleTag', '采购商端')}
            </div>
            <span className="text-gray-500 text-sm">{user?.companyName || user?.company || user?.nickname}</span>
          </div>

          <div className="flex items-center gap-4">
            <Select
              value={language}
              onChange={setLanguage}
              size="small"
              style={{ width: 140 }}
              options={languages.map(l => ({ value: l.code, label: `${l.flag} ${l.nativeName}` }))}
              suffixIcon={<GlobalOutlined />}
            />

            <div className="text-sm text-gray-600">
              👋 {t('nav.greetingPrefix', 'Hello, ')}<span className="font-semibold text-blue-700">{user?.nickname}</span>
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
                onClick: ({ key }) => { if (key === 'logout') { logout(); navigate('/login') } },
              }}
              placement="bottomRight"
            >
              <Avatar style={{ background: '#1d4ed8', cursor: 'pointer', fontSize: 16 }} size={36}>
                {(user?.nickname || 'B')[0]}
              </Avatar>
            </Dropdown>
          </div>
        </Header>

        <Content style={{ background: '#eff6ff', minHeight: 'calc(100vh - 64px)', padding: 24 }}>
          <Outlet />
        </Content>
      </Layout>

      <AIFloatWindow />
    </Layout>
  )
}
