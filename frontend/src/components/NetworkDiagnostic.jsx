import React, { useState, useEffect } from 'react'
import { Card, Button, Tag, Alert, Space, Spin, Typography, Divider, Steps } from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  WifiOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons'
import { checkServerHealth } from '@/api/client'

const { Text, Title, Paragraph } = Typography

const NetworkDiagnostic = ({ visible, onClose }) => {
  const [diagnosing, setDiagnosing] = useState(false)
  const [results, setResults] = useState({
    network: null,
    server: null,
    database: null,
    cors: null
  })
  const [currentStep, setCurrentStep] = useState(0)

  const steps = [
    { title: '网络连接', icon: <WifiOutlined /> },
    { title: '后端服务', icon: <CloudServerOutlined /> },
    { title: '数据库', icon: <DatabaseOutlined /> },
    { title: 'CORS配置', icon: <ExclamationCircleOutlined /> }
  ]

  const runDiagnostic = async () => {
    setDiagnosing(true)
    setResults({ network: null, server: null, database: null, cors: null })
    
    try {
      setCurrentStep(0)
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const online = navigator.onLine
      setResults(prev => ({
        ...prev,
        network: {
          success: online,
          message: online ? '✅ 网络连接正常' : '❌ 网络已断开',
          details: {
            online: navigator.onLine,
            connectionType: navigator.connection?.effectiveType || '未知',
            downlink: navigator.connection?.downlink ? `${navigator.connection.downlink} Mbps` : '未知'
          }
        }
      }))
      
      if (!online) {
        setDiagnosing(false)
        return
      }

      setCurrentStep(1)
      await new Promise(resolve => setTimeout(resolve, 800))
      
      const serverResult = await checkServerHealth()
      setResults(prev => ({
        ...prev,
        server: {
          success: serverResult.success,
          message: serverResult.success 
            ? `✅ 后端服务运行正常 (响应时间: ${Date.now() - startTime}ms)` 
            : `❌ ${serverResult.error}`,
          details: serverResult
        }
      }))
      
      const startTime = Date.now()

      if (!serverResult.success) {
        setDiagnosing(false)
        return
      }

      setCurrentStep(2)
      await new Promise(resolve => setTimeout(resolve, 600))
      
      try {
        const dbCheckResponse = await fetch('http://localhost:3001/health', {
          method: 'GET',
          timeout: 3000
        })
        
        if (dbCheckResponse.ok) {
          const dbData = await dbCheckResponse.json()
          setResults(prev => ({
            ...prev,
            database: {
              success: true,
              message: '✅ 数据库连接正常',
              details: dbData
            }
          }))
        } else {
          throw new Error(`HTTP ${dbCheckResponse.status}`)
        }
      } catch (dbErr) {
        setResults(prev => ({
          ...prev,
          database: {
            success: false,
            message: '⚠️ 无法验证数据库连接（需后端正常运行）',
            error: dbErr.message
          }
        }))
      }

      setCurrentStep(3)
      await new Promise(resolve => setTimeout(resolve, 400))
      
      try {
        const corsTestResponse = await fetch('http://localhost:3001/health', {
          method: 'OPTIONS',
          headers: {
            'Origin': window.location.origin,
            'Access-Control-Request-Method': 'GET'
          }
        })
        
        const corsHeaders = {
          'Access-Control-Allow-Origin': corsTestResponse.headers.get('Access-Control-Allow-Origin'),
          'Access-Control-Allow-Methods': corsTestResponse.headers.get('Access-Control-Allow-Methods')
        }
        
        setResults(prev => ({
          ...prev,
          cors: {
            success: true,
            message: '✅ CORS配置正常',
            details: corsHeaders
          }
        }))
      } catch (corsErr) {
        setResults(prev => ({
          ...prev,
          cors: {
            success: false,
            message: '❌ CORS配置可能有问题',
            error: corsErr.message,
            suggestion: '请检查后端 app.js 中的 CORS 配置是否包含当前前端地址'
          }
        }))
      }

    } catch (err) {
      console.error('[DIAGNOSTIC] 诊断过程出错:', err)
    } finally {
      setDiagnosing(false)
    }
  }

  useEffect(() => {
    if (visible) {
      runDiagnostic()
    }
  }, [visible])

  if (!visible) return null

  const allPassed = Object.values(results).every(r => r && r.success)

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.5)',
      zIndex: 10000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20
    }}>
      <Card 
        title={
          <Space>
            <ExclamationCircleOutlined style={{ color: '#1890ff', fontSize: 24 }} />
            <Title level={4} style={{ margin: 0 }}>🔍 网络连接诊断工具</Title>
          </Space>
        }
        style={{ maxWidth: 800, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
        extra={<Button onClick={onClose}>关闭</Button>}
      >
        <Steps current={currentStep} items={steps} style={{ marginBottom: 24 }} />

        {!allPassed && !diagnosing && (
          <Alert
            message="检测到问题"
            description="系统检测到网络或服务器存在问题，请查看下方详细信息并按照建议进行修复"
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        {allPassed && !diagnosing && (
          <Alert
            message="所有检查通过 ✅"
            description="网络、服务器、数据库和CORS配置均正常，如果仍有问题，请尝试刷新页面"
            type="success"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <Divider />

        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {/* 网络检查 */}
          <Card size="small" title={<><WifiOutlined /> 网络连接</>}>
            {results.network ? (
              <div>
                <Tag color={results.network.success ? 'success' : 'error'} icon={results.network.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />}>
                  {results.network.success ? '正常' : '异常'}
                </Tag>
                <Text>{results.network.message}</Text>
                {results.network.details && (
                  <pre style={{ marginTop: 8, padding: 8, background: '#f5f5f5', borderRadius: 4, fontSize: 12 }}>
                    {JSON.stringify(results.network.details, null, 2)}
                  </pre>
                )}
                {!results.network.success && (
                  <Alert
                    type="error"
                    message="解决方案"
                    description="1. 检查网线/WiFi连接 2. 重启路由器 3. 检查系统网络设置"
                    style={{ marginTop: 8 }}
                  />
                )}
              </div>
            ) : (
              <Spin indicator={<LoadingOutlined style={{ fontSize: 24 }} spin />} />
            )}
          </Card>

          {/* 服务器检查 */}
          <Card size="small" title={<><CloudServerOutlined /> 后端服务 (localhost:3001)</>}>
            {results.server ? (
              <div>
                <Tag color={results.server.success ? 'success' : 'error'} icon={results.server.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />}>
                  {results.server.success ? '运行中' : '未启动'}
                </Tag>
                <Text>{results.server.message}</Text>
                {!results.server.success && (
                  <div style={{ marginTop: 12 }}>
                    <Alert
                      type="error"
                      message="⚠️ 后端服务未启动！"
                      description={
                        <div>
                          <Paragraph><strong>请按以下步骤启动后端服务：</strong></Paragraph>
                          <ol>
                            <li>打开终端/命令提示符</li>
                            <li>进入后端目录：<code>cd backend</code></li>
                            <li>安装依赖（首次）：<code>npm install</code></li>
                            <li>启动服务：<code>npm run dev</code></li>
                          </ol>
                          <Paragraph><strong>或者使用快捷命令：</strong></Paragraph>
                          <pre style={{ background: '#f5f5f5', padding: 8, borderRadius: 4 }}>cd d:\0202\guinongtong\backend &amp;&amp; npm run dev</pre>
                        </div>
                      }
                    />
                  </div>
                )}
              </div>
            ) : diagnosing && currentStep >= 1 ? (
              <Spin tip="正在连接服务器..." />
            ) : (
              <Text type="secondary">等待检测...</Text>
            )}
          </Card>

          {/* CORS检查 */}
          <Card size="small" title={<><ExclamationCircleOutlined /> 跨域配置 (CORS)</>}>
            {results.cors ? (
              <div>
                <Tag color={results.cors.success ? 'success' : 'warning'} icon={results.cors.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />}>
                  {results.cors.success ? '正常' : '需检查'}
                </Tag>
                <Text>{results.cors.message}</Text>
                {results.cors.details && (
                  <pre style={{ marginTop: 8, padding: 8, background: '#f5f5f5', borderRadius: 4, fontSize: 12 }}>
                    {JSON.stringify(results.cors.details, null, 2)}
                  </pre>
                )}
                {!results.cors.success && results.cors.suggestion && (
                  <Alert
                    type="warning"
                    message="CORS问题"
                    description={results.cors.suggestion}
                    style={{ marginTop: 8 }}
                  />
                )}
              </div>
            ) : (
              <Text type="secondary">等待检测...</Text>
            )}
          </Card>
        </Space>

        <Divider />

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Button 
            type="primary" 
            size="large" 
            onClick={runDiagnostic}
            loading={diagnosing}
            icon={<ExclamationCircleOutlined />}
            style={{ marginRight: 12 }}
          >
            {diagnosing ? '诊断中...' : '重新诊断'}
          </Button>
          
          {!results.server?.success && (
            <Button 
              size="large"
              danger
              onClick={() => {
                window.open('https://docs.guinongtong.com/troubleshooting/network', '_blank')
              }}
            >
              📖 查看详细文档
            </Button>
          )}
        </div>

        <div style={{ marginTop: 16, padding: 12, background: '#e6f7ff', borderRadius: 8 }}>
          <Title level={5}>💡 常见问题快速排查：</Title>
          <ul style={{ paddingLeft: 20, margin: 0 }}>
            <li><strong>端口被占用：</strong>检查3001端口是否被其他程序占用，可使用 <code>netstat -ano | findstr :3001</code></li>
            <li><strong>MySQL未启动：</strong>确保MySQL服务正在运行，可在服务管理器中启动</li>
            <li><strong>依赖缺失：</strong>运行 <code>npm install</code> 安装所有依赖包</li>
            <li><strong>环境变量错误：</strong>检查 <code>.env</code> 文件中的数据库配置是否正确</li>
          </ul>
        </div>
      </Card>
    </div>
  )
}

export default NetworkDiagnostic