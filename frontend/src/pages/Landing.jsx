import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'
import AIFloatWindow from '@/components/ai/AIFloatWindow'
import { useTranslation } from 'react-i18next'

// 语言切换组件
function LanguageSwitcher() {
  const { language, setLanguage, languages } = useLanguageStore()
  return (
    <div className="flex gap-2">
      {languages.map(lang => (
        <button
          key={lang.code}
          onClick={() => setLanguage(lang.code)}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
            language === lang.code
              ? 'bg-white text-green-800 shadow'
              : 'bg-white/20 text-white hover:bg-white/30'
          }`}
        >
          {lang.flag} {lang.nativeName}
        </button>
      ))}
    </div>
  )
}

// 数字滚动动画
function CountUp({ end, suffix = '', duration = 2000 }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    let start = 0
    const increment = end / (duration / 16)
    const timer = setInterval(() => {
      start += increment
      if (start >= end) { setCount(end); clearInterval(timer) }
      else setCount(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [end, duration])
  return <span>{count.toLocaleString()}{suffix}</span>
}

export default function Landing() {
  const navigate = useNavigate()
  const { setDemoUser } = useAuthStore()
  const { t } = useTranslation()

  const handleEnter = async (role) => {
    const targetPath = role === 'farmer' ? '/farmer' : role === 'admin' ? '/admin' : '/buyer'
    const { isLoggedIn } = useAuthStore.getState()

    if (isLoggedIn && useAuthStore.getState().user?.role === role) {
      navigate(targetPath)
      return
    }

    try {
      await setDemoUser(role)
    } catch {
      navigate('/login')
      return
    }
    navigate(targetPath, { replace: true })
  }

  const stats = [
    { label: t('stats.farmers'), value: 3248, suffix: t('stats.unit'), icon: '👨‍🌾' },
    { label: t('stats.buyers'), value: 892, suffix: t('stats.unit'), icon: '🤝' },
    { label: t('stats.transaction'), value: 4850, suffix: t('stats.unit_wan'), icon: '💰' },
    { label: t('stats.countries'), value: 8, suffix: t('stats.unit_ge'), icon: '🌏' },
  ]

  return (
    <div className="min-h-screen relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #052e16 0%, #166534 40%, #15803d 70%, #052e16 100%)' }}>

      {/* 背景装饰圆 */}
      <div className="absolute top-[-100px] right-[-100px] w-[400px] h-[400px] rounded-full opacity-10"
        style={{ background: 'radial-gradient(circle, #bbf7d0, transparent)' }} />
      <div className="absolute bottom-[-50px] left-[-50px] w-[300px] h-[300px] rounded-full opacity-10"
        style={{ background: 'radial-gradient(circle, #fde68a, transparent)' }} />

      {/* 顶部导航 */}
      <div className="relative z-10 flex justify-between items-center px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
            style={{ background: 'linear-gradient(135deg, #f97316, #22c55e)' }}>
            🍊
          </div>
          <div>
          <h1 className="text-white font-bold text-xl leading-tight">{t('app.name')}</h1>
          <p className="text-green-300 text-xs">{t('app.slogan')}</p>
        </div>
        </div>
        <LanguageSwitcher />
      </div>

      {/* 主标题 */}
      <div className="relative z-10 text-center py-8">
        <h2 className="text-white text-4xl font-bold mb-3">
          {t('landing.title')} 🌾
        </h2>
        <p className="text-green-200 text-lg">
          {t('landing.description')}
        </p>
      </div>

      {/* 三大入口卡片 */}
      <div className="relative z-10 flex justify-center gap-6 px-8 py-4 flex-wrap">
        {/* 农民入口 */}
        <div
          onClick={() => handleEnter('farmer')}
          className="cursor-pointer group bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-8 w-72 hover:bg-white/20 hover:scale-105 transition-all duration-300 hover:shadow-2xl"
        >
          <div className="text-6xl mb-4 group-hover:animate-bounce">🌾</div>
          <h3 className="text-white text-2xl font-bold mb-2">{t('landing.farmer.title')}</h3>
          <p className="text-green-200 text-sm mb-6">{t('landing.farmer.description')}</p>
          <div className="flex flex-col gap-2 text-xs text-green-300 mb-6">
            <span>✅ {t('landing.farmer.feature1')}</span>
            <span>✅ {t('landing.farmer.feature2')}</span>
            <span>✅ {t('landing.farmer.feature3')}</span>
          </div>
          <div className="w-full py-3 rounded-xl font-bold text-center text-white"
            style={{ background: 'linear-gradient(135deg, #16a34a, #22c55e)' }}>
            {t('landing.farmer.button')} →
          </div>
        </div>

        {/* 采购商入口 */}
        <div
          onClick={() => handleEnter('buyer')}
          className="cursor-pointer group bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-8 w-72 hover:bg-white/20 hover:scale-105 transition-all duration-300 hover:shadow-2xl"
        >
          <div className="text-6xl mb-4 group-hover:animate-bounce">🛒</div>
          <h3 className="text-white text-2xl font-bold mb-2">{t('landing.buyer.title')}</h3>
          <p className="text-green-200 text-sm mb-6">{t('landing.buyer.description')}</p>
          <div className="flex flex-col gap-2 text-xs text-green-300 mb-6">
            <span>✅ {t('landing.buyer.feature1')}</span>
            <span>✅ {t('landing.buyer.feature2')}</span>
            <span>✅ {t('landing.buyer.feature3')}</span>
          </div>
          <div className="w-full py-3 rounded-xl font-bold text-center text-white"
            style={{ background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' }}>
            {t('landing.buyer.button')} →
          </div>
        </div>

        {/* 管理员入口（弱化） */}
        <div
          onClick={() => handleEnter('admin')}
          className="cursor-pointer group bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8 w-72 hover:bg-white/10 hover:scale-102 transition-all duration-300"
        >
          <div className="text-6xl mb-4 opacity-60">⚙️</div>
          <h3 className="text-white/70 text-2xl font-bold mb-2">{t('landing.admin.title')}</h3>
          <p className="text-green-200/50 text-sm mb-6">{t('landing.admin.description')}</p>
          <div className="flex flex-col gap-2 text-xs text-green-300/50 mb-6">
            <span>· {t('landing.admin.feature1')}</span>
            <span>· {t('landing.admin.feature2')}</span>
            <span>· {t('landing.admin.feature3')}</span>
          </div>
          <div className="w-full py-3 rounded-xl font-bold text-center text-white/60 border border-white/20">
            {t('landing.admin.button')} →
          </div>
        </div>
      </div>

      {/* 底部数据展示 */}
      <div className="relative z-10 mt-8 mx-8 mb-6">
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-8 py-6">
          <div className="grid grid-cols-4 gap-6 text-center">
            {stats.map((stat, i) => (
              <div key={i}>
                <div className="text-3xl mb-1">{stat.icon}</div>
                <div className="text-white text-2xl font-bold">
                  <CountUp end={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-green-300 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 底部口岸标识 */}
      <div className="relative z-10 text-center pb-6">
        <p className="text-green-400/60 text-xs">
          🏛️ {t('landing.footer')}
        </p>
      </div>

      {/* AI 悬浮窗（全局可访问） */}
      <AIFloatWindow />
    </div>
  )
}
