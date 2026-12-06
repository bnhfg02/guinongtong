import client from './client'

export const getOverview = () => client.get('/api/analytics/overview')
export const getPriceTrend = (params) => client.get('/api/analytics/price-trend', { params })
export const getTradeFlow = () => client.get('/api/analytics/trade-flow')
export const getDemandHeatmap = () => client.get('/api/analytics/demand-heatmap')
