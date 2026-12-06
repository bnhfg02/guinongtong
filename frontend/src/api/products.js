import client from './client'

export const getProducts = (params) => client.get('/api/products', { params })
export const getProduct = (id) => client.get(`/api/products/${id}`)
export const createProduct = (data) => client.post('/api/products', data)
export const updateProduct = (id, data) => client.put(`/api/products/${id}`, data)
export const getProductTrace = (id) => client.get(`/api/products/${id}/trace`)
