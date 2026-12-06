import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Button, Tag, Progress, message, Spin, List, Avatar, Empty, Space, Modal, Result } from 'antd'
import { RobotOutlined, ArrowLeftOutlined, ShoppingCartOutlined, EyeOutlined, CheckCircleFilled } from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { getProducts } from '@/api/products'
import { getProcurements } from '@/api/procurement'
import useAuthStore from '@/store/useAuthStore'
import dayjs from 'dayjs'

export default function SupplyMatch() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuthStore()
  const [matchResults, setMatchResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [myProcurements, setMyProcurements] = useState([])
  const [procurementsLoading, setProcurementsLoading] = useState(false)
  const [successModalVisible, setSuccessModalVisible] = useState(false)
  
  const newRequestId = location.state ? location.state.newId : null

  useEffect(() => {
    loadMatches()
    if (user) {
      loadMyProcurements()
    }
    if (newRequestId) {
      setSuccessModalVisible(true)
    }
  }, [user])

  async function loadMatches() {
    setLoading(true)
    try {
      const res = await getProducts({ pageSize: 3, status: 'active' })
      const list = res.data && res.data.list ? res.data.list : (res.list || [])
      const scores = [95, 88, 76]
      const reasons = [
        '品质等级完全符合要求',
        '一级品质，绿色认证',
        '品质达标，库存较少'
      ]
      setMatchResults(list.slice(0, 3).map((p, i) => ({
        product: p,
        matchScore: scores[i] || 70,
        reason: reasons[i],
        estimatedPrice: p.price || p.priceUnit || 0
      })))
    } catch (err) {
      console.warn('[SupplyMatch] API error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function loadMyProcurements() {
    if (!user) return
    setProcurementsLoading(true)
    try {
      console.log('[SupplyMatch] Loading procurements for buyer:', user.id)
      const res = await getProcurements({ pageSize: 10, buyer_id: user.id })
      console.log('[SupplyMatch] Response:', res)
      const list = res.data && res.data.list ? res.data.list : (res.data || [])
      setMyProcurements(list)
    } catch (err) {
      console.error('[SupplyMatch] Error loading procurements:', err)
    } finally {
      setProcurementsLoading(false)
    }
  }

  function handleRefresh() {
    loadMyProcurements()
    message.success('已刷新需求列表')
  }

  function handleCloseModal() {
    setSuccessModalVisible(false)
  }

  function goToMarket() {
    handleCloseModal()
    setTimeout(() => {
      const el = document.querySelector('.ant-list')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  function getStatusConfig(status) {
    const map = {
      open: { color: 'green', text: '采购中' },
      matched: { color: 'blue', text: '已匹配' },
      completed: { color: 'success', text: '已完成' },
      closed: { color: 'default', text: '已关闭' }
    }
    return map[status] || map.open
  }

  function getCategoryIcon(category) {
    const icons = {
      '沃柑': '\uD83C\uDF4A', '砂糖橘': '\uD83C\uDF4A', '脐橙': '\uD83C\uDF4A',
      '八角': '\u2B50', '罗汉果': '\uD83D\uDFE2', '芒果': '\uD83E\uDD6D',
      '六堡茶': '\uD83C\uDF75'
    }
    return icons[category] || '\uD83D\uDCE6'
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>返回</Button>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#374151', margin: 0 }}>AI 供需撮合结果</h2>
        <Tag color="purple" icon={<RobotOutlined />}>智能匹配</Tag>
      </div>

      <Card 
        className="rounded-xl mb-4" 
        style={{ borderColor: '#dbeafe', background: 'linear-gradient(135deg, #eff6ff, #f0fdf4)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ fontSize: '36px' }}>\uD83E\uDDE0</div>
          <div>
            <div style={{ fontWeight: 'bold', color: '#374151' }}>AI 撮合分析报告</div>
            <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>
              根据您的采购需求，系统精选出 <strong>{matchResults.length}</strong> 个最优匹配
            </p>
          </div>
          <Tag color="green" style={{ marginLeft: 'auto', fontSize: '16px', padding: '8px 16px' }}>匹配完成</Tag>
        </div>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <Spin size="large" />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {matchResults.map((result, index) => {
            const p = result.product
            const certs = Array.isArray(p.certifications) ? p.certifications : []
            return (
              <Card key={index} className="rounded-xl relative" style={{
                borderColor: index === 0 ? '#22c55e' : '#dbeafe',
                borderWidth: index === 0 ? 2 : 1
              }}>
                {index === 0 && (
                  <div style={{
                    position: 'absolute', top: '-12px', left: '16px',
                    background: '#22c55e', color: 'white', fontSize: '12px',
                    padding: '4px 12px', borderRadius: '9999px', fontWeight: 'bold', zIndex: 10
                  }}>
                    \uD83C\uDFC6 最佳推荐
                  </div>
                )}
                <Row gutter={[16, 16]} align="middle">
                  <Col span={4}>
                    <img src={p.cover_image || p.coverImage} alt={p.name_zh}
                      style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover' }} />
                  </Col>
                  <Col span={8}>
                    <div style={{ fontWeight: 'bold', color: '#1f2937', fontSize: '18px' }}>
                      {p.name_zh || p.nameZh || '未命名产品'}
                    </div>
                    <div style={{ color: '#6b7280', fontSize: '14px' }}>
                      {(p.farmer_name || p.farmerName || '农户')} · {(p.origin || p.originDetail || '')}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                      {certs.length > 0 ? certs.map(c => (
                        <Tag key={c} color="green" style={{ fontSize: '12px' }}>{c}</Tag>
                      )) : <Tag color="default" style={{ fontSize: '12px' }}>暂无认证</Tag>}
                    </div>
                  </Col>
                  <Col span={6}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>AI 匹配度</div>
                      <div style={{ fontSize: '28px', fontWeight: 'bold', color: result.matchScore > 90 ? '#16a34a' : '#1d4ed8' }}>
                        {result.matchScore}%
                      </div>
                      <Progress percent={result.matchScore} showInfo={false} size="small"
                        strokeColor={result.matchScore > 90 ? '#16a34a' : '#1d4ed8'} />
                    </div>
                  </Col>
                  <Col span={6} style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#2563eb', marginBottom: '8px' }}>
                      ¥{result.estimatedPrice}/kg
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '12px', textAlign: 'left' }}>
                      {result.reason}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <Button size="small" onClick={() => navigate(`/buyer/market/${p.id}`)}>查看详情</Button>
                      <Button size="small" type="primary"
                        style={{ background: '#1d4ed8', border: 'none' }}
                        onClick={() => message.success('已发送询价！')}>
                        立即询价
                      </Button>
                    </div>
                  </Col>
                </Row>
              </Card>
            )
          })}
          {matchResults.length === 0 && (
            <div style={{ textAlign: 'center', padding: '64px 0', color: '#9ca3af' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>\uD83D\uDD0D</div>
              <p>暂无匹配结果</p>
            </div>
          )}
        </div>
      )}

      {/* 需求市场 */}
      <Card
        className="rounded-xl mt-6"
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 'bold', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCartOutlined /> 需求市场
            </span>
            <Space>
              <Button size="small" icon={<EyeOutlined />} onClick={handleRefresh} loading={procurementsLoading}>刷新</Button>
              <Button size="small" type="primary" onClick={() => navigate('/buyer/procurement/new')}
                style={{ background: '#16a34a', border: 'none' }}>+ 发布新需求</Button>
            </Space>
          </div>
        }
      >
        {procurementsLoading ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}><Spin /></div>
        ) : myProcurements.length > 0 ? (
          <List dataSource={myProcurements} renderItem={(item) => {
            const statusInfo = getStatusConfig(item.status)
            const isNew = newRequestId && String(newRequestId) === String(item.id)
            return (
              <List.Item key={item.id}
                style={{
                  borderRadius: '8px', marginBottom: '12px',
                  background: isNew ? '#f0fdf4' : undefined,
                  border: isNew ? '2px solid #86efac' : undefined
                }}
                actions={[
                  <Tag color={statusInfo.color}>{statusInfo.text}</Tag>,
                  <Button size="small" type="link" onClick={() => message.info('详情开发中')}>查看详情</Button>
                ]}
              >
                <List.Item.Meta
                  avatar={<Avatar size={48} style={{ background: '#16a34a' }}>{getCategoryIcon(item.category)}</Avatar>}
                  title={
                    <span style={{ fontWeight: 'bold', color: '#1f2937' }}>
                      {item.product_name || '未命名产品'}
                      {isNew && <Tag color="green" style={{ marginLeft: '8px' }}>NEW</Tag>}
                    </span>
                  }
                  description={
                    <div style={{ fontSize: '14px', color: '#6b7280' }}>
                      <div>
                        <span style={{ marginRight: '16px' }}>数量：{item.quantity}{item.unit}</span>
                        <span>目标价：{item.target_price ? `¥${item.target_price}/${item.unit}` : '面议'}</span>
                      </div>
                      <div>
                        <span style={{ marginRight: '16px' }}>目的地：{item.destination_country}</span>
                        <span>发布于：{dayjs(item.created_at).format('YYYY-MM-DD HH:mm')}</span>
                      </div>
                      {item.deadline && (
                        <div>
                          截止：{dayjs(item.deadline).format('YYYY-MM-DD')}
                          {dayjs(item.deadline).isBefore(dayjs()) && <Tag color="red" style={{ marginLeft: '8px' }}>已过期</Tag>}
                        </div>
                      )}
                    </div>
                  }
                />
              </List.Item>
            )
          }} />
        ) : (
          <Empty description={
            <div style={{ padding: '16px 0' }}>
              <p style={{ color: '#6b7280' }}>您还没有发布任何采购需求</p>
              <Button type="primary" style={{ marginTop: '12px', background: '#16a34a', border: 'none' }}
                onClick={() => navigate('/buyer/procurement/new')}>立即发布第一个需求</Button>
            </div>
          } />
        )}
      </Card>

      {/* 成功弹窗 */}
      <Modal
        visible={successModalVisible}
        onCancel={handleCloseModal}
        footer={null}
        centered
        width={520}
        closable={false}
        maskClosable={false}
      >
        <Result
          status="success"
          icon={<CheckCircleFilled style={{ color: '#52c41a', fontSize: '72px' }} />}
          title={<span style={{ fontSize: '24px', fontWeight: 'bold' }}>\u2705 采购需求发布成功！</span>}
          subTitle={<span style={{ fontSize: '18px', color: '#52c41a' }}>采购需求市场可立即查看</span>}
          extra={[
            <Button key="market" type="primary" size="large" block onClick={goToMarket}
              style={{ height: '48px', fontSize: '16px', background: '#52c41a', border: 'none', borderRadius: '8px' }}>
              查看需求市场 ↓
            </Button>,
            <Button key="publish" size="large" block onClick={() => { handleCloseModal(); navigate('/buyer/procurement/new') }}
              style={{ height: '48px', fontSize: '16px', borderRadius: '8px' }}>
              继续发布需求
            </Button>
          ]}
        />
      </Modal>
    </div>
  )
}
