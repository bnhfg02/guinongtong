/**
 * useLanguageStore - 多语言状态管理
 * 支持中文/英文/越南语/泰语切换，持久化到 localStorage
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import i18n from '@/i18n'

/** 支持的语言列表 */
const SUPPORTED_LANGUAGES = [
  {
    code: 'zh',
    name: '中文',
    nativeName: '中文',
    flag: '🇨🇳',
    dir: 'ltr',
    locale: 'zh-CN',
    dateFormat: 'YYYY年MM月DD日',
    currencySymbol: '¥',
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    dir: 'ltr',
    locale: 'en-US',
    dateFormat: 'MM/DD/YYYY',
    currencySymbol: '$',
  },
  {
    code: 'vi',
    name: 'Tiếng Việt',
    nativeName: 'Tiếng Việt',
    flag: '🇻🇳',
    dir: 'ltr',
    locale: 'vi-VN',
    dateFormat: 'DD/MM/YYYY',
    currencySymbol: '₫',
  },
  {
    code: 'th',
    name: 'ภาษาไทย',
    nativeName: 'ภาษาไทย',
    flag: '🇹🇭',
    dir: 'ltr',
    locale: 'th-TH',
    dateFormat: 'DD/MM/YYYY',
    currencySymbol: '฿',
  },
]

const useLanguageStore = create(
  persist(
    (set, get) => ({
      // ── 状态 ────────────────────────────────────────────────
      /** 当前语言代码：'zh' | 'en' | 'vi' | 'th' */
      language: 'zh',

      /** 所有支持的语言列表（用于语言选择器渲染） */
      languages: SUPPORTED_LANGUAGES,

      // ── Actions ─────────────────────────────────────────────
      /**
       * 切换语言
       * @param {'zh' | 'en' | 'vi' | 'th'} lang - 目标语言代码
       */
      setLanguage: (lang) => {
        const supported = SUPPORTED_LANGUAGES.find((l) => l.code === lang)
        if (!supported) {
          console.warn(`[useLanguageStore] 不支持的语言代码: ${lang}`)
          return
        }

        set({ language: lang })

        // 同步更新 i18next 语言
        i18n.changeLanguage(lang)

        // 同步更新 HTML lang 属性（SEO + 无障碍）
        if (typeof document !== 'undefined') {
          document.documentElement.lang = supported.locale
          document.documentElement.dir = supported.dir
        }
      },

      // ── 计算属性 / Helpers ───────────────────────────────────
      /**
       * 获取当前语言的完整配置对象
       * @returns {object}
       */
      get currentLanguageConfig() {
        const lang = get()?.language
        return SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0]
      },

      /**
       * 从多语言字段对象中取出当前语言的值
       * 例：getLocalized({ nameZh: '沃柑', nameEn: 'Mandarin', nameVi: '...' }, 'name')
       * @param {object} obj - 包含多语言字段的对象
       * @param {string} fieldPrefix - 字段名前缀，如 'name' / 'desc'
       * @param {string} [fallback] - 回退语言（默认 'zh'）
       * @returns {string}
       */
      getLocalized: (obj, fieldPrefix, fallback = 'zh') => {
        if (!obj) return ''
        const lang = get()?.language
        const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)

        const key = `${fieldPrefix}${capitalize(lang)}`
        const fallbackKey = `${fieldPrefix}${capitalize(fallback)}`

        return obj[key] || obj[fallbackKey] || obj[fieldPrefix] || ''
      },

      /**
       * 根据当前语言获取 greeting 问候语
       * @returns {string}
       */
      get greeting() {
        const greetings = {
          zh: '您好',
          en: 'Hello',
          vi: 'Xin chào',
          th: 'สวัสดี',
        }
        return greetings[get()?.language] || '您好'
      },

      /**
       * 判断当前是否为某语言
       * @param {string} lang
       * @returns {boolean}
       */
      isLanguage: (lang) => get()?.language === lang,
    }),
    {
      name: 'guinongtong-language',
      partialize: (state) => ({
        language: state.language,
      }),
    }
  )
)

export default useLanguageStore
