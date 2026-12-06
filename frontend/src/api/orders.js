import client from './client'

export const getOrders = (params) => client.get('/api/orders', { params })
export const getOrder = (id) => client.get(`/api/orders/${id}`)
export const createOrder = (data) => client.post('/api/orders', data)
export const updateOrderStatus = (id, status) => client.patch(`/api/orders/${id}/status`, { status })
