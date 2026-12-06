import React, { useState, useEffect } from 'react'
import { Card, Tag, Button, Space, Typography, Alert, Spin, Table, Descriptions } from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  ApiOutlined,
  DatabaseOutlined,
  ReloadOutlined,
  EyeOutlined
} from '@ant-design/icons'
import { getMarketProducts, getMarketStats, getMarketCategories } from '@/api/market'

const { Text, Title, Paragraph } = Typography

const APIDiagnostic = ({ visible, onClose }) => {
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState({
    products: null,
    stats: null,
    categories: null
  })
  const [rawResponses, setRawResponses] = useState({})
  const [error, setError] = useState(null)

  const runDiagnostic = async () => {
    setTesting(true)
    setError(null)
    
    console.log('[APIDiagnostic] ════════════════════════════════════')
    console.log('[APIDiagnostic] 🚀 开始API诊断测试...')
    
    try {
      // 测试三个API接口
      const [productsRes, statsRes, categoriesRes] = await Promise.allSettled([
        getMarketProducts({ pageSize: 5 }),
        getMarketStats(),
        getMarketCategories().catch(() => Promise.reject({ message: 'Categories API failed' }))
      ])

      // 处理Products API结果
      if (productsRes.status === 'fulfilled') {
        const res = productsRes.value
        console.log('[APIDiagnostic] ✅ Products API 原始响应:', res)
        
        setRawResponses(prev => ({ ...prev, products: res }))
        
        let list = []
        let parseMethod = 'unknown'
        
        if (res && typeof res === 'object') {
          if (Array.isArray(res.data?.list)) {
            list = res.data.list
            parseMethod = 'res.data.list (标准分页格式)'
          } else if (Array.isArray(res.data)) {
            list = res.data
            parseMethod = 'res.data (非分页数组)'
          } else if (Array.isArray(res)) {
            list = res
            parseMethod = 'res (直接数组)'
          }
        }
        
        setResults(prev => ({
          ...prev,
          products: {
            success: true,
            count: Array.isArray(list) ? list.length : 0,
            parseMethod,
            hasData: !!res?.data,
            dataType: typeof res?.data,
            keys: res ? Object.keys(res) : [],
            dataKeys: res?.data ? Object.keys(res.data) : [],
            sample: Array.isArray(list) && list.length > 0 ? list[0] : null
          }
        }))
        
        console.log('[APIDiagnostic] 📦 Products 解析结果:', { count: list.length, method: parseMethod })
        
      } else {
        console.error('[APIDiagnostic] ❌ Products API 失败:', productsRes.reason)
        setResults(prev => ({
          ...prev,
          products: {
            success: false,
            error: productsRes.reason?.message || 'Unknown error',
            status: productsRes.reason?.response?.status,
            isAuthError: productsRes.reason?.response?.status === 401
          }
        }))
      }

      // 处理Stats API结果
      if (statsRes.status === 'fulfilled') {
        const res = statsRes.value
        console.log('[APIDiagnostic] ✅ Stats API 响应:', res)
        
        setRawResponses(prev => ({ ...prev, stats: res }))
        
        setResults(prev => ({
          ...prev,
          stats: {
            success: true,
            totalActive: res?.data?.overview?.totalActive || res?.totalActive || 0,
            todayNew: res?.data?.overview?.todayNew || res?.todayNew || 0,
            rawData: res
          }
        }))
      } else {
        console.error('[APIDiagnostic] ❌ Stats API 失败:', statsRes.reason)
        setResults(prev => ({
          ...prev,
          stats: {
            success: false,
            error: statsRes.reason?.message
          }
        }))
      }

      // 处理Categories API结果
      if (categoriesRes.status === 'fulfilled') {
        setResults(prev => ({
          ...prev,
          categories: {
            success: true,
            count: Array.isArray(categoriesRes.value?.data) ? categoriesRes.value.data.length : 0
          }
        }))
      } else {
        setResults(prev => ({
          ...prev,
          categories: {
            success: false,
            error: categoriesRes.reason?.message
          }
        }))
      }

    } catch (err) {
      console.error('[APIDiagnostic] ❌ 诊断过程出错:', err)
      setError(err.message)
    } finally {
      setTesting(false)
      console.log('[APIDiagnostic] ════════════════════════════════════')
    }
  }

  useEffect(() => {
    if (visible) {
      runDiagnostic()
    }
  }, [visible])

  return (
    <Card
      title={
        <Space>
          <ApiOutlined style={{ color: '#1890ff' }} />
          <span>API 诊断工具</span>
        </Space>
      }
      extra={
        <Space>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={runDiagnostic} 
            loading={testing}
            type="primary"
            size="small"
          >
            重新测试
          </Button>
          <Button size="small" onClick={onClose}>关闭</Button>
        </Space>
      }
      style={{ marginBottom: 16 }}
    >
      {testing && (
        <div style={{ textAlign: 'center', padding: 20 }}>
          <Spin indicator={<LoadingOutlined style={{ fontSize: 32 }} spin />} />
          <div style={{ marginTop: 12 }}>正在测试API连接...</div>
        </div>
      )}

      {!testing && (
        <>
          {/* 总体状态 */}
          <Alert
            type={results.products?.success && results.stats?.success ? "success" : "warning"}
            showIcon
            icon={results.products?.success && results.stats?.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
            message={
              results.products?.success && results.stats?.success
                ? "✅ 所有核心API正常工作"
                : "⚠️ 检测到API异常，请查看下方详细信息"
            }
            description={
              <div>
                <div>Products API: {results.products?.success ? `✅ 成功 (${results.products.count}个商品)` : `❌ 失败 - ${results.products?.error}`}</div>
                <div>Stats API: {results.stats?.success ? `✅ 成功 (在售${results.stats?.totalActive}个)` : `❌ 失败`}</div>
              </div>
            }
            style={{ marginBottom: 16 }}
          />

          {/* Products API 详情 */}
          <Card size="small" title="🛒 Products API (/api/market/products)" style={{ marginBottom: 12 }}>
            {results.products?.success ? (
              <Descriptions column={2} size="small" bordered>
                <Descriptions.Item label="状态">
                  <Tag color="success">成功</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="商品数量">
                  <Text strong style={{ color: '#52c41a', fontSize: 16 }}>{results.products.count}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="解析方法" span={2}>
                  <Tag color="blue">{results.products.parseMethod}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="响应类型" span={2}>
                  <code>{products.products?.dataType}</code>
                </Descriptions.Item>
                <Descriptions.Item label="数据字段" span={2}>
                  {results.products.dataKeys?.map(k => <Tag key={k}>{k}</Tag>)}
                </Descriptions.Item>
                {results.products.sample && (
                  <Descriptions.Item label="示例商品" span={2}>
                    <pre style={{ fontSize: 11, background: '#f5f5f5', padding: 8, borderRadius: 4 }}>
                      {JSON.stringify(results.products.sample, null, 2).substring(0, 300)}...
                    </pre>
                  </Descriptions.Item>
                )}
              </Descriptions>
            ) : (
              <div>
                <Tag color="error">失败</Tag>
                <Text type="danger">{results.products?.error}</Text>
                {results.products?.isAuthError && (
                  <Alert
                    type="error"
                    message="认证失败 (401)"
                    description="您的登录令牌已过期或无效。请重新登录后再试。"
                    showIcon
                    style={{ marginTop: 8 }}
                  />
                )}
              </div>
            )}
          </Card>

          {/* Stats API 详情 */}
          <Card size="small" title="📊 Stats API (/api/market/stats)">
            {results.stats?.success ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <Text>总在售商品：</Text>
                  <Text strong style={{ fontSize: 18, color: '#52c41a', marginLeft: 8 }}>
                    {results.stats.totalActive}
                  </Text>
                </div>
                <div>
                  <Text>今日新增：</Text>
                  <Text strong style={{ color: '#1890ff', marginLeft: 8 }}>
                    {results.stats.todayNew}
                  </Text>
                </div>
              </Space>
            ) : (
              <Tag color="error">❌ {results.stats?.error || '未知错误'}</Tag>
            )}
          </Card>

          {/* 原始响应（可折叠） */}
          {Object.keys(rawResponses).length > 0 && (
            <details style={{ marginTop: 12 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#1890ff' }}>
                🔍 查看原始API响应（开发者用）
              </summary>
              <pre style={{
                background: '#1e1e1e',
                color: '#d4d4d4',
                padding: 12,
                borderRadius: 6,
                fontSize: 11,
                maxHeight: 300,
                overflow: 'auto',
                marginTop: 8
              }}>
                {JSON.stringify(rawResponses, null, 2)}
              </pre>
            </details>
          )}

          {/* 错误信息 */}
          {error && (
            <Alert
              type="error"
              message="诊断过程出错"
              description={error}
              showIcon
              style={{ marginTop: 12 }}
            />
          )}
        </>
      )}
    </Card>
  )
}

export default APIDiagnostic
