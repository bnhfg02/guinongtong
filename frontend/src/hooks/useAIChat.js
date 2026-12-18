import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import useAIStore from '@/store/useAIStore'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'

export function useAIChat() {
  const { messages, addMessage, setStreaming, sessionId } = useAIStore()
  const { updateMessage } = useAIStore()
  const { user } = useAuthStore()
  const { language } = useLanguageStore()
  const location = useLocation()

  const sendMessage = useCallback(async (userInput) => {
    if (!userInput?.trim()) return

    const store = useAIStore.getState()

    // 1. 添加用户消息
    store.addMessage({ role: 'user', content: userInput })

    // 2. 添加 AI 占位消息（流式填充）
    const aiMsgId = 'ai-' + Date.now()
    store.addMessage({ role: 'assistant', content: '', streaming: true, id: aiMsgId })
    store.setStreaming(true)

    try {
      const currentMessages = useAIStore.getState().messages
      // 只取最近10条有效对话历史（排除空的AI占位）
      const recentMessages = currentMessages
        .filter(m => m.content && (m.role === 'user' || (m.role === 'assistant' && !m.streaming)))
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }))

      // 确保最后一条是当前用户输入
      if (!recentMessages.find(m => m.content === userInput && m.role === 'user')) {
        recentMessages.push({ role: 'user', content: userInput })
      }

      const response = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(useAuthStore.getState().token
            ? { Authorization: `Bearer ${useAuthStore.getState().token}` }
            : {}),
        },
        body: JSON.stringify({
          messages: recentMessages,
          language,
          userRole: user?.role || 'visitor',
          pageContext: location.pathname,
          sessionId,
        }),
      })

      if (!response.ok) throw new Error('AI 服务暂时不可用')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()
          if (raw === '[DONE]') {
            // 流式结束，关闭 streaming 状态
            useAIStore.getState().updateMessage(aiMsgId, accumulated, { streaming: false })
            break
          }
          try {
            const data = JSON.parse(raw)
            if (data.error) {
              useAIStore.getState().setMessageError(aiMsgId, data.error)
              break
            }
            // 后端发送的字段是 content（豆包 SSE 格式）
            if (data.content) {
              accumulated += data.content
              useAIStore.getState().updateMessage(aiMsgId, accumulated, { streaming: true })
            }
          } catch {
            // 忽略非 JSON 行
          }
        }
      }

      // 确保最终状态关闭
      if (accumulated) {
        useAIStore.getState().updateMessage(aiMsgId, accumulated, { streaming: false })
      }

    } catch (err) {
      console.warn('[AI] 后端不可用，使用 Mock 回复:', err.message)
      const mockReply = '【离线示例 · 非模型回复】' + getMockReply(userInput, user?.role, language)
      useAIStore.getState().updateMessage(aiMsgId, mockReply, { streaming: false })
    } finally {
      useAIStore.getState().setStreaming(false)
    }
  }, [language, user, location, sessionId])

  return { sendMessage }
}

// ── Mock 回复（后端不可用时的备用）────────────────────────────────
function getMockReply(input, role, lang) {
  const lower = input.toLowerCase()

  if (lower.includes('沃柑') && (lower.includes('价格') || lower.includes('多少钱'))) {
    return `根据最新市场数据，广西沃柑当前行情 📊：

🍊 **特级沃柑**（≥130g）：¥8.5-9.5/kg
🍊 **一级沃柑**（100-130g）：¥6.5-8.0/kg
🍊 **二级沃柑**（80-100g）：¥4.0-6.0/kg

📈 越南市场需求旺盛，建议现在正是出口好时机！最近越南进口量同比增长 32%。

*数据来源：广西农产品交易中心，仅供参考*`
  }

  if (lower.includes('沃柑') || lower.includes('卖')) {
    return `好的！我来帮您上架沃柑 🍊

**3步极简上架流程：**
1. 点击左侧「我的农产品」→「发布新产品」
2. 选择品类「沃柑」→ 选择等级（特级/一级/二级）
3. 填写库存重量和底价 → 提交

系统会**自动生成**中/英/越/泰四语言商品详情，无需您写任何文字！

📌 建议：特级沃柑当前市场价 8.5-9.5元/kg，您可将底价设在 7.5元/kg 以上。

需要我帮您现在开始上架吗？`
  }

  if (lower.includes('认证') || lower.includes('绿色') || lower.includes('有机')) {
    return `申请绿色食品认证需要以下材料 📋：

**必备材料：**
1. 营业执照或农民合作社登记证
2. 土地承包合同（或流转合同）
3. 农产品质量安全检测报告（近3个月内）
4. 生产管理记录本
5. 申请表格（在中国绿色食品发展中心官网下载）

⏱️ **审核周期**：3-6个月
💰 **费用**：约2,000-5,000元（各省略有不同）
🎁 **好消息**：广西农业厅有专项补贴，可报销70%费用！

建议先联系当地农业局，他们有专人指导申请流程。`
  }

  if (lower.includes('物流') || lower.includes('运输') || lower.includes('发货')) {
    return `广西到东盟主要物流路线 🚛：

**🏆 首选：陆运（凭祥友谊关）**
• 南宁→友谊关→河内：约 **24小时**
• 运费：约 450元/吨
• 适合：沃柑、芒果等鲜果（时效性强）

**🚢 次选：海运（防城港）**
• 防城港→廉查邦港（泰国）：约 **5天**
• 运费：约 280元/吨（更便宜）
• 适合：六堡茶、八角等耐储品

**💡 平台推荐**：鲜果建议走凭祥陆运+冷链，虽然贵但损耗低。

需要我帮您查询具体报价吗？`
  }

  if (lower.includes('关税') || lower.includes('清关') || lower.includes('报关')) {
    return `中国→东盟农产品关税政策（CAFTA框架）🌏：

**越南** 🇻🇳
• 沃柑/芒果等鲜果：**0关税**
• 干果/加工品：0-5%
• 八角：0%

**泰国** 🇹🇭
• 鲜果：0-3%
• 香料：0%

**马来西亚** 🇲🇾
• 大部分农产品：**0关税**
• 需申请 FORM E 原产地证书

📋 **必备单据**：
- 出口报关单
- 植物检疫证书（Phytosanitary Certificate）
- FORM E 原产地证书（凭各地商务局申请）
- 装箱单和发票

平台可以帮您一键生成必要单据，有需要吗？`
  }

  if (lower.includes('补贴') || lower.includes('政策')) {
    return `广西助农补贴政策汇总 💰：

**1. 跨境电商补贴**
• 首次跨境出口：补贴500-2000元
• 申请：各地商务局（线上申请）

**2. 农产品质量认证补贴**
• 绿色食品认证：补贴70%费用（最高3500元）
• 有机认证：补贴50%（最高5000元）

**3. 冷链物流补贴**
• 购置冷链设备：补贴15-30%
• 使用冷链运输出口：每吨补贴50-80元

**4. 合作社专项扶持**
• 成立专业合作社可获10-50万元启动资金

📞 咨询电话：广西农业厅 0771-2185XXX

您目前符合哪些条件？我帮您梳理申请路径！`
  }

  return `您好！我是**桂柑柑** 🍊，您的跨境助农小助手！

我可以帮您：
• 🌾 **农民**：上架商品、查询行情、申请认证、了解补贴
• 🛒 **采购商**：寻找供应商、计算关税、安排物流
• 🌏 **两端**：实时翻译、合同审核、市场分析

请直接告诉我您需要什么帮助？例如：
→「我要卖沃柑，怎么上架？」
→「越南进口沃柑需要什么手续？」
→「帮我算一下从南宁到胡志明市的运费」`
}
