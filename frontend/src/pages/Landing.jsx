import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightOutlined, GlobalOutlined, ShopOutlined, ShoppingOutlined } from '@ant-design/icons'
import { Select, message } from 'antd'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import AIFloatWindow from '@/components/ai/AIFloatWindow'

const copy = {
  zh: [
    '广西好物，',
    '从产地到东盟。',
    '农户发布货源，采购商按品类和价格找货。选中一批沃柑，还能查看从种植到发运的记录。',
    '账号登录',
    '农户演示',
    '采购商演示',
    '发布商品，管理订单',
    '挑选货源，查看溯源',
    '管理端演示',
    '校园演示项目',
  ],
  en: [
    'From Guangxi',
    'to ASEAN',
    'List a harvest, compare prices and explore the journey of a batch of citrus from orchard to shipment.',
    'Sign in',
    'Farmer demo',
    'Buyer demo',
    'List produce and manage orders',
    'Browse produce and trace its origin',
    'Admin demo',
    'Student project',
  ],
  vi: [
    'Từ Quảng Tây',
    'đến ASEAN',
    'Đăng nông sản, so sánh giá và theo dõi hành trình của cam từ vườn đến khi giao hàng.',
    'Đăng nhập',
    'Nhà vườn',
    'Người mua',
    'Đăng sản phẩm, quản lý đơn',
    'Tìm hàng và truy xuất nguồn gốc',
    'Quản trị',
    'Dự án sinh viên',
  ],
  th: [
    'จากกว่างซี',
    'สู่อาเซียน',
    'ลงขายสินค้า เปรียบเทียบราคา และติดตามส้มจากสวนถึงการจัดส่ง',
    'เข้าสู่ระบบ',
    'เกษตรกร',
    'ผู้ซื้อ',
    'ลงสินค้าและจัดการคำสั่งซื้อ',
    'ค้นหาสินค้าและดูที่มา',
    'ผู้ดูแลระบบ',
    'โครงการนักศึกษา',
  ],
}

export default function Landing() {
  const { language, languages, setLanguage } = useLanguageStore()
  const { t } = useTranslation()
  const c = copy[language] || copy.zh
  const navigate = useNavigate()
  const [busy, setBusy] = useState('')
  async function enter(role) {
    setBusy(role)
    try {
      const state = useAuthStore.getState()
      if (!state.isLoggedIn || state.user?.role !== role) await state.setDemoUser(role)
      navigate('/' + role)
    } catch {
      message.error('演示账号暂不可用，请检查服务或登录')
      navigate('/login')
    } finally {
      setBusy('')
    }
  }
  return (
    <main className="grove">
      <header>
        <strong>
          <i />
          桂农通
        </strong>
        <Select
          aria-label="Language"
          variant="borderless"
          prefix={<GlobalOutlined />}
          value={language}
          onChange={setLanguage}
          options={languages.map((l) => ({ value: l.code, label: l.nativeName }))}
        />
        <Link to="/login">{c[3]}</Link>
      </header>
      <section className="grove-scene">
        <div className="grove-intro">
          <p className="grove-region">{t('app.slogan')}</p>
          <h1>
            {c[0]}
            <br />
            {c[1]}
          </h1>
          <p>{c[2]}</p>
        </div>
        <img src="/orchard.svg" alt="" />
      </section>
      <nav>
        {['farmer', 'buyer'].map((r, i) => (
          <button key={r} disabled={!!busy} onClick={() => enter(r)}>
            {i ? <ShoppingOutlined /> : <ShopOutlined />}
            <span>
              <b>{c[i + 4]}</b>
              <small>{c[i + 6]}</small>
            </span>
            <ArrowRightOutlined rotate={busy === r ? 90 : 0} />
          </button>
        ))}
      </nav>
      <footer>
        <span>{c[9]} · GuiNongTong</span>
        <button disabled={!!busy} onClick={() => enter('admin')}>
          {c[8]}
        </button>
      </footer>
      <AIFloatWindow />
    </main>
  )
}
