import { http, HttpResponse, delay } from 'msw'

// 模拟用户数据库
const mockUsers = [
  {
    id: 1,
    nickname: '李明辉',
    realName: '李明辉',
    role: 'farmer',
    phone: '13978112345',
    email: 'limh@hzwogan.com',
    language: 'zh',
    farmName: '横州沃柑合作社',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
    idVerified: true,
    status: 'active',
  },
  {
    id: 6,
    nickname: 'Nguyen Van An',
    realName: 'Nguyen Van An',
    role: 'buyer',
    phone: '+84-28-38123456',
    email: 'nguyenvan.an@saigonfresh.vn',
    language: 'vi',
    country: '越南',
    companyName: 'Saigon Fresh Import Co., Ltd.',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
    idVerified: true,
    status: 'active',
  },
  {
    id: 99,
    nickname: '系统管理员',
    realName: 'Admin',
    role: 'admin',
    phone: '13800000000',
    email: 'admin@guinongtong.com',
    language: 'zh',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100',
    idVerified: true,
    status: 'active',
  },
]

// 凭证映射（手机号/邮箱 → 密码）
const credentials = {
  '13978112345': '123456',
  'limh@hzwogan.com': '123456',
  '+84-28-38123456': '123456',
  'nguyenvan.an@saigonfresh.vn': '123456',
  '13800000000': 'admin888',
  'admin@guinongtong.com': 'admin888',
  // 演示用通用密码
  'demo': 'demo123',
}

/**
 * 生成模拟 JWT Token
 */
function generateToken(userId) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({
    sub: userId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  }))
  const signature = btoa(`mock_sig_${userId}_${Date.now()}`)
  return `${header}.${payload}.${signature}`
}

export const authHandlers = [
  // POST /api/auth/login - 登录
  http.post('/api/auth/login', async ({ request }) => {
    await delay(600)

    const { account, password, role } = await request.json()

    // 演示快速登录（account = 'demo_farmer' | 'demo_buyer'）
    if (account === 'demo_farmer') {
      const user = mockUsers.find(u => u.id === 1)
      return HttpResponse.json({
        code: 200,
        message: '登录成功',
        data: {
          user,
          token: generateToken(user.id),
          refreshToken: `refresh_${user.id}_${Date.now()}`,
          expiresIn: 604800,
        },
      })
    }

    if (account === 'demo_buyer') {
      const user = mockUsers.find(u => u.id === 6)
      return HttpResponse.json({
        code: 200,
        message: 'Đăng nhập thành công',
        data: {
          user,
          token: generateToken(user.id),
          refreshToken: `refresh_${user.id}_${Date.now()}`,
          expiresIn: 604800,
        },
      })
    }

    // 正常登录验证
    const user = mockUsers.find(u => u.phone === account || u.email === account)

    if (!user) {
      return HttpResponse.json(
        { code: 401, message: '账号不存在，请检查手机号或邮箱' },
        { status: 401 }
      )
    }

    const expectedPassword = credentials[account]
    if (!expectedPassword || password !== expectedPassword) {
      return HttpResponse.json(
        { code: 401, message: '密码错误，请重试' },
        { status: 401 }
      )
    }

    // 角色验证（如果前端传了 role）
    if (role && user.role !== role && user.role !== 'admin') {
      return HttpResponse.json(
        { code: 403, message: `该账号角色为 ${user.role}，无法以 ${role} 身份登录` },
        { status: 403 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: '登录成功',
      data: {
        user,
        token: generateToken(user.id),
        refreshToken: `refresh_${user.id}_${Date.now()}`,
        expiresIn: 604800,
      },
    })
  }),

  // POST /api/auth/register - 注册（延迟1秒模拟处理）
  http.post('/api/auth/register', async ({ request }) => {
    await delay(1000)

    const body = await request.json()
    const { phone, email, password, role, nickname } = body

    // 检查手机号是否已注册
    const existing = mockUsers.find(u => u.phone === phone || u.email === email)
    if (existing) {
      return HttpResponse.json(
        { code: 400, message: '该手机号或邮箱已注册，请直接登录' },
        { status: 400 }
      )
    }

    const newUser = {
      id: mockUsers.length + 100,
      nickname: nickname || phone,
      realName: '',
      role: role || 'farmer',
      phone,
      email: email || '',
      language: 'zh',
      avatar: '',
      idVerified: false,
      status: 'active',
    }

    mockUsers.push(newUser)
    credentials[phone] = password

    return HttpResponse.json({
      code: 200,
      message: '注册成功，欢迎加入桂农智联！',
      data: {
        user: newUser,
        token: generateToken(newUser.id),
        refreshToken: `refresh_${newUser.id}_${Date.now()}`,
        expiresIn: 604800,
      },
    })
  }),

  // POST /api/auth/logout - 退出登录
  http.post('/api/auth/logout', async () => {
    await delay(300)
    return HttpResponse.json({
      code: 200,
      message: '已安全退出',
    })
  }),

  // GET /api/auth/me - 获取当前用户信息
  http.get('/api/auth/me', ({ request }) => {
    const authHeader = request.headers.get('Authorization')

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { code: 401, message: '未登录或 Token 已过期' },
        { status: 401 }
      )
    }

    const token = authHeader.slice(7)

    // 从 token 中解析 userId（mock 处理：从 token payload 中取 sub）
    try {
      const parts = token.split('.')
      const payload = JSON.parse(atob(parts[1]))
      const user = mockUsers.find(u => u.id === payload.sub)

      if (!user) {
        return HttpResponse.json(
          { code: 401, message: 'Token 无效' },
          { status: 401 }
        )
      }

      return HttpResponse.json({
        code: 200,
        message: 'success',
        data: user,
      })
    } catch {
      return HttpResponse.json(
        { code: 401, message: 'Token 解析失败' },
        { status: 401 }
      )
    }
  }),

  // POST /api/auth/refresh - 刷新 Token
  http.post('/api/auth/refresh', async ({ request }) => {
    await delay(300)

    const { refreshToken } = await request.json()
    if (!refreshToken || !refreshToken.startsWith('refresh_')) {
      return HttpResponse.json(
        { code: 401, message: 'refreshToken 无效' },
        { status: 401 }
      )
    }

    const userId = parseInt(refreshToken.split('_')[1])
    const user = mockUsers.find(u => u.id === userId)

    if (!user) {
      return HttpResponse.json(
        { code: 401, message: 'refreshToken 已失效，请重新登录' },
        { status: 401 }
      )
    }

    return HttpResponse.json({
      code: 200,
      message: 'Token 已刷新',
      data: {
        token: generateToken(userId),
        refreshToken: `refresh_${userId}_${Date.now()}`,
        expiresIn: 604800,
      },
    })
  }),

  // POST /api/auth/send-code - 发送验证码（演示，直接成功）
  http.post('/api/auth/send-code', async ({ request }) => {
    await delay(500)
    const { phone } = await request.json()
    return HttpResponse.json({
      code: 200,
      message: `验证码已发送至 ${phone}（演示模式：验证码为 888888）`,
      data: { expires: 300 },
    })
  }),
]
