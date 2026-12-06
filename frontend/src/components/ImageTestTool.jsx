/**
 * 图片加载验证工具
 * 用于快速诊断图片是否能在浏览器中正常显示
 */

import React, { useState, useEffect } from 'react'
import { Card, Button, Row, Col, Typography, Spin, Alert } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined, ReloadOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

const API_BASE = import.meta.env?.VITE_API_BASE || 'http://localhost:3001'

const ImageTestTool = () => {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [testResults, setTestResults] = useState([])

  // 测试图片列表（从数据库获取的真实路径）
  const testImagePaths = [
    '/uploads/products/32811742-48bd-43c2-8067-34c70eea2b35.jpg', // 沃柑
    '/uploads/products/893a551f-fcca-40ea-b491-038a4a04e9a3.png', // 罗汉果
    '/uploads/products/d2c09825-00fd-432d-84e8-0ae3cc19fc6e.png', // 沙田柚
    '/uploads/products/bd3c797b-9055-4eba-b1aa-9989b1a70aea.png', // 六堡茶
    '/uploads/products/6bdea5a0-c815-4b30-ad22-9baa4898f8d5.png', // 桂皮
    '/uploads/products/12c2debd-4434-4868-91ed-029b655d8bf9.jpg', // 六堡茶2
  ]

  const imageNames = [
    '沃柑 特级',
    '罗汉果 特级',
    '沙田柚 特级',
    '六堡茶 特级',
    '桂皮 一级',
    '六堡茶 特级(流程图)',
  ]

  const runTest = () => {
    setLoading(true)
    const results = []

    testImagePaths.forEach((path, index) => {
      const fullUrl = `${API_BASE}${path}`
      results.push({
        id: index,
        name: imageNames[index],
        path: path,
        url: fullUrl,
        status: 'testing', // testing, success, error
        loadTime: null,
      })
    })

    setTestResults(results)

    results.forEach((result, idx) => {
      const img = new Image()
      const startTime = Date.now()

      img.onload = () => {
        const loadTime = Date.now() - startTime
        setTestResults(prev => prev.map(r => 
          r.id === idx ? { ...r, status: 'success', loadTime } : r
        ))
        
        if (idx === results.length - 1) {
          setLoading(false)
        }
      }

      img.onerror = () => {
        setTestResults(prev => prev.map(r => 
          r.id === idx ? { ...r, status: 'error', loadTime: null } : r
        ))
        
        if (idx === results.length - 1) {
          setLoading(false)
        }
      }

      img.src = result.url
    })
  }

  useEffect(() => {
    runTest()
  }, [])

  const successCount = testResults.filter(r => r.status === 'success').length
  const errorCount = testResults.filter(r => r.status === 'error').length

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      <Card>
        <Title level={3}>🖼️ 图片加载验证工具</Title>
        <Text type="secondary">
          此工具用于测试产品图片是否能在浏览器中正常加载。如果所有图片都能成功显示，说明后端服务和CORS配置都正常。
        </Text>

        <div style={{ marginTop: 16, marginBottom: 16 }}>
          <Alert
            type={errorCount === 0 ? 'success' : 'warning'}
            message={`测试结果：${successCount}/${testResults.length} 成功，${errorCount} 失败`}
            description={
              errorCount === 0 
                ? '✅ 所有图片都可以正常加载！如果农产品市场页面仍无法显示图片，请尝试强制刷新浏览器缓存（Ctrl+Shift+R）'
                : `⚠️ 有 ${errorCount} 个图片加载失败，请检查网络连接或后端服务状态`
            }
            showIcon
          />
          
          <Button 
            type="primary" 
            icon={<ReloadOutlined />} 
            onClick={runTest}
            loading={loading}
            style={{ marginTop: 12 }}
          >
            重新测试
          </Button>
        </div>

        <Row gutter={[16, 16]}>
          {testResults.map(result => (
            <Col xs={24} sm={12} md={8} key={result.id}>
              <Card 
                size="small"
                title={
                  <span>
                    {result.status === 'success' && <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />}
                    {result.status === 'error' && <CloseCircleOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />}
                    {result.status === 'testing' && <Spin size="small" style={{ marginRight: 8 }} />}
                    {result.name}
                  </span>
                }
              >
                <div style={{ textAlign: 'center' }}>
                  {result.status === 'success' ? (
                    <div>
                      <img 
                        src={result.url} 
                        alt={result.name}
                        style={{ 
                          width: '100%', 
                          height: 150, 
                          objectFit: 'cover',
                          borderRadius: 8,
                          marginBottom: 8 
                        }} 
                      />
                      <Text type="success" strong>✅ 加载成功</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        耗时: {result.loadTime}ms
                      </Text>
                    </div>
                  ) : result.status === 'error' ? (
                    <div style={{ padding: '20px 0' }}>
                      <CloseCircleOutlined style={{ fontSize: 48, color: '#ff4d4f' }} />
                      <br />
                      <Text type="danger" strong>❌ 加载失败</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {result.url.substring(0, 50)}...
                      </Text>
                    </div>
                  ) : (
                    <div style={{ padding: '40px 0' }}>
                      <Spin size="large" />
                      <br />
                      <Text type="secondary">测试中...</Text>
                    </div>
                  )}
                </div>
                
                <div style={{ marginTop: 8, fontSize: 11, color: '#999', wordBreak: 'break-all' }}>
                  路径: {result.path}
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  )
}

export default ImageTestTool
