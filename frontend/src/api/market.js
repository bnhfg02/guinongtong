import client from './client'

/**
 * 农产品市场 API
 * 
 * 提供市场商品查询、统计、分类等功能的API接口
 * 支持权限控制：农户看自己的+所有active，采购商只看active
 */

/**
 * 获取市场商品列表
 * @param {Object} params - 查询参数
 * @param {number} params.pageNum - 页码（默认1）
 * @param {number} params.pageSize - 每页数量（默认20）
 * @param {string} params.category - 商品分类（可选）
 * @param {string} params.keyword - 搜索关键词（可选）
 * @param {string} params.sortBy - 排序方式：newest/price-asc/price-desc/popular（默认newest）
 * @param {number} params.minPrice - 最低价格（可选）
 * @param {number} params.maxPrice - 最高价格（可选）
 * @param {string} params.origin - 产地（可选）
 * @param {string} params.farmerId - 特定农户ID（可选，用于筛选某农户的商品）
 */
export const getMarketProducts = (params = {}) => {
  console.log('[Market-API] 请求市场商品列表:', params)
  return client.get('/api/market/products', { 
    params: {
      pageNum: 1,
      pageSize: 20,
      ...params
    }
  })
}

/**
 * 获取市场统计数据
 * 返回总商品数、今日新增、分类统计等
 */
export const getMarketStats = () => {
  return client.get('/api/market/stats')
}

/**
 * 获取商品分类列表（带数量和价格范围）
 */
export const getMarketCategories = () => {
  return client.get('/api/market/categories')
}

/**
 * 手动刷新市场数据（管理员或农户可用）
 * 用于强制同步最新数据
 */
export const refreshMarketData = () => {
  return client.post('/api/market/refresh')
}

// 兼容旧接口的别名
export const getProducts = getMarketProducts

export default {
  getMarketProducts,
  getMarketStats,
  getMarketCategories,
  refreshMarketData,
  getProducts
}
