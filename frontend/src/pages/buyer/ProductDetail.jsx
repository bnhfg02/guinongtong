import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Row, Col, Button, Tag, Tabs, Image, Modal, InputNumber, Input, message, Spin, Divider } from 'antd'
import { ArrowLeftOutlined, SafetyCertificateOutlined, QrcodeOutlined, ShoppingCartOutlined, MessageOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import { useParams, useNavigate } from 'react-router-dom'
import { getProduct } from '@/api/products'
import { createOrder } from '@/api/orders'
import { createInquiry } from '@/api/inquiry'
import useLanguageStore from '@/store/useLanguageStore'
import useAuthStore from '@/store/useAuthStore'

// ✅ 智能处理图片 URL：自动补全后端基础路径（与农户端保持一致）
const resolveImageUrl = (src) => {
  if (!src || typeof src !== 'string') return ''
  
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('blob:')) {
    return src
  }
  
  if (src.startsWith('/')) {
    const baseUrl = import.meta.env?.VITE_API_BASE || 'http://localhost:3001'
    const cleanBaseUrl = baseUrl.replace(/\/+$/, '')
    return `${cleanBaseUrl}${src}`
  }
  
  return src
}

export default function BuyerProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { language } = useLanguageStore()
  const { user } = useAuthStore()
  const [orderModal, setOrderModal] = useState(false)
  const [inquiryModal, setInquiryModal] = useState(false)
  const [quantity, setQuantity] = useState(500)
  const [inquiryQty, setInquiryQty] = useState(null)
  const [inquiryPrice, setInquiryPrice] = useState(null)
  const [inquiryMsg, setInquiryMsg] = useState('')
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [placing, setPlacing] = useState(false)
  const [sendingInquiry, setSendingInquiry] = useState(false)
  const imageContainerRef = useRef(null)

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      try {
        const res = await getProduct(id)
        const data = res?.data || res
        setProduct(data)
        setQuantity(data?.min_order_qty || data?.minOrderQty || 500)
      } catch (err) {
        console.warn('[BuyerProductDetail] API error:', err)
        // 预览模式下静默处理
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [id, language])

  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const goToNextImage = useCallback(() => {
    if (!product) return
    const rawImages = Array.isArray(product.images)
      ? product.images.map(img => resolveImageUrl(img.url || img.thumbUrl || img || ''))
      : []
    const allImages = [
      resolveImageUrl(product.cover_image || product.coverImage),
      ...rawImages
    ].filter(Boolean).filter((url, index, arr) => arr.indexOf(url) === index)
    if (allImages.length <= 1 || isTransitioning) return
    setIsTransitioning(true)
    setCurrentImageIndex(prev => (prev + 1) % allImages.length)
    setTimeout(() => setIsTransitioning(false), 300)
  }, [product, isTransitioning])

  const goToPrevImage = useCallback(() => {
    if (!product) return
    const rawImages = Array.isArray(product.images)
      ? product.images.map(img => resolveImageUrl(img.url || img.thumbUrl || img || ''))
      : []
    const allImages = [
      resolveImageUrl(product.cover_image || product.coverImage),
      ...rawImages
    ].filter(Boolean).filter((url, index, arr) => arr.indexOf(url) === index)
    if (allImages.length <= 1 || isTransitioning) return
    setIsTransitioning(true)
    setCurrentImageIndex(prev => (prev - 1 + allImages.length) % allImages.length)
    setTimeout(() => setIsTransitioning(false), 300)
  }, [product, isTransitioning])

  const goToImage = useCallback((index) => {
    if (index === currentImageIndex || isTransitioning || !product) return
    setIsTransitioning(true)
    setCurrentImageIndex(index)
    setTimeout(() => setIsTransitioning(false), 300)
  }, [currentImageIndex, isTransitioning, product])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goToNextImage()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goToPrevImage()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goToNextImage, goToPrevImage])

  if (loading) {
    return <div className="text-center py-20"><Spin size="large" /></div>
  }

  if (!product) {
    return (
      <div className="text-center py-20 text-gray-400">
        <div className="text-4xl mb-3">📭</div>
        <p>产品不存在或已下架</p>
        <Button className="mt-4" onClick={() => navigate(-1)}>← 返回</Button>
      </div>
    )
  }

  const getName = () => {
    const map = {
      zh: product.name_zh || product.nameZh,
      en: product.name_en || product.nameEn,
      vi: product.name_vi || product.nameVi,
      th: product.name_th || product.nameTh,
    }
    return map[language] || product.name_zh || product.nameZh
  }

  const getDesc = () => {
    const map = {
      zh: product.description_zh || product.descZh,
      en: product.description_en || product.descEn,
      vi: product.description_vi || product.descVi,
      th: product.description_th || product.descTh,
    }
    return map[language] || product.description_zh || product.descZh
  }

  const price = product.price || product.priceUnit || 0
  const stock = product.stock || product.stockQty || 0
  const minOrder = product.min_order_qty || product.minOrderQty || 100
  const certifications = Array.isArray(product.certifications) ? product.certifications : []
  const rawImages = Array.isArray(product.images)
    ? product.images.map(img => resolveImageUrl(img.url || img.thumbUrl || img || ''))
    : []

  const allImages = [
    resolveImageUrl(product.cover_image || product.coverImage),
    ...rawImages
  ].filter(Boolean).filter((url, index, arr) => arr.indexOf(url) === index)

  const handleInquiry = async () => {
    if (!inquiryMsg.trim() && !inquiryPrice) {
      message.warning('请填写询价内容或目标价格')
      return
    }
    setSendingInquiry(true)
    try {
      await createInquiry({
        product_id: product.id,
        quantity: inquiryQty || undefined,
        unit: product.unit || 'kg',
        target_price: inquiryPrice || undefined,
        message: inquiryMsg || undefined,
      })
      message.success('询价已发送！请等待农户回复')
      setInquiryModal(false)
      setInquiryMsg('')
      setInquiryQty(null)
      setInquiryPrice(null)
      // 通知农民端有新询价
      window.dispatchEvent(new Event('farmer-new-inquiry'))
    } catch (err) {
      message.error(err?.response?.data?.message || '发送失败，请稍后重试')
    } finally {
      setSendingInquiry(false)
    }
  }

  const handleOrder = async () => {
    setPlacing(true)
    try {
      await createOrder({
        product_id: product.id,
        quantity,
        unit: product.unit || 'kg',
        destination_country: user?.country || 'VN',
        remark: '',
      })
      message.success('订单创建成功！请等待农户确认')
      setOrderModal(false)
      // 通知采购商端更新未读角标（供买家页面用）
      const cur = parseInt(sessionStorage.getItem('buyer_unread_orders') || '0')
      sessionStorage.setItem('buyer_unread_orders', String(cur + 1))
      // 向农民端发送新订单事件（同一浏览器实例内有效）
      window.dispatchEvent(new Event('farmer-new-order'))
      const farmerCur = parseInt(sessionStorage.getItem('farmer_unread_orders') || '0')
      sessionStorage.setItem('farmer_unread_orders', String(farmerCur + 1))
      // 跳转到订单列表
      setTimeout(() => navigate('/buyer/orders'), 1000)
    } catch (err) {
      const errMsg = err?.message || err?.data?.message || '下单失败，请稍后重试'
      message.error(errMsg)
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>返回</Button>
        <h2 className="text-xl font-bold text-gray-700 m-0">{product.name_zh || product.nameZh}</h2>
        <Tag color="green">{product.grade || '标准'}</Tag>
        <Tag color="blue">HS: {product.hs_code || product.hsCode || '—'}</Tag>
      </div>

      <Row gutter={24}>
        <Col span={10}>
          <div
            ref={imageContainerRef}
            className="wechat-image-viewer"
            style={{
              position: 'relative',
              width: '100%',
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: '#f5f5f5',
            }}
          >
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const x = e.clientX - rect.left
                if (x > rect.width / 2) {
                  goToNextImage()
                } else {
                  goToPrevImage()
                }
              }}
              style={{
                position: 'relative',
                width: '100%',
                paddingTop: '100%',
                cursor: allImages.length > 1 ? 'pointer' : 'default',
                overflow: 'hidden',
              }}
            >
              <img
                src={allImages[currentImageIndex] || '/placeholder.png'}
                alt={`${getName()} - 图片 ${currentImageIndex + 1}`}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  transition: isTransitioning ? 'opacity 0.3s ease-in-out, transform 0.3s ease-in-out' : 'none',
                  opacity: isTransitioning ? 0.7 : 1,
                  transform: isTransitioning ? 'scale(1.02)' : 'scale(1)',
                }}
                onError={(e) => {
                  e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"%3E%3Crect fill="%23f0f0f0" width="400" height="400"/%3E%3Ctext x="50%25" y="50%25" font-size="20" text-anchor="middle" dy=".3em" fill="%23999"%E6%97%A0%E5%9B%BE%E7%89%87%3C/text%3E%3C/svg%3E'
                }}
              />

              {allImages.length > 1 && (
                <>
                  <div
                    className="nav-arrow nav-arrow-left"
                    onClick={(e) => { e.stopPropagation(); goToPrevImage() }}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: '40%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      paddingLeft: 12,
                      opacity: 0,
                      transition: 'opacity 0.25s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.parentElement.querySelector('.arrow-icon-left').style.transform = 'translateX(0)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.opacity = '0'; e.currentTarget.parentElement.querySelector('.arrow-icon-left').style.transform = 'translateX(-10px)' }}
                  >
                    <div
                      className="arrow-icon-left"
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: 'rgba(0, 0, 0, 0.4)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: 18,
                        transform: 'translateX(-10px)',
                        transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        userSelect: 'none',
                      }}
                    >
                      <LeftOutlined />
                    </div>
                  </div>

                  <div
                    className="nav-arrow nav-arrow-right"
                    onClick={(e) => { e.stopPropagation(); goToNextImage() }}
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      bottom: 0,
                      width: '40%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      paddingRight: 12,
                      opacity: 0,
                      transition: 'opacity 0.25s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.parentElement.querySelector('.arrow-icon-right').style.transform = 'translateX(0)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.opacity = '0'; e.currentTarget.parentElement.querySelector('.arrow-icon-right').style.transform = 'translateX(10px)' }}
                  >
                    <div
                      className="arrow-icon-right"
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: 'rgba(0, 0, 0, 0.4)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: 18,
                        transform: 'translateX(10px)',
                        transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        userSelect: 'none',
                      }}
                    >
                      <RightOutlined />
                    </div>
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      bottom: 12,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      display: 'flex',
                      gap: 6,
                      padding: '6px 12px',
                      borderRadius: 12,
                      background: 'rgba(0, 0, 0, 0.35)',
                      backdropFilter: 'blur(8px)',
                    }}
                  >
                    {allImages.map((_, idx) => (
                      <div
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); goToImage(idx) }}
                        style={{
                          width: currentImageIndex === idx ? 20 : 8,
                          height: 8,
                          borderRadius: 4,
                          background: currentImageIndex === idx ? '#fff' : 'rgba(255,255,255,0.5)',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease',
                          boxShadow: currentImageIndex === idx ? '0 0 8px rgba(255,255,255,0.4)' : 'none',
                        }}
                      />
                    ))}
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      padding: '4px 10px',
                      borderRadius: 10,
                      background: 'rgba(0, 0, 0, 0.35)',
                      backdropFilter: 'blur(8px)',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 500,
                      userSelect: 'none',
                    }}
                  >
                    {currentImageIndex + 1} / {allImages.length}
                  </div>
                </>
              )}
            </div>
          </div>

          {allImages.length > 1 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              {allImages.slice(0, 5).map((img, idx) => (
                <div
                  key={idx}
                  onClick={() => goToImage(idx)}
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 10,
                    overflow: 'hidden',
                    border: currentImageIndex === idx ? '2px solid #1890ff' : '2px solid transparent',
                    opacity: currentImageIndex === idx ? 1 : 0.65,
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => { if (currentImageIndex !== idx) e.currentTarget.style.opacity = '1' }}
                  onMouseLeave={(e) => { if (currentImageIndex !== idx) e.currentTarget.style.opacity = '0.65' }}
                >
                  <img src={img} alt={`缩略图 ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          )}
        </Col>

        <Col span={14}>
          <Card className="rounded-xl mb-4" style={{ borderColor: '#dbeafe' }}>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">{getName()}</h3>
            <p className="text-gray-500 mb-4">{getDesc()}</p>

            <div className="flex items-center gap-2 mb-4">
              {certifications.map(c => (
                <Tag key={c} color="green" icon={<SafetyCertificateOutlined />}>{c}</Tag>
              ))}
              {certifications.length === 0 && <Tag color="default">暂无认证</Tag>}
            </div>

            <div className="bg-blue-50 rounded-xl p-4 mb-4">
              <div className="text-3xl font-bold text-blue-600 mb-1">¥{price}/{product.unit || 'kg'}</div>
              <div className="text-sm text-gray-500">
                起订量：{minOrder?.toLocaleString()} {product.unit || 'kg'} · 库存：{stock?.toLocaleString()} {product.unit || 'kg'}
              </div>
              <div className="text-sm text-gray-500 mt-1">
                产地：{product.origin || product.originDetail || '广西'}
              </div>
              <div className="text-sm text-gray-500">
                供应商：{product.farmer_name || product.farmerName || '广西农户'}
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                type="primary"
                size="large"
                icon={<ShoppingCartOutlined />}
                onClick={() => setOrderModal(true)}
                style={{ flex: 1, background: '#1d4ed8', border: 'none', borderRadius: 10, height: 48 }}
              >
                立即采购
              </Button>
              <Button
                size="large"
                icon={<MessageOutlined />}
                onClick={() => setInquiryModal(true)}
                style={{ borderRadius: 10, height: 48, borderColor: '#16a34a', color: '#16a34a' }}
              >
                询价
              </Button>
              <Button
                size="large"
                icon={<QrcodeOutlined />}
                onClick={() => navigate(`/buyer/trace/${product.id}`)}
                style={{ borderRadius: 10, height: 48 }}
              >
                查看溯源
              </Button>
            </div>
          </Card>

          {/* 多语言信息 */}
          <Card title="🌏 多语言产品信息" className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
            <Tabs items={[
              { key: 'zh', label: '🇨🇳 中文', children: <div>{product.description_zh || product.descZh}</div> },
              { key: 'en', label: '🇺🇸 EN', children: <div>{product.description_en || product.descEn}</div> },
              { key: 'vi', label: '🇻🇳 VI', children: <div>{product.description_vi || product.descVi}</div> },
              { key: 'th', label: '🇹🇭 TH', children: <div>{product.description_th || product.descTh}</div> },
            ]} />
          </Card>
        </Col>
      </Row>

      <Modal
        title="创建采购订单"
        open={orderModal}
        onCancel={() => setOrderModal(false)}
        onOk={handleOrder}
        confirmLoading={placing}
        okText="确认下单"
        okButtonProps={{ style: { background: '#1d4ed8', border: 'none' } }}
      >
        <div className="space-y-3 py-2">
          <div><strong>产品：</strong>{product.name_zh} ({product.grade || '标准'})</div>
          <div><strong>单价：</strong>¥{price}/{product.unit || 'kg'}</div>
          <div className="flex items-center gap-3">
            <strong>采购量：</strong>
            <InputNumber
              value={quantity} onChange={setQuantity}
              min={minOrder} step={100}
              suffix={product.unit || 'kg'} style={{ width: 150 }}
            />
          </div>
          <Divider />
          <div className="text-lg font-bold text-blue-600">
            预计总价：¥{(quantity * price).toLocaleString()}
          </div>
        </div>
      </Modal>

      {/* 询价弹窗 */}
      <Modal
        title="💬 发送询价"
        open={inquiryModal}
        onCancel={() => setInquiryModal(false)}
        onOk={handleInquiry}
        confirmLoading={sendingInquiry}
        okText="发送询价"
        okButtonProps={{ style: { background: '#16a34a', border: 'none' } }}
      >
        <div className="space-y-4 py-2">
          <div><strong>产品：</strong>{product.name_zh}（参考价：¥{price}/{product.unit || 'kg'}）</div>
          <div>
            <div className="text-sm text-gray-600 mb-1">期望采购量（可选）</div>
            <InputNumber
              value={inquiryQty}
              onChange={setInquiryQty}
              min={1} step={100} placeholder="输入数量"
              suffix={product.unit || 'kg'} style={{ width: '100%' }}
            />
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">目标价格（可选）</div>
            <InputNumber
              value={inquiryPrice}
              onChange={setInquiryPrice}
              min={0.01} step={0.1} placeholder="输入期望单价"
              prefix="¥" suffix={'/' + (product.unit || 'kg')} style={{ width: '100%' }}
            />
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">询价说明 *</div>
            <Input.TextArea
              value={inquiryMsg}
              onChange={e => setInquiryMsg(e.target.value)}
              rows={3}
              placeholder="请填写您的需求，如质量要求、包装规格、交货时间等..."
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
