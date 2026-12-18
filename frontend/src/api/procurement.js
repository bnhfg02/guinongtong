import client from './client'

export const getProcurements = (params) => client.get('/api/procurement', { params })
export const createProcurement = (data) => client.post('/api/procurement', data)
export const matchProcurement = (id, data) => client.post(`/api/procurement/${id}/match`, data)

export const getProcurement = id => client.get('/api/procurement/' + encodeURIComponent(id))
