import client from './client'

export const getInquiries = (params) => client.get('/api/inquiries', { params })
export const getUnreadCount = () => client.get('/api/inquiries/unread-count')
export const createInquiry = (data) => client.post('/api/inquiries', data)
export const replyInquiry = (id, reply) => client.post(`/api/inquiries/${id}/reply`, { reply })
