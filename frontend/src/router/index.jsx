import { createBrowserRouter, Navigate } from 'react-router-dom'
import React, { lazy, Suspense } from 'react'
import { Spin } from 'antd'
import ProtectedRoute from '@/components/ProtectedRoute'

// 懒加载所有页面
const Landing = lazy(() => import('@/pages/Landing'))
const Login = lazy(() => import('@/pages/Login'))
const Register = lazy(() => import('@/pages/Register'))
const FarmerLayout = lazy(() => import('@/pages/farmer/FarmerLayout'))
const FarmerHome = lazy(() => import('@/pages/farmer/FarmerHome'))
const MyProducts = lazy(() => import('@/pages/farmer/MyProducts'))
const AddProduct = lazy(() => import('@/pages/farmer/AddProduct'))
const FarmerProductDetail = lazy(() => import('@/pages/farmer/ProductDetail'))
const Certification = lazy(() => import('@/pages/farmer/Certification'))
const MyOrders = lazy(() => import('@/pages/farmer/MyOrders'))
const FarmerLogisticsTrack = lazy(() => import('@/pages/farmer/LogisticsTrack'))
const IncomeStats = lazy(() => import('@/pages/farmer/IncomeStats'))
const FarmerChatPage = lazy(() => import('@/pages/farmer/ChatPage'))
const ProcurementMarket = lazy(() => import('@/pages/farmer/ProcurementMarket'))
const ProcurementDetail = lazy(() => import('@/pages/farmer/ProcurementDetail'))
const FarmerProductMarket = lazy(() => import('@/pages/farmer/ProductMarket'))
const ImageTestTool = lazy(() => import('@/components/ImageTestTool'))

const BuyerLayout = lazy(() => import('@/pages/buyer/BuyerLayout'))
const BuyerHome = lazy(() => import('@/pages/buyer/BuyerHome'))
const ProductMarket = lazy(() => import('@/pages/buyer/ProductMarket'))
const BuyerProductDetail = lazy(() => import('@/pages/buyer/ProductDetail'))
const ProcurementRequest = lazy(() => import('@/pages/buyer/ProcurementRequest'))
const SupplyMatch = lazy(() => import('@/pages/buyer/SupplyMatch'))
const BuyerOrders = lazy(() => import('@/pages/buyer/BuyerOrders'))
const TraceVerify = lazy(() => import('@/pages/buyer/TraceVerify'))
const DataDashboard = lazy(() => import('@/pages/buyer/DataDashboard'))
const MaterialGen = lazy(() => import('@/pages/buyer/MaterialGen'))
const BuyerChatPage = lazy(() => import('@/pages/buyer/ChatPage'))
const BuyerProcurementMarket = lazy(() => import('@/pages/buyer/BuyerProcurementMarket'))

const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'))
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'))
const AdminProducts = lazy(() => import('@/pages/admin/AdminProducts'))
const AdminOrders = lazy(() => import('@/pages/admin/AdminOrders'))
const AdminCert = lazy(() => import('@/pages/admin/AdminCert'))
const AdminAnalytics = lazy(() => import('@/pages/admin/AdminAnalytics'))
const AdminSettings = lazy(() => import('@/pages/admin/AdminSettings'))

const LoadingFallback = () => (
  <div className="flex items-center justify-center h-screen">
    <Spin size="large" tip="加载中..." />
  </div>
)

const withSuspense = (Component) => (
  <Suspense fallback={<LoadingFallback />}>
    <Component />
  </Suspense>
)

const router = createBrowserRouter([
  {
    path: '/',
    element: withSuspense(Landing),
  },
  {
    path: '/login',
    element: withSuspense(Login),
  },
  {
    path: '/register',
    element: withSuspense(Register),
  },
  {
    path: '/farmer',
    element: (
      <ProtectedRoute>
        {withSuspense(FarmerLayout)}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: withSuspense(FarmerHome) },
      { path: 'products', element: withSuspense(MyProducts) },
      { path: 'products/add', element: withSuspense(AddProduct) },
      { path: 'products/edit/:id', element: withSuspense(AddProduct) },
      { path: 'products/:id', element: withSuspense(FarmerProductDetail) },
      { path: 'certification', element: withSuspense(Certification) },
      { path: 'orders', element: withSuspense(MyOrders) },
      { path: 'logistics/:orderId', element: withSuspense(FarmerLogisticsTrack) },
      { path: 'chat', element: withSuspense(FarmerChatPage) },
      { path: 'income', element: withSuspense(IncomeStats) },
      { path: 'procurement', element: withSuspense(ProcurementMarket) },
      { path: 'procurement/:id', element: withSuspense(ProcurementDetail) },
      { path: 'product-market', element: withSuspense(FarmerProductMarket) },
      { path: 'image-test', element: withSuspense(ImageTestTool) },
    ],
  },
  {
    path: '/buyer',
    element: (
      <ProtectedRoute>
        {withSuspense(BuyerLayout)}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: withSuspense(BuyerHome) },
      { path: 'market', element: withSuspense(ProductMarket) },
      { path: 'market/:id', element: withSuspense(BuyerProductDetail) },
      { path: 'procurement/new', element: withSuspense(ProcurementRequest) },
      { path: 'procurement/match', element: withSuspense(SupplyMatch) },
      { path: 'orders', element: withSuspense(BuyerOrders) },
      { path: 'chat', element: withSuspense(BuyerChatPage) },
      { path: 'orders/:orderId/logistics', element: withSuspense(FarmerLogisticsTrack) },
      { path: 'trace/:productId', element: withSuspense(TraceVerify) },
      { path: 'dashboard', element: withSuspense(DataDashboard) },
      { path: 'materials', element: withSuspense(MaterialGen) },
      { path: 'demand-market', element: withSuspense(BuyerProcurementMarket) },
    ],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute>
        {withSuspense(AdminLayout)}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: withSuspense(AdminDashboard) },
      { path: 'users', element: withSuspense(AdminUsers) },
      { path: 'products', element: withSuspense(AdminProducts) },
      { path: 'orders', element: withSuspense(AdminOrders) },
      { path: 'cert', element: withSuspense(AdminCert) },
      { path: 'analytics', element: withSuspense(AdminAnalytics) },
      { path: 'settings', element: withSuspense(AdminSettings) },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default router
