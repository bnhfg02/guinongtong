import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Spin, Button, message } from 'antd'
import TrackingTimeline from '@/components/logistics/TrackingTimeline'
import { getLogistics } from '@/api/logistics'

/**
 * Normalize a logistics_node row from the DB format to what TrackingTimeline expects.
 * DB columns: { id, location, status, description, operator, timestamp }
 * Expected by TrackingTimeline: { nodeType, nodeName, country, city, occurredAt, operator, remark }
 */
function normalizeNode(node, index) {
  const typeMap = {
    0: 'origin',
    1: 'transit',
    2: 'customs',
    3: 'port',
    4: 'transit',
    5: 'destination',
  }
  const nodeType = node.nodeType || typeMap[index] || 'transit'
  return {
    ...node,
    nodeType,
    nodeName: node.nodeName || node.location || '—',
    country:  node.country  || (index >= 3 ? '越南' : '中国'),
    city:     node.city     || node.location?.split('·')[0] || '',
    occurredAt: node.occurredAt || node.timestamp,
    remark:   node.remark   || node.description,
  }
}

export default function LogisticsTrack() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const [logistics, setLogistics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLogistics = async () => {
      if (!orderId) return
      setLoading(true)
      try {
        const res = await getLogistics(orderId)
        const data = res?.data || res
        if (data?.logistics) {
          const combined = {
            ...data.logistics,
            // Map snake_case DB names to camelCase expected by TrackingTimeline
            trackingNo: data.logistics.trackingNo || data.logistics.tracking_no,
            carrier:    data.logistics.carrier,
            status:     data.logistics.status,
            estimatedArrival: data.logistics.estimatedArrival || data.logistics.estimated_arrival,
            originAddr:       data.logistics.originAddr       || data.logistics.departurePort || data.logistics.departure_port,
            destinationAddr:  data.logistics.destinationAddr  || data.logistics.destinationPort || data.logistics.destination_port,
            currentNode:      data.logistics.currentNode      || (data.nodes?.length > 0 ? data.nodes[data.nodes.length - 1].location : '—'),
            currentCountry:   data.logistics.currentCountry   || '运输中',
            nodes: (data.nodes || []).map(normalizeNode),
          }
          setLogistics(combined)
        } else {
          setLogistics(null)
        }
      } catch (err) {
        console.warn('[LogisticsTrack] API error:', err)
        // 预览模式下静默处理
      } finally {
        setLoading(false)
      }
    }
    fetchLogistics()
  }, [orderId])

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Button onClick={() => navigate(-1)}>← 返回</Button>
        <h2 className="text-2xl font-bold text-gray-700 m-0">物流追踪</h2>
      </div>
      {loading ? (
        <div className="text-center py-16"><Spin size="large" /></div>
      ) : logistics ? (
        <TrackingTimeline logistics={logistics} />
      ) : (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🚚</div>
          <p>暂无物流信息</p>
          <p className="text-sm mt-2">订单确认后将自动更新物流状态</p>
        </div>
      )}
    </div>
  )
}
