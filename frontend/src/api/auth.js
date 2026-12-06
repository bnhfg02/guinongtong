import client from './client'

export const login = (data) => client.post('/api/auth/login', data)
export const register = (data) => client.post('/api/auth/register', data)
export const getProfile = () => client.get('/api/auth/profile')
