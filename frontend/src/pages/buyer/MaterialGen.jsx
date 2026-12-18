import { useState, useEffect } from 'react'
import { Card, Select, Button, Tabs, Divider, Tag, Spin, Row, Col, message } from 'antd'
import { RobotOutlined, DownloadOutlined, CopyOutlined } from '@ant-design/icons'
import { getProducts } from '@/api/products'

const MOCK_MATERIALS = {
  zh: (p) => `🍊【${p.name_zh}】广西特供

精品${p.name_zh}，产自广西——东盟跨境贸易首选

✅ ${Array.isArray(p.certifications) ? p.certifications.join(' · ') : '品质保证'} 认证
✅ ${p.grade || '优质'}，自然成熟，口感绝佳
✅ 产地直发，新鲜直达，跳过中间商

📦 起订量：${(p.min_order_qty || p.minOrderQty || 100)?.toLocaleString()}kg
💰 优惠价：¥${p.price || p.priceUnit}/kg，欢迎询价
📞 桂农通平台一键下单，全链路溯源保障
🌐 覆盖越南、泰国、马来西亚、印尼等东盟国家
#广西好物 #桂农通 #优质农产品 #跨境贸易`,

  en: (p) => `🍊【${p.name_en}】Premium Guangxi Origin

${p.name_en} - Direct from Guangxi, China
Top-quality agricultural product for ASEAN trade!

✅ Certified: ${Array.isArray(p.certifications) ? p.certifications.join(' · ') : 'Quality Assured'}
✅ Grade: ${p.grade || 'Premium'} | Naturally ripened
✅ Farm-to-door freshness, skip the middleman

📦 Min. Order: ${(p.min_order_qty || p.minOrderQty || 100)?.toLocaleString()}kg
💰 Wholesale: ¥${p.price || p.priceUnit}/kg | Inquiry welcome
🌏 GuiNongTong Platform - Verified supplier, full-chain traceability

#GuangxiProduce #FreshFruits #ASEANTrade #DirectFarm`,

  vi: (p) => `🍊【${p.name_vi}】Đặc Sản Quảng Tây

${p.name_vi} - Trực tiếp từ Quảng Tây, Trung Quốc
Sản phẩm nông nghiệp cao cấp cho thương mại ASEAN!

✅ Chứng nhận: ${Array.isArray(p.certifications) ? p.certifications.join(' · ') : 'Đảm bảo chất lượng'}
✅ Hạng: ${p.grade || 'Cao cấp'} | Chín tự nhiên
✅ Tươi ngon từ nông trại, không qua trung gian

📦 Đặt hàng tối thiểu: ${(p.min_order_qty || p.minOrderQty || 100)?.toLocaleString()}kg
💰 Giá bán buôn: ¥${p.price || p.priceUnit}/kg
🌏 Nền tảng GuiNongTong - Truy xuất toàn chuỗi

#QuảngTây #NôngSảnTươi #ThươngMạiASEAN`,

  th: (p) => `🍊【${p.name_th}】ผลิตภัณฑ์พรีเมี่ยมจากกวางสี

${p.name_th} - โดยตรงจากกวางสี ประเทศจีน
สินค้าเกษตรคุณภาพสูงสำหรับการค้าอาเซียน!

✅ ได้รับการรับรอง: ${Array.isArray(p.certifications) ? p.certifications.join(' · ') : 'รับประกันคุณภาพ'}
✅ เกรด: ${p.grade || 'พรีเมี่ยม'} | สุกตามธรรมชาติ
✅ ความสดใหม่จากฟาร์มถึงมือ ไม่ผ่านคนกลาง

📦 สั่งขั้นต่ำ: ${(p.min_order_qty || p.minOrderQty || 100)?.toLocaleString()}kg
💰 ราคาขายส่ง: ¥${p.price || p.priceUnit}/kg
🌏 แพลตฟอร์ม GuiNongTong - ตรวจสอบย้อนกลับได้ทั้งห่วงโซ่

#กวางสี #ผลไม้สด #การค้าอาเซียน`,
}

const POSTER_STYLES = [
  { id: 'wechat', name: 'WeChat / 微信', size: '1080×1080', emoji: '💬' },
  { id: 'facebook', name: 'Facebook', size: '1200×630', emoji: '📘' },
  { id: 'tiktok', name: 'TikTok', size: '1080×1920', emoji: '🎵' },
  { id: 'banner', name: 'Banner / 横幅', size: '728×90', emoji: '📢' },
]

export default function MaterialGen() {
  const [products, setProducts] = useState([])
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [materials, setMaterials] = useState(null)
  const [activeTab, setActiveTab] = useState('zh')
  const [loadingProducts, setLoadingProducts] = useState(true)

  useEffect(() => {
    const fetchProducts = async () => {
      setLoadingProducts(true)
      try {
        const res = await getProducts({ pageSize: 50, status: 'active' })
        const list = res?.data?.list || res?.list || []
        setProducts(list)
        if (list.length > 0) setSelectedProductId(list[0].id)
      } catch (err) {
        console.warn('[MaterialGen] API error:', err)
      } finally {
        setLoadingProducts(false)
      }
    }
    fetchProducts()
  }, [])

  const product = products.find(p => p.id === selectedProductId)

  const handleGenerate = async () => {
    if (!product) return
    setGenerating(true)
    try {
      // Try AI generation via backend, fall back to template
      const resp = await fetch('/api/ai/material-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, targetLang: activeTab }),
      })
      if (resp.ok) {
        const json = await resp.json()
        if (json.data?.description) {
          const text = [json.data.slogan, json.data.description, json.data.keywords?.join?.(' · ')].filter(Boolean).join('\n')
          setMaterials(previous => ({ _type: 'api', data: { ...previous?.data, [activeTab]: text } }))
          setGenerating(false)
          message.success('AI宣传物料生成成功！')
          return
        }
      }
    } catch (err) {
      // Fallback to template
    }
    setMaterials({ _type: 'template' })
    setGenerating(false)
    message.info('模型结果不可用，已切换到本地模板')
  }

  const getMaterialText = (lang) => {
    if (!product) return ''
    if (materials?._type === 'api' && materials.data?.[lang]) {
      return materials.data[lang]
    }
    return MOCK_MATERIALS[lang]?.(product) || ''
  }

  const handleCopy = async (lang) => {
    const text = getMaterialText(lang)
    try {await navigator.clipboard.writeText(text)} catch {message.error('复制失败，请手动选择文案');return}
    message.success('已复制到剪贴板！')
  }

  const certs = Array.isArray(product?.certifications) ? product.certifications : []

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h2 className="text-2xl font-bold text-gray-700 m-0">🎨 AI 宣传物料生成</h2>
        <Select value={activeTab} disabled={generating} onChange={setActiveTab} options={['zh','en','vi','th'].map((value,i)=>({value,label:['中文','English','Tiếng Việt','ไทย'][i]}))}/>
      </div>

      <Row gutter={16}>
        {/* 左侧：选择产品 */}
        <Col span={8}>
          <Card title="选择产品" className="rounded-xl mb-4" style={{ borderColor: '#dbeafe' }}>
            <Select
              disabled={generating}
              value={selectedProductId}
              onChange={val => { setSelectedProductId(val); setMaterials(null) }}
              style={{ width: '100%', marginBottom: 16 }}
              loading={loadingProducts}
              options={products.map(p => ({
                value: p.id,
                label: `${p.name_zh} (${p.grade || '标准'})`
              }))}
              placeholder="选择产品..."
            />
            {product && (
              <div>
                <img
                  src={product.cover_image || product.coverImage}
                  className="w-full rounded-xl mb-3 object-cover"
                  style={{ height: 160 }}
                  alt={product.name_zh}
                />
                <div className="font-bold text-gray-700 mb-1">{product.name_zh}</div>
                <div className="text-sm text-gray-500 mb-2">{product.origin}</div>
                <div className="flex gap-1 flex-wrap">
                  {certs.map(c => <Tag key={c} color="green" className="text-xs">{c}</Tag>)}
                  {certs.length === 0 && <Tag color="default" className="text-xs">暂无认证</Tag>}
                </div>
              </div>
            )}
          </Card>

          <Card title="适配平台" className="rounded-xl" style={{ borderColor: '#dbeafe' }}>
            <div className="grid grid-cols-2 gap-2">
              {POSTER_STYLES.map(style => (
                <div key={style.id}
                  className="border rounded-lg p-2 text-center text-xs cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                  <div className="text-2xl mb-1">{style.emoji}</div>
                  <div className="font-medium">{style.name}</div>
                  <div className="text-gray-400">{style.size}</div>
                </div>
              ))}
            </div>
          </Card>
        </Col>

        {/* 右侧：生成结果 */}
        <Col span={16}>
          <Card className="rounded-xl" style={{ borderColor: '#dbeafe', minHeight: 400 }}>
            {!materials && !generating && (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div className="text-6xl">🤖</div>
                <div className="text-xl font-bold text-gray-700">AI 宣传文案生成器</div>
                <p className="text-gray-400 text-center text-sm max-w-xs">
                  选择产品后，AI 将自动生成中/英/越/泰四语言宣传文案，适配各大社交平台
                </p>
                <Button
                  type="primary"
                  size="large"
                  icon={<RobotOutlined />}
                  onClick={handleGenerate}
                  disabled={!product}
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', border: 'none', borderRadius: 12, height: 48, paddingLeft: 32, paddingRight: 32 }}
                >
                  🪄 生成当前语言文案
                </Button>
              </div>
            )}

            {generating && (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <Spin size="large" />
                <p className="text-purple-600 font-bold">AI 正在生成专业营销文案...</p>
                <p className="text-gray-400 text-sm">正在创作中/英/越/泰四语言版本</p>
              </div>
            )}

            {materials && !generating && product && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-green-500 font-bold">✅ 生成成功！</span>
                    <Tag color="purple">4种语言</Tag>
                  </div>
                  <Button size="small" onClick={handleGenerate} icon={<RobotOutlined />}>
                    重新生成
                  </Button>
                </div>

                <Tabs
                  activeKey={activeTab}
                  onChange={setActiveTab}
                  items={[
                    { key: 'zh', label: '🇨🇳 中文' },
                    { key: 'en', label: '🇺🇸 English' },
                    { key: 'vi', label: '🇻🇳 Tiếng Việt' },
                    { key: 'th', label: '🇹🇭 ภาษาไทย' },
                  ]}
                />

                <div className="relative bg-gray-50 rounded-xl p-4 mt-2">
                  <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans leading-relaxed">
                    {materials.data?.[activeTab] ? '【模型生成】' : '【本地模板】'}{'\n'}{getMaterialText(activeTab)}
                  </pre>
                  <div className="flex gap-2 mt-3">
                    <Button
                      icon={<CopyOutlined />}
                      onClick={() => handleCopy(activeTab)}
                      style={{ borderRadius: 8 }}
                    >
                      复制文案
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      style={{ borderRadius: 8 }}
                      onClick={() => {
                        const url=URL.createObjectURL(new Blob([getMaterialText(activeTab)],{type:'text/plain;charset=utf-8'}))
                        const link=document.createElement('a')
                        link.href=url
                        link.download=product.name_zh+'-'+activeTab+'.txt'
                        link.click()
                        setTimeout(()=>URL.revokeObjectURL(url),1000)
                      }}
                    >
                      下载文案
                    </Button>
                  </div>
                </div>

                {/* 简单预览卡片 */}
                <Divider>📱 海报预览</Divider>
                <div className="rounded-xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #166534, #22c55e)', padding: 20 }}>
                  <div className="flex items-center gap-3 mb-3">
                    <img
                      src={product.cover_image || product.coverImage}
                      className="w-16 h-16 rounded-xl object-cover border-2 border-white/30"
                      alt={product.name_zh}
                    />
                    <div>
                      <div className="text-white font-bold text-lg">{product.name_zh}</div>
                      <div className="text-green-200 text-sm">{product.origin}</div>
                      <div className="flex gap-1 mt-1">
                        {certs.slice(0, 2).map(c => (
                          <span key={c} className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">{c}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="text-white/90 text-sm leading-relaxed">
                    {product.description_zh || product.descZh || '广西优质农产品，产地直发，全链路溯源。'}
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/20">
                    <span className="text-white font-bold text-xl">¥{product.price || product.priceUnit}/kg</span>
                    <span className="text-green-200 text-sm">桂农通 · 直采优选</span>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}
