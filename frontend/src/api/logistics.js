import client from './client'

export const getLogistics = (orderId) => client.get(`/api/logistics/${orderId}`)
export const getTrace = (productId) => client.get(`/api/logistics/trace/${productId}`)
export const getTraceQR = (productId) => client.get(`/api/logistics/trace/${productId}/qr`)
