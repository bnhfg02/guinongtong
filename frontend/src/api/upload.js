import client from './client'

/**
 * 上传单张图片
 * @param {File} file - 图片文件对象
 * @returns {Promise} 上传结果，包含图片URL
 */
export const uploadImage = (file) => {
  const formData = new FormData()
  formData.append('image', file)
  
  // 注意：不要手动设置 Content-Type: multipart/form-data，axios 会自动处理 boundary
  return client.post('/api/upload/image', formData, {
    timeout: 30000, // 30秒超时（上传可能较慢）
  })
}

/**
 * 批量上传多张图片
 * @param {File[]} files - 图片文件数组（最多3张）
 * @returns {Promise} 上传结果，包含所有图片的URL
 */
export const uploadImages = (files) => {
  const formData = new FormData()
  files.forEach(file => {
    formData.append('images', file)
  })
  
  // 注意：不要手动设置 Content-Type: multipart/form-data
  return client.post('/api/upload/images', formData, {
    timeout: 60000, // 60秒超时（批量上传）
  })
}

/**
 * 删除已上传的图片
 * @param {string} filename - 文件名
 * @returns {Promise} 删除结果
 */
export const deleteImage = (filename) => {
  return client.delete(`/api/upload/image/${filename}`)
}
