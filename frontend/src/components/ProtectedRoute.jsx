import React, { useState, useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import useAuthStore from '@/store/useAuthStore'
import { Spin } from 'antd'

export default function ProtectedRoute({ children }) {
  const { isLoggedIn, user, token } = useAuthStore()
  const [isLoading, setIsLoading] = useState(true)
  const location = useLocation()

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [isLoggedIn, user, token])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spin size="large" />
      </div>
    )
  }

  if (!isLoggedIn || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (location.pathname.split('/')[1] !== user.role) return <Navigate to={'/' + user.role} replace />
  return children
}
