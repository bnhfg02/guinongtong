import React, { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Badge, Popover } from 'antd'
import {
  DashboardOutlined, TeamOutlined, AppstoreOutlined,
  ShoppingOutlined, FileProtectOutlined, BarChartOutlined,
  SettingOutlined, LogoutOutlined, SwapOutlined
} from '@ant-design/icons'
import useAuthStore from '@/store/useAuthStore'
import AIFloatWindow from '@/components/ai/AIFloatWindow'
import { SwitchUserModal } from '@/pages/Login'

const { Header, Sider, Content } = Layout

export default function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const [collapsed, setCollapsed] = useState(false)
  const [switchOpen, setSwitchOpen] = useState(false)

  const menuItems = [
    { key: '/admin',          icon: <DashboardOutlined />,    label: '数据总览' },
    { key: '/admin/users',    icon: <TeamOutlined />,         label: '用户管理' },
    { key: '/admin/products', icon: <AppstoreOutlined />,     label: '产品管理' },
    { key: '/admin/orders',   icon: <ShoppingOutlined />,     label: '订单管理' },
    { key: '/admin/cert',     icon: <FileProtectOutlined />,  label: '资质审核' },
    { key: '/admin/analytics',icon: <BarChartOutlined />,     label: '数据分析' },
    { key: '/admin/settings', icon: <SettingOutlined />,      label: '系统设置' },
  ]

  const selectedKey =
    menuItems.find(item =>
      location.pathname === item.key ||
      (item.key !== '/admin' && location.pathname.startsWith(item.key + '/'))
    )?.key || '/admin'

  return (
    <Layout className="min-h-screen">
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
        style={{ background: 'linear-gradient(180deg, #1e1b4b 0%, #3730a3 100%)' }}
      >
        <div className="flex items-center gap-2 px-4 py-5 border-b border-indigo-700">
          <div className="text-3xl">🍊</div>
          {!collapsed && (
            <div>
              <div className="text-white font-bold text-base leading-tight">桂农智联</div>
              <div className="text-indigo-300 text-xs">管理控制台</div>
            </div>
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ background: 'transparent', border: 'none', marginTop: 8, fontSize: 14 }}
          theme="dark"
        />
      </Sider>

      <Layout>
        <Header
          className="flex items-center justify-between px-6"
          style={{ background: '#fff', borderBottom: '1px solid #e0e7ff', height: 64, lineHeight: '64px' }}
        >
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded-full text-sm font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200">
              ⚙️ 管理后台
            </div>
            <span className="text-gray-500 text-sm">桂农智联·东盟跨境助农平台</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              👋 <span className="font-semibold text-indigo-700">{user?.nickname || '管理员'}</span>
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
                        <span onClick={e => e.stopPropagation()}>切换账号</span>
                      </Popover>
                    ),
                  },
                  { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') { logout(); navigate('/') }
                },
              }}
              placement="bottomRight"
            >
              <Avatar style={{ background: '#7c3aed', cursor: 'pointer', fontSize: 16 }} size={36}>
                {(user?.nickname || 'A')[0]}
              </Avatar>
            </Dropdown>
          </div>
        </Header>

        <Content style={{ background: '#f5f3ff', minHeight: 'calc(100vh - 64px)', padding: 24 }}>
          <Outlet />
        </Content>
      </Layout>

      <AIFloatWindow />
    </Layout>
  )
}
