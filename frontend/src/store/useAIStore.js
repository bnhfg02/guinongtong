/**
 * useAIStore - AI 对话状态管理
 * 管理 AI 助手的开关状态、消息列表、流式输出等
 */

import { create } from 'zustand'

/** 生成唯一会话ID */
function generateSessionId() {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

/** 生成消息ID */
function generateMsgId() {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

const useAIStore = create((set, get) => ({
  // ── UI 状态 ──────────────────────────────────────────────────
  /** AI 助手面板是否打开 */
  isOpen: false,
  /** 是否最小化（收起到角落） */
  isMinimized: false,
  /** 面板尺寸：'normal' | 'large' | 'fullscreen' */
  panelSize: 'normal',

  // ── 消息状态 ─────────────────────────────────────────────────
  /**
   * 消息列表
   * 每条消息结构：
   * {
   *   id: string,
   *   role: 'user' | 'assistant' | 'system',
   *   content: string,
   *   streaming: boolean,    // 是否正在流式输出
   *   error: string | null,  // 错误信息
   *   timestamp: Date,
   *   context?: object,      // 附加上下文（如当前页面、产品ID等）
   * }
   */
  messages: [],

  /** 是否正在流式生成中 */
  isStreaming: false,

  /** 当前会话ID */
  sessionId: generateSessionId(),

  /** 快捷问题（首次打开时展示） */
  quickQuestions: [
    '如何申请出口越南的植物检疫证书？',
    '沃柑出口东南亚需要哪些认证？',
    '帮我分析当前沃柑市场行情',
    '越南买家一般用什么付款方式？',
    '如何生成ASEAN原产地证(Form E)？',
  ],

  // ── UI Actions ───────────────────────────────────────────────
  /** 切换 AI 面板开关 */
  toggleOpen: () =>
    set((state) => ({
      isOpen: !state.isOpen,
      isMinimized: false,
    })),

  /**
   * 设置 AI 面板开关
   * @param {boolean} open
   */
  setOpen: (open) =>
    set({
      isOpen: open,
      isMinimized: false,
    }),

  /** 切换最小化状态 */
  toggleMinimize: () =>
    set((state) => ({
      isMinimized: !state.isMinimized,
    })),

  /**
   * 设置面板尺寸
   * @param {'normal' | 'large' | 'fullscreen'} size
   */
  setPanelSize: (size) => set({ panelSize: size }),

  // ── 消息 Actions ─────────────────────────────────────────────
  /**
   * 添加一条消息
   * @param {object} msg - 消息对象（可不含 id/timestamp）
   * @returns {string} 新消息的 id
   */
  addMessage: (msg) => {
    const id = msg.id || generateMsgId()
    set((state) => ({
      messages: [
        ...state.messages,
        {
          id,
          role: 'user',
          content: '',
          streaming: false,
          error: null,
          timestamp: new Date(),
          ...msg,
          id,
        },
      ],
    }))
    return id
  },

  /**
   * 更新指定消息的内容（用于流式输出追加）
   * @param {string} id - 消息 id
   * @param {string} content - 新内容（覆盖）
   * @param {object} [extra] - 其他要更新的字段，如 { streaming: false }
   */
  updateMessage: (id, content, extra = {}) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, content, ...extra } : m
      ),
    })),

  /**
   * 追加内容到指定消息（流式输出专用）
   * @param {string} id - 消息 id
   * @param {string} delta - 要追加的文本片段
   */
  appendMessageDelta: (id, delta) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, content: m.content + delta } : m
      ),
    })),

  /**
   * 标记消息出错
   * @param {string} id - 消息 id
   * @param {string} error - 错误信息
   */
  setMessageError: (id, error) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, streaming: false, error } : m
      ),
    })),

  /** 清空所有消息 */
  clearMessages: () => set({ messages: [] }),

  /**
   * 删除单条消息
   * @param {string} id
   */
  removeMessage: (id) =>
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== id),
    })),

  // ── 流式状态 ────────────────────────────────────────────────
  /**
   * 设置流式输出状态
   * @param {boolean} streaming
   */
  setStreaming: (streaming) => set({ isStreaming: streaming }),

  // ── 会话管理 ─────────────────────────────────────────────────
  /** 开始新会话（清空消息 + 生成新 sessionId） */
  newSession: () =>
    set({
      messages: [],
      sessionId: generateSessionId(),
      isStreaming: false,
    }),

  // ── 发送消息（集成流程）──────────────────────────────────────
  /**
   * 发送用户消息并创建 AI 回复占位（供外部调用 SSE/API 时更新）
   * @param {string} content - 用户输入内容
   * @param {object} [context] - 附加上下文（当前产品、页面等）
   * @returns {{ userMsgId: string, aiMsgId: string }} 消息 ID 对
   */
  sendUserMessage: (content, context = {}) => {
    const userMsgId = generateMsgId()
    const aiMsgId = generateMsgId()

    set((state) => ({
      isStreaming: true,
      messages: [
        ...state.messages,
        {
          id: userMsgId,
          role: 'user',
          content,
          streaming: false,
          error: null,
          timestamp: new Date(),
          context,
        },
        {
          id: aiMsgId,
          role: 'assistant',
          content: '',
          streaming: true,
          error: null,
          timestamp: new Date(),
        },
      ],
    }))

    return { userMsgId, aiMsgId }
  },
}))

export default useAIStore
