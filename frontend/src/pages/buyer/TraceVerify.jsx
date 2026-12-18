import React, { useState, useEffect } from 'react'
import { Card, Tag, Button, Row, Col, Spin } from 'antd'
import { useParams, useNavigate } from 'react-router-dom'
import client from '@/api/client'

const stageInfo = {
  planting: { label: '种植', emoji: '🌱', color: '#16a34a' },
  growing: { label: '生长管理', emoji: '🌿', color: '#22c55e' },
  harvesting: { label: '采收', emoji: '🍊', color: '#f97316' },
  processing: { label: '分级加工', emoji: '⚙️', color: '#2563eb' },
  packaging: { label: '包装', emoji: '📦', color: '#9333ea' },
  warehousing: { label: '入库检测', emoji: '🏭', color: '#0891b2' },
  shipping: { label: '发运', emoji: '🚛', color: '#d97706' },
}

// 从 extra_data 中提取关键信息用于展示
function getExtraFields(trace) {
  const e = trace.extra_data || {}
  const result = {}
  if (e.temperature) result['温度'] = e.temperature
  if (e.humidity) result['湿度'] = e.humidity + '%'
  if (e.fertilizer) result['施肥'] = e.fertilizer
  if (e.pesticide) result['农药'] = e.pesticide
  if (e.brix) result['糖度'] = e.brix + '°Brix'
  if (e.phyto_cert) result['检疫证书'] = e.phyto_cert
  if (e.form_e) result['原产地证'] = e.form_e
  if (e.destination) result['目的地'] = e.destination
  if (e.plot_area) result['种植面积'] = e.plot_area
  return result
}

export default function TraceVerify() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [activeStage, setActiveStage] = useState(null)
  const [traceData, setTraceData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let current = true
    setLoading(true)
    setTraceData(null)
    setActiveStage(null)
    client.get(`/api/logistics/trace/${encodeURIComponent(productId)}`)
      .then(({ data }) => {
        if (current) setTraceData(data)
      })
      .catch(err => console.warn('[TraceVerify]', err.message))
      .finally(() => {
        if (current) setLoading(false)
      })
    return () => { current = false }
  }, [productId])

  if (loading) {
    return (
      <div className="text-center py-20">
        <Spin size="large" />
        <p className="mt-4 text-gray-400">正在加载溯源信息...</p>
      </div>
    )
  }

  if (!traceData) {
    return (
      <div className="text-center py-20 text-gray-400">
        <div className="text-4xl mb-3">🔍</div>
        <p>未找到该产品的溯源信息</p>
        <Button className="mt-4" onClick={() => navigate(-1)}>← 返回</Button>
      </div>
    )
  }

  const product = traceData.product || {}
  const farmer = traceData.farmer || {}
  const traces = traceData.traces || []

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button onClick={() => navigate(-1)}>← 返回</Button>
        <h2 className="text-2xl font-bold text-gray-700 m-0">🔍 商品溯源</h2>
      </div>

      {/* 产品概览 */}
      <Card className="rounded-xl mb-4" style={{ borderColor: '#e8f5e9' }}>
        <Row gutter={16} align="middle">
          <Col span={4}>
            <div className="w-20 h-20 rounded-xl overflow-hidden">
              <img
                src={product.cover_image || 'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=160'}
                className="w-full h-full object-cover"
                alt={product.name_zh}
              />
            </div>
          </Col>
          <Col span={12}>
            <div className="font-bold text-xl text-gray-800">{product.name_zh || '广西特色农产品'}</div>
            <div className="text-gray-500">
              {farmer.nickname || '广西农场'} · {product.origin || '广西'}
            </div>
          </Col>
          <Col span={8} className="text-right">
            <div className="text-xs text-gray-400 mb-1">商品编号</div>
            <div className="text-xs font-mono text-gray-600 bg-gray-100 rounded px-2 py-1 break-all">
              {productId}
            </div>
          </Col>
        </Row>
      </Card>

      {/* 溯源统计 */}
      <div className="flex gap-3 mb-4">
        <Tag color="green" className="text-sm px-3 py-1">
          共 {traces.length} 条记录
        </Tag>
        <Tag color="blue" className="text-sm px-3 py-1">
          📍 {traces.length > 0 ? traces[traces.length - 1].location : '—'}
        </Tag>
      </div>

      {/* 7阶段溯源时间轴 */}
      <Card title="📋 全流程溯源记录" className="rounded-xl" style={{ borderColor: '#e8f5e9' }}>
        <div className="space-y-4">
          {traces.length === 0 ? (
            <div className="text-center py-8 text-gray-400">暂无溯源记录</div>
          ) : traces.map((trace, index) => {
            const info = stageInfo[trace.stage] || { label: trace.stage, emoji: '📍', color: '#666' }
            const isActive = activeStage === index
            const extraFields = getExtraFields(trace)

            return (
              <div
                key={trace.id || index}
                className={`relative flex gap-4 p-4 rounded-xl cursor-pointer transition-all border-2 ${
                  isActive ? 'border-green-400 bg-green-50 shadow-md' : 'border-transparent hover:border-gray-200'
                }`}
                onClick={() => setActiveStage(isActive ? null : index)}
              >
                {/* 竖线 */}
                {index < traces.length - 1 && (
                  <div className="absolute left-8 top-14 bottom-0 w-0.5 bg-green-200 z-0" />
                )}

                {/* 阶段图标 */}
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl z-10 flex-shrink-0 border-2 border-white shadow-sm"
                  style={{ background: info.color }}
                >
                  {info.emoji}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Tag color="green">{index + 1}</Tag>
                    <span className="font-bold text-gray-700">
                      {trace.title || info.label}
                    </span>
                    <span className="text-xs text-gray-400 ml-auto">
                      {trace.timestamp
                        ? new Date(trace.timestamp).toLocaleDateString('zh-CN')
                        : trace.occurredAt
                          ? new Date(trace.occurredAt).toLocaleDateString('zh-CN')
                          : '—'
                      }
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{trace.description}</p>

                  {isActive && (
                    <div className="mt-3 pt-3 border-t border-green-200 grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-gray-400">📍 地点：</span>{trace.location}</div>
                      <div><span className="text-gray-400">👤 操作人：</span>{trace.operator}</div>
                      {Object.entries(extraFields).map(([k, v]) => (
                        <div key={k}>
                          <span className="text-gray-400">{k}：</span>{v}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
