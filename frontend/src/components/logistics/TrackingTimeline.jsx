import React from 'react'
import { Card, Tag, Steps, Row, Col, Badge, Descriptions, Tooltip } from 'antd'
import { CheckCircleOutlined, ClockCircleOutlined, LoadingOutlined, EnvironmentOutlined } from '@ant-design/icons'

const nodeTypeLabel = {
  origin: { label: '发货地', color: '#16a34a', icon: '📦' },
  transit: { label: '中转', color: '#2563eb', icon: '🚛' },
  customs: { label: '海关', color: '#d97706', icon: '🛂' },
  port: { label: '港口', color: '#9333ea', icon: '🚢' },
  destination: { label: '目的地', color: '#0891b2', icon: '🏪' },
}

const statusMap = {
  preparing: { label: '准备中', color: 'orange' },
  in_transit: { label: '运输中', color: 'processing' },
  customs: { label: '清关中', color: 'purple' },
  delivered: { label: '已送达', color: 'success' },
}

function NodeCard({ node, isActive, isCompleted }) {
  const typeInfo = nodeTypeLabel[node.nodeType] || { label: node.nodeType, color: '#666', icon: '📍' }

  return (
    <div className={`rounded-xl p-4 border-2 transition-all ${
      isActive ? 'border-blue-400 bg-blue-50 shadow-md' :
      isCompleted ? 'border-green-300 bg-green-50' :
      'border-gray-200 bg-gray-50 opacity-60'
    }`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{typeInfo.icon}</span>
          <div>
            <div className="font-bold text-gray-800 text-sm">{node.nodeName}</div>
            <div className="text-xs text-gray-500">{node.country} · {node.city}</div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Tag color={isCompleted ? 'green' : isActive ? 'processing' : 'default'} className="text-xs">
            {typeInfo.label}
          </Tag>
          {isCompleted && <CheckCircleOutlined style={{ color: '#16a34a' }} />}
          {isActive && <LoadingOutlined style={{ color: '#2563eb' }} />}
        </div>
      </div>

      {/* 温湿度数据 */}
      {(node.temperature || node.humidity) && (
        <div className="flex gap-4 mb-2 text-xs">
          {node.temperature && (
            <span className="text-blue-600">🌡️ {node.temperature}°C</span>
          )}
          {node.humidity && (
            <span className="text-cyan-600">💧 {node.humidity}%</span>
          )}
        </div>
      )}

      {/* 操作人与时间 */}
      <div className="text-xs text-gray-500 border-t border-gray-200 pt-2 mt-2">
        <div className="flex justify-between">
          <span>👤 {node.operator}</span>
          <span>🕐 {new Date(node.occurredAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        {node.remark && (
          <div className="text-gray-400 mt-1 leading-relaxed">{node.remark}</div>
        )}
      </div>
    </div>
  )
}

export default function TrackingTimeline({ logistics }) {
  if (!logistics) return <div className="text-center text-gray-400 py-8">暂无物流数据</div>

  const nodes = logistics.nodes || []
  // 找当前活跃节点（最后一个有数据的节点）
  const activeIndex = nodes.length - 1

  return (
    <div className="space-y-4">
      {/* 物流概况 */}
      <Card className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="font-bold text-lg text-gray-700">📦 运单号：{logistics.trackingNo}</span>
            <Tag color="blue" className="ml-2">{logistics.carrier}</Tag>
          </div>
          <Tag color={statusMap[logistics.status]?.color || 'default'} className="text-sm px-3 py-1">
            {statusMap[logistics.status]?.label || logistics.status}
          </Tag>
        </div>

        <Row gutter={16}>
          <Col span={8}>
            <div className="text-center p-3 bg-green-50 rounded-xl">
              <div className="text-xs text-gray-500 mb-1">出发地</div>
              <div className="font-bold text-green-700">📍 {logistics.originAddr?.slice(0, 10)}...</div>
            </div>
          </Col>
          <Col span={8}>
            <div className="text-center p-3 bg-blue-50 rounded-xl">
              <div className="text-xs text-gray-500 mb-1">当前位置</div>
              <div className="font-bold text-blue-700">🔵 {logistics.currentNode}</div>
              <div className="text-xs text-gray-400">{logistics.currentCountry}</div>
            </div>
          </Col>
          <Col span={8}>
            <div className="text-center p-3 bg-orange-50 rounded-xl">
              <div className="text-xs text-gray-500 mb-1">目的地</div>
              <div className="font-bold text-orange-700">🎯 {logistics.destinationAddr?.slice(0, 10)}...</div>
            </div>
          </Col>
        </Row>

        {logistics.estimatedArrival && (
          <div className="mt-3 text-center text-sm text-gray-500">
            预计到达：<span className="font-bold text-blue-600">
              {new Date(logistics.estimatedArrival).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}
            </span>
            {' · '}
            <span className="text-green-600">{logistics.transportMode}</span>
            {' · '}
            <span className="text-gray-400">关税状态：</span>
            <Tag color={logistics.customsStatus === 'cleared' ? 'green' : 'orange'} className="text-xs">
              {logistics.customsStatus === 'cleared' ? '✅ 清关完成' : '⏳ 清关中'}
            </Tag>
          </div>
        )}
      </Card>

      {/* 物流节点时间轴 */}
      <Card title="📍 物流轨迹" className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
        <div className="relative">
          {nodes.map((node, index) => (
            <div key={node.id} className="flex gap-4 mb-4 relative">
              {/* 竖线连接 */}
              {index < nodes.length - 1 && (
                <div className="absolute left-5 top-10 bottom-0 w-0.5 bg-gradient-to-b from-green-400 to-blue-300" />
              )}

              {/* 节点圆点 */}
              <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center z-10 border-2 shadow-sm"
                style={{
                  background: index <= activeIndex ? (index === activeIndex ? '#2563eb' : '#16a34a') : '#e5e7eb',
                  borderColor: index <= activeIndex ? 'white' : '#d1d5db',
                }}>
                <span className="text-white text-base">
                  {nodeTypeLabel[node.nodeType]?.icon || '📍'}
                </span>
              </div>

              {/* 节点内容 */}
              <div className="flex-1 pb-2">
                <NodeCard
                  node={node}
                  isActive={index === activeIndex}
                  isCompleted={index < activeIndex}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
