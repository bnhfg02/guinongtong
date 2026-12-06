/**
 * useAuthStore - 用户认证状态管理
 * 使用 Zustand + persist 中间件，数据持久化到 localStorage
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useAuthStore = create(
  persist(
    (set, get) => ({
      // ── 状态 ────────────────────────────────────────────────
      /** 当前登录用户信息 */
      user: null,
      /**
       * JWT Token（Bearer）
       * 请求时携带：Authorization: Bearer <token>
       */
      token: null,
      /** Refresh Token */
      refreshToken: null,
      /** 是否已登录 */
      isLoggedIn: false,
      /** 登录加载状态 */
      isLoading: false,
      /** 登录错误信息 */
      loginError: null,

      // ── Actions ───────────────────────────────────────────────
      /**
       * 登录成功后设置用户状态
       * @param {object} user - 用户信息
       * @param {string} token - JWT token
       * @param {string} [refreshToken] - Refresh token
       */
      login: (user, token, refreshToken = null) =>
        set({
          user,
          token,
          refreshToken,
          isLoggedIn: true,
          loginError: null,
          isLoading: false,
        }),

      /** 退出登录，清空所有认证状态 */
      logout: () =>
        set({
          user: null,
          token: null,
          refreshToken: null,
          isLoggedIn: false,
          loginError: null,
        }),

      /**
       * 更新用户信息（部分更新）
       * @param {object} updates - 需要更新的字段
       */
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      /**
       * 更新 Token（Token 刷新后调用）
       * @param {string} token - 新 JWT token
       * @param {string} [refreshToken] - 新 refresh token
       */
      updateToken: (token, refreshToken) =>
        set((state) => ({
          token,
          refreshToken: refreshToken ?? state.refreshToken,
        })),

      /** 设置登录加载状态 */
      setLoading: (isLoading) => set({ isLoading }),

      /** 设置登录错误信息 */
      setLoginError: (error) => set({ loginError: error, isLoading: false }),

      // ── 演示模式：快速切换角色 ─────────────────────────────────
      /**
       * 演示用：快速切换角色登录
       * 数据库种子账号密码均为 password
       * @param {'farmer' | 'buyer' | 'admin'} role - 目标角色
       */
      setDemoUser: async (role) => {
        // 演示账号对应数据库种子用户
        const demoCredentials = {
          farmer: { username: 'farmer_wuming', password: 'password' },
          buyer:  { username: 'buyer_vietnam', password: 'password' },
          admin:  { username: 'admin',          password: 'password' },
          farmer2: { username: 'farmer_yulin',   password: 'password' },
          farmer3: { username: 'farmer_guilin',  password: 'password' },
          buyer2:  { username: 'buyer_thailand', password: 'password' },
          buyer3:  { username: 'buyer_malaysia', password: 'password' },
          buyer4:  { username: 'buyer_indonesia', password: 'password' },
          buyer5:  { username: 'buyer_singapore', password: 'password' },
        }

        const creds = demoCredentials[role] || demoCredentials.farmer
        set({ isLoading: true, loginError: null })

        // fallback 用户数据
        const fallbackUsers = {
          farmer:  { id: 'u-farmer-001', nickname: '武鸣沃柑农 李大勇', role: 'farmer', language: 'zh', farmName: '武鸣沃柑农场' },
          farmer2: { id: 'u-farmer-002', nickname: '玉林八角农 王金山', role: 'farmer', language: 'zh', farmName: '玉林八角农场' },
          farmer3: { id: 'u-farmer-003', nickname: '桂林罗汉果农 张小明', role: 'farmer', language: 'zh', farmName: '桂林罗汉果农场' },
          buyer:   { id: 'u-buyer-001',  nickname: 'Nguyễn Văn An', role: 'buyer',  language: 'vi', country: '越南', companyName: 'Saigon Fresh Import Co., Ltd.' },
          buyer2:  { id: 'u-buyer-002',  nickname: 'Somchai Thongsuk', role: 'buyer', language: 'th', country: '泰国', companyName: 'Bangkok Spice Trading Co.' },
          buyer3:  { id: 'u-buyer-003',  nickname: 'Ahmad bin Hassan', role: 'buyer', language: 'en', country: '马来西亚', companyName: 'KL Organic Foods Sdn Bhd' },
          buyer4:  { id: 'u-buyer-004',  nickname: '陈大明', role: 'buyer', language: 'zh', country: '印度尼西亚', companyName: 'Jakarta Fruit Import' },
          buyer5:  { id: 'u-buyer-005',  nickname: '林志伟', role: 'buyer', language: 'zh', country: '新加坡', companyName: 'Singapore Green Foods' },
          admin:   { id: 'u-admin-001',  nickname: '系统管理员',     role: 'admin',  language: 'zh' },
        }

        // ✅ 生成一个演示用的测试 JWT Token（用于兼容后端验证）
        const generateDemoToken = (userData) => {
          const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
          const payload = btoa(JSON.stringify({
            id: userData.id,
            username: userData.nickname,
            role: userData.role,
            language: userData.language,
            country: userData.country || 'CN',
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60
          }))
          const signature = 'demo_signature_not_for_production'
          return `${header}.${payload}.${signature}`
        }

        try {
          const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:3001'
          
          // 使用 AbortController 设置超时
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 3000)
          
          const resp = await fetch(`${apiBase}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(creds),
            signal: controller.signal,
          })
          clearTimeout(timeoutId)
          
          const json = await resp.json()

          if (json.code === 200 && json.data?.token) {
            const { token, user } = json.data
            // Attach farmName / companyName for UI display
            const extras = {
              farmer:  { farmName: '武鸣沃柑农场', idVerified: true },
              farmer2: { farmName: '玉林八角农场', idVerified: true },
              farmer3: { farmName: '桂林罗汉果农场', idVerified: true },
              buyer:   { country: '越南', companyName: 'Saigon Fresh Import Co., Ltd.', idVerified: true },
              buyer2:  { country: '泰国', companyName: 'Bangkok Spice Trading Co.', idVerified: true },
              buyer3:  { country: '马来西亚', companyName: 'KL Organic Foods Sdn Bhd', idVerified: true },
              buyer4:  { country: '印度尼西亚', companyName: 'Jakarta Fruit Import', idVerified: true },
              buyer5:  { country: '新加坡', companyName: 'Singapore Green Foods', idVerified: true },
              admin:   { idVerified: true },
            }[role] || {}

            set({
              user: { ...user, ...extras },
              token,
              refreshToken: null,
              isLoggedIn: true,
              isLoading: false,
              loginError: null,
            })
          } else {
            console.warn('[Auth] Login API returned error, using offline demo mode:', json.message)
            const fallbackUser = fallbackUsers[role] || fallbackUsers.farmer
            set({
              user: fallbackUser,
              token: generateDemoToken(fallbackUser),
              refreshToken: null,
              isLoggedIn: true,
              isLoading: false,
              loginError: null,
            })
          }
        } catch (err) {
          console.warn('[Auth] Network error during demo login, using offline mode:', err.message)
          const fallbackUser = fallbackUsers[role] || fallbackUsers.farmer
          set({
            user: fallbackUser,
            token: generateDemoToken(fallbackUser),
            refreshToken: null,
            isLoggedIn: true,
            isLoading: false,
            loginError: null,
          })
        }
      },

      // ── 计算属性（Getters）───────────────────────────────────────────────
      /** 是否是农民角色 */
      get isFarmer() {
        return get().user?.role === 'farmer'
      },

      /** 是否是采购商角色 */
      get isBuyer() {
        return get().user?.role === 'buyer'
      },

      /** 是否是管理员角色 */
      get isAdmin() {
        return get().user?.role === 'admin'
      },

      /** 获取 Authorization 请求头 */
      get authHeader() {
        const token = get().token
        return token ? { Authorization: `Bearer ${token}` } : {}
      },
    }),
    {
      name: 'guinongtong_auth',
      // 只持久化以下字段（敏感数据 token 仍保留，可按需排除）
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isLoggedIn: state.isLoggedIn,
      }),
    }
  )
)

export default useAuthStore
