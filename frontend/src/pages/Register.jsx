import React, { useState } from 'react'
import { Form, Input, Button, message, Select, Steps } from 'antd'
import {
  UserOutlined, LockOutlined, PhoneOutlined,
  MailOutlined, ShopOutlined, TeamOutlined,
} from '@ant-design/icons'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'

const ROLE_REDIRECT = { farmer: '/farmer', buyer: '/buyer' }

const COUNTRIES = [
  { value: 'VN', label: '🇻🇳 越南' },
  { value: 'TH', label: '🇹🇭 泰国' },
  { value: 'MY', label: '🇲🇾 马来西亚' },
  { value: 'ID', label: '🇮🇩 印度尼西亚' },
  { value: 'SG', label: '🇸🇬 新加坡' },
  { value: 'PH', label: '🇵🇭 菲律宾' },
  { value: 'MM', label: '🇲🇲 缅甸' },
  { value: 'CN', label: '🇨🇳 中国' },
]

export default function Register() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const { t } = useTranslation()
  const { language, setLanguage, languages } = useLanguageStore()
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [role, setRole] = useState(null) // 'farmer' | 'buyer' | null
  const [step, setStep] = useState(0)    // 0=选角色, 1=填信息

  const handleRegister = async (values) => {
    setSubmitting(true)
    try {
      const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:3001'
      const body = {
        username: values.username,
        password: values.password,
        nickname: values.nickname,
        role,
        phone: values.phone || '',
        email: values.email || '',
        country: values.country || (role === 'farmer' ? 'CN' : values.country),
      }
      const resp = await fetch(`${apiBase}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await resp.json()
      if ((json.code === 200 || json.code === 201) && json.data?.token) {
        const { token, user } = json.data
        login(user, token)
        message.success('注册成功，欢迎加入桂农智联！')
        navigate(ROLE_REDIRECT[user.role] || '/', { replace: true })
      } else {
        message.error(json.message || '注册失败，请稍后重试')
      }
    } catch {
      message.error('网络连接失败，请检查后端服务是否启动')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ background: 'linear-gradient(135deg, #052e16 0%, #14532d 50%, #1e3a5f 100%)' }}
    >
      {/* ── 左侧品牌区 ── */}
      <div className="hidden lg:flex flex-col justify-between w-[440px] px-12 py-10 relative overflow-hidden flex-shrink-0">
        <div className="absolute top-[-100px] left-[-100px] w-80 h-80 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #bbf7d0, transparent)' }} />
        <div className="absolute bottom-[-80px] right-[-60px] w-64 h-64 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #bfdbfe, transparent)' }} />

        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-lg"
              style={{ background: 'linear-gradient(135deg, #f97316, #22c55e)' }}>🍊</div>
            <div>
              <div className="text-white text-xl font-bold leading-tight">{t('login.title')}</div>
              <div className="text-green-300 text-xs">{t('login.subtitle')}</div>
            </div>
          </div>

          <h1 className="text-white text-3xl font-bold leading-tight mb-4">
            {t('register.joinPlatform')}<br />
            <span className="text-green-300">{t('register.startCrossBorderTrade')}</span>{t('register.journey')}
          </h1>
          <p className="text-green-200/70 text-sm leading-relaxed mb-8">
            {t('register.description')}
          </p>

          <div className="space-y-3">
            {[
              { icon: '🌾', title: t('register.farmerTitle'), desc: t('register.farmerDesc') },
              { icon: '🛒', title: t('register.buyerTitle'), desc: t('register.buyerDesc') },
            ].map(item => (
              <div key={item.title} className="flex items-start gap-3 bg-white/10 rounded-xl p-3">
                <div className="text-2xl mt-0.5">{item.icon}</div>
                <div>
                  <div className="text-white font-semibold text-sm">{item.title}</div>
                  <div className="text-green-200/60 text-xs mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-green-300/40 text-xs">{t('login.ports')}</p>
      </div>

      {/* ── 右侧注册区 ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        {/* 语言切换 */}
        <div className="absolute top-5 right-6 flex gap-1.5 z-20">
          {languages.map(lang => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                language === lang.code
                  ? 'bg-white text-green-800 shadow'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {lang.flag}
            </button>
          ))}
        </div>
        <div className="w-full max-w-[420px]">
          <div className="mb-6">
            <h2 className="text-white text-2xl font-bold mb-1">{t('register.createAccount')}</h2>
            <p className="text-green-200/60 text-sm">
              {t('register.haveAccount')}
              <Link to="/login" className="text-green-300 hover:text-white ml-1 font-medium underline">
                {t('register.loginNow')}
              </Link>
            </p>
          </div>

          {/* 步骤指示器 */}
          <div className="mb-6">
            <Steps
              current={step}
              size="small"
              items={[
                { title: <span className="text-white/80 text-xs">{t('register.selectRole')}</span> },
                { title: <span className="text-white/80 text-xs">{t('register.fillInfo')}</span> },
              ]}
              style={{ '--ant-color-primary': '#22c55e' }}
            />
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-7 border border-white/20">
            {step === 0 ? (
              /* Step 0 — 选择角色 */
              <div className="space-y-4">
                <p className="text-green-200/80 text-sm text-center mb-5">{t('register.yourIdentity')}</p>
                {[
                  {
                    val: 'farmer', icon: '🌾', title: t('register.farmerFullTitle'),
                    desc: t('register.farmerFullDesc'),
                    color: '#16a34a', bg: 'rgba(22,163,74,0.15)', border: 'rgba(34,197,94,0.4)',
                  },
                  {
                    val: 'buyer', icon: '🛒', title: t('register.buyerFullTitle'),
                    desc: t('register.buyerFullDesc'),
                    color: '#3b82f6', bg: 'rgba(59,130,246,0.15)', border: 'rgba(96,165,250,0.4)',
                  },
                ].map(opt => (
                  <div
                    key={opt.val}
                    onClick={() => { setRole(opt.val); setStep(1) }}
                    className="cursor-pointer rounded-xl p-4 flex items-start gap-4 transition-all hover:scale-[1.02] active:scale-95"
                    style={{ background: opt.bg, border: `2px solid ${opt.border}` }}
                  >
                    <div className="text-3xl mt-0.5">{opt.icon}</div>
                    <div>
                      <div className="font-bold text-base" style={{ color: opt.color }}>{opt.title}</div>
                      <div className="text-white/60 text-sm mt-0.5">{opt.desc}</div>
                    </div>
                    <div className="ml-auto text-white/40 text-lg mt-1">›</div>
                  </div>
                ))}
              </div>
            ) : (
              /* Step 1 — 填写信息 */
              <Form form={form} layout="vertical" onFinish={handleRegister} size="large" className="dark-input dark-select">
                <div className="flex items-center gap-2 mb-5 pb-3 border-b border-white/15">
                  <div className="text-2xl">{role === 'farmer' ? '🌾' : '🛒'}</div>
                  <div>
                    <div className="text-white font-semibold text-sm">
                      {role === 'farmer' ? t('register.farmerRole') : t('register.buyerRole')}
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="text-xs text-green-300/70 hover:text-green-200 underline"
                    >
                      {t('register.reselect')}
                    </button>
                  </div>
                </div>

                <Form.Item name="username" rules={[
                  { required: true, message: t('register.requiredUsername') },
                  { min: 4, message: t('register.usernameMin') },
                  { pattern: /^[a-zA-Z0-9_]+$/, message: t('register.usernamePattern') },
                ]} className="mb-3">
                  <Input
                    prefix={<UserOutlined className="text-white/40" />}
                    placeholder={t('register.usernamePlaceholder')}
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                <Form.Item name="nickname" rules={[{ required: true, message: t('register.requiredNickname') }]} className="mb-3">
                  <Input
                    prefix={role === 'farmer' ? <TeamOutlined className="text-white/40" /> : <ShopOutlined className="text-white/40" />}
                    placeholder={role === 'farmer' ? t('register.farmerNamePlaceholder') : t('register.buyerNamePlaceholder')}
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                {role === 'buyer' && (
                  <Form.Item name="country" rules={[{ required: true, message: t('register.requiredCountry') }]} className="mb-3">
                    <Select
                      placeholder={t('register.countryPlaceholder')}
                      options={COUNTRIES}
                      style={{ height: 44, borderRadius: 10 }}
                    />
                  </Form.Item>
                )}

                <Form.Item name="phone" className="mb-3">
                  <Input
                    prefix={<PhoneOutlined className="text-white/40" />}
                    placeholder={t('register.phonePlaceholder')}
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                <Form.Item name="password" rules={[
                  { required: true, message: t('register.requiredPassword') },
                  { min: 6, message: t('register.passwordMin') },
                ]} className="mb-3">
                  <Input.Password
                    prefix={<LockOutlined className="text-white/40" />}
                    placeholder={t('register.passwordPlaceholder')}
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                <Form.Item name="confirm" dependencies={['password']} rules={[
                  { required: true, message: t('register.requiredConfirm') },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) return Promise.resolve()
                      return Promise.reject(new Error(t('register.passwordMismatch')))
                    },
                  }),
                ]} className="mb-5">
                  <Input.Password
                    prefix={<LockOutlined className="text-white/40" />}
                    placeholder={t('register.confirmPlaceholder')}
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submitting}
                  block
                  style={{
                    height: 50, borderRadius: 12, fontSize: 16, fontWeight: 600,
                    background: role === 'farmer'
                      ? 'linear-gradient(135deg, #15803d, #22c55e)'
                      : 'linear-gradient(135deg, #1e40af, #3b82f6)',
                    border: 'none',
                  }}
                >
                  {t('register.registerButton')}
                </Button>
              </Form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
