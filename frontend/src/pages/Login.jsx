import React, { useState, useRef, useCallback } from 'react'
import { Form, Input, Button, message, Tabs } from 'antd'
import {
  UserOutlined, LockOutlined,
  MobileOutlined, SafetyCertificateOutlined,
  MailOutlined, SoundOutlined,
} from '@ant-design/icons'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import useAuthStore from '@/store/useAuthStore'
import useLanguageStore from '@/store/useLanguageStore'

const ROLE_REDIRECT = { farmer: '/farmer', buyer: '/buyer', admin: '/admin' }

const DEMO_ACCOUNTS = [
  { role: 'farmer', label: '🌾 武鸣沃柑农 李大勇', sublabel: 'farmer_wuming', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
  { role: 'farmer2', label: '🌿 玉林八角农 王金山', sublabel: 'farmer_yulin', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
  { role: 'buyer', label: '🛒 越南采购商 Nguyễn', sublabel: 'buyer_vietnam', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  { role: 'buyer2', label: '🛍️ 泰国采购商 Somchai', sublabel: 'buyer_thailand', color: '#1e40af', bg: '#eff6ff', border: '#bfdbfe' },
  { role: 'buyer3', label: '🏪 马来西亚 Ahmad', sublabel: 'buyer_malaysia', color: '#1e3a8a', bg: '#eff6ff', border: '#bfdbfe' },
  { role: 'admin', label: '⚙️ 系统管理员', sublabel: 'admin', color: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe' },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, setDemoUser } = useAuthStore()
  const { language, setLanguage, languages } = useLanguageStore()
  const { t } = useTranslation()
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [demoLoading, setDemoLoading] = useState(null)
  const [showDemo, setShowDemo] = useState(false)
  const [loginMethod, setLoginMethod] = useState('password')
  const [countdown, setCountdown] = useState(0)
  const [voiceListening, setVoiceListening] = useState(false)

  const recognitionRef = useRef(null)
  const retryCountRef = useRef(0)
  const timeoutTimerRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const animationFrameRef = useRef(null)
  const MAX_RETRIES = 2
  const TIMEOUT_MS = 10000
  const DEBUG_MODE = true  // 调试模式开关

  const from = new URLSearchParams(location.search).get('from') || location.state?.from?.pathname || null

  const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

  // ── 音频可视化初始化 ──
  const initAudioVisualization = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream
      
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)()
      analyserRef.current = audioContextRef.current.createAnalyser()
      analyserRef.current.fftSize = 256
      
      const source = audioContextRef.current.createMediaStreamSource(stream)
      source.connect(analyserRef.current)
      
      console.log('[VoiceInput] ✅ 音频可视化初始化成功')
      return true
    } catch (err) {
      console.error('[VoiceInput] ❌ 音频可视化初始化失败:', err)
      return false
    }
  }, [])

  // ── 停止音频可视化 ──
  const stopAudioVisualization = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop())
      mediaStreamRef.current = null
    }
    
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(e => console.warn('[VoiceInput] 关闭AudioContext失败:', e))
      audioContextRef.current = null
    }
    
    analyserRef.current = null
  }, [])

  // ── 系统诊断信息收集 ──
  const collectSystemDiagnostics = useCallback(() => {
    const diagnostics = {
      timestamp: new Date().toISOString(),
      browser: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        languages: navigator.languages,
        cookieEnabled: navigator.cookieEnabled,
        onLine: navigator.onLine,
      },
      webSpeechAPI: {
        supported: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
        hasWebkit: !!window.webkitSpeechRecognition,
        hasStandard: !!window.SpeechRecognition,
      },
      mediaDevices: {
        getUserMediaSupported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
        enumerateDevicesSupported: !!(navigator.mediaDevices && navigator.mediaDevices.enumerateDevices),
      },
      screen: {
        width: window.screen.width,
        height: window.screen.height,
        colorDepth: window.screen.colorDepth,
        pixelRatio: window.devicePixelRatio,
      },
      connection: navigator.connection ? {
        effectiveType: navigator.connection.effectiveType,
        downlink: navigator.connection.downlink,
        rtt: navigator.connection.rtt,
      } : null,
      currentLanguage: language,
      recognitionConfig: recognitionRef.current ? {
        lang: recognitionRef.current.lang,
        continuous: recognitionRef.current.continuous,
        interimResults: recognitionRef.current.interimResults,
        maxAlternatives: recognitionRef.current.maxAlternatives,
      } : null,
    }

    console.log('📊 [VoiceInput] 系统诊断信息:', diagnostics)
    return diagnostics
  }, [language])

  // ── 中文数字映射表 ──
  const CHINESE_DIGIT_MAP = {
    '零': '0', '〇': '0', '０': '0',
    '一': '1', '壹': '1', '１': '1', '幺': '1',
    '二': '2', '贰': '2', '２': '2', '两': '2',
    '三': '3', '叁': '3', '３': '3',
    '四': '4', '肆': '4', '４': '4',
    '五': '5', '伍': '5', '５': '5',
    '六': '6', '陆': '6', '６': '6',
    '七': '7', '柒': '7', '７': '7',
    '八': '8', '捌': '8', '８': '8',
    '九': '9', '玖': '9', '９': '9',
  }

  const PHONE_PREFIXES = ['座机', '手机', '电话', '号码', '我的', '这是', '我是', '请输入', '输入']

  // ── 智能电话号码提取算法 ──
  const extractPhoneNumber = useCallback((rawText) => {
    if (!rawText || typeof rawText !== 'string') return null

    console.log('[PhoneExtractor] 原始文本:', rawText)

    let processedText = rawText.trim()

    // Step 1: 移除常见前缀词
    PHONE_PREFIXES.forEach(prefix => {
      if (processedText.startsWith(prefix)) {
        processedText = processedText.slice(prefix.length)
        console.log(`[PhoneExtractor] 移除前缀"${prefix}" →`, processedText)
      }
    })

    // Step 2: 移除常见后缀词和干扰字符
    const suffixPatterns = [
      /(?:号|码|数字|各位|一下|好吗|谢谢|好的|对吧|明白|知道)[。，,．.!！?？]*$/,
      /(?:重复|再说一遍|我再说|重新|再次).*$/,
    ]
    suffixPatterns.forEach(pattern => {
      processedText = processedText.replace(pattern, '')
    })

    // Step 3: 中文数字转阿拉伯数字
    let arabicText = ''
    for (const char of processedText) {
      if (CHINESE_DIGIT_MAP[char]) {
        arabicText += CHINESE_DIGIT_MAP[char]
      } else if (/[0-9]/.test(char)) {
        arabicText += char
      }
    }

    console.log('[PhoneExtractor] 提取的数字串:', arabicText)

    // Step 4: 尝试匹配11位手机号
    let phoneMatch = arabicText.match(/1[3-9]\d{9}/)
    if (phoneMatch) {
      const phone = phoneMatch[0]
      console.log('[PhoneExtractor] ✅ 匹配到11位手机号:', phone)
      return { phone, confidence: 'high', method: 'exact_match' }
    }

    // Step 5: 如果长度接近11位（10-12位），尝试智能纠正
    if (arabicText.length >= 10 && arabicText.length <= 13) {
      console.log(`[PhoneExtractor] ⚠️ 长度${arabicText.length}位，尝试纠正...`)
      
      // 5a: 如果是12或13位，可能是多识别了，取前11位
      if (arabicText.length >= 12 && /^1[3-9]/.test(arabicText)) {
        const corrected = arabicText.slice(0, 11)
        console.log('[PhoneExtractor] 📝 纠正(截取前11位):', corrected)
        return { 
          phone: corrected, 
          confidence: 'medium', 
          method: 'truncate_11',
          original: arabicText,
          suggestion: `原始识别${arabicText.length}位，已自动截取为11位`
        }
      }

      // 5b: 如果是10位，可能是少识别了一位，尝试补全
      if (arabicText.length === 10 && /^1[3-9]/.test(arabicText)) {
        console.log('[PhoneExtractor] 📝 可能缺少1位，建议用户确认')
        return { 
          phone: arabicText, 
          confidence: 'low', 
          method: 'missing_digit',
          suggestion: '可能缺少1位数字，请核对后补充'
        }
      }

      // 5c: 在长字符串中寻找连续的11位数字
      phoneMatch = arabicText.match(/\d{11}/g)
      if (phoneMatch && phoneMatch.some(p => /^1[3-9]/.test(p))) {
        const validPhone = phoneMatch.find(p => /^1[3-9]/.test(p))
        console.log('[PhoneExtractor] 📝 从长串中提取:', validPhone)
        return { 
          phone: validPhone, 
          confidence: 'medium', 
          method: 'extract_from_long',
          original: arabicText
        }
      }
    }

    // Step 6: 如果完全没有数字，返回null
    if (!arabicText || arabicText.length === 0) {
      console.warn('[PhoneExtractor] ❌ 未检测到任何数字')
      return null
    }

    // Step 7: 返回提取到的数字（即使不完整）
    console.log('[PhoneExtractor] ⚠️ 格式不完全匹配，返回原始提取:', arabicText)
    return { 
      phone: arabicText, 
      confidence: 'very_low', 
      method: 'raw_extract',
      suggestion: '识别结果可能不准确，请手动核对'
    }
  }, [])

  // ── 电话号码验证函数 ──
  const validateExtractedPhone = useCallback((extractionResult, fieldName) => {
    if (!extractionResult || !extractionResult.phone) {
      return { valid: false, error: '未能识别到有效的电话号码' }
    }

    const { phone, confidence, suggestion } = extractionResult

    // 标准手机号验证
    const phoneRegex = /^1[3-9]\d{9}$/
    if (phoneRegex.test(phone)) {
      return {
        valid: true,
        phone,
        confidence,
        message: confidence === 'high' ? '✅ 电话号码识别成功' : `⚠️ ${suggestion || '已自动纠正，请确认'}`
      }
    }

    // 长度不对
    if (phone.length < 11) {
      return {
        valid: false,
        phone,
        error: `识别到${phone.length}位数字，缺少${11 - phone.length}位`,
        suggestion: '请重新语音输入或手动补充'
      }
    }

    if (phone.length > 11) {
      return {
        valid: false,
        phone: phone.slice(0, 11),
        error: `识别到${phone.length}位数字，已截取前11位`,
        suggestion: '请确认是否正确'
      }
    }

    // 格式错误（非1开头或第二位不在3-9）
    return {
      valid: false,
      error: '格式不符合手机号规范',
      suggestion: '中国手机号应为11位，以1开头'
    }
  }, [])

  // ── 麦克风设备检测 ──
  const checkMicrophoneDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        console.warn('[VoiceInput] 浏览器不支持enumerateDevices API')
        return null
      }

      await navigator.mediaDevices.getUserMedia({ audio: true })  // 先请求权限
      const devices = await navigator.mediaDevices.enumerateDevices()
      const audioInputs = devices.filter(device => device.kind === 'audioinput')

      console.log(`[VoiceInput] 🎤 检测到 ${audioInputs.length} 个麦克风设备:`)
      audioInputs.forEach((device, index) => {
        console.log(`  [${index + 1}] ${device.label || '未知设备'} (ID: ${device.deviceId})`)
      })

      return {
        count: audioInputs.length,
        devices: audioInputs.map(d => ({ id: d.deviceId, label: d.label || '未知设备' })),
        hasDefault: audioInputs.some(d => d.deviceId === 'default'),
      }
    } catch (err) {
      console.error('[VoiceInput] ❌ 麦克风设备检测失败:', err)
      return null
    }
  }, [])

  // ── 语音输入功能 (Web Speech API) - 增强版 ──
  const startVoiceInput = useCallback((fieldName) => {
    // ═══ Step 1: 浏览器兼容性检测 ═══
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      const isChrome = /Chrome/.test(navigator.userAgent)
      const isEdge = /Edg/.test(navigator.userAgent)
      const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent)
      
      let browserTip = ''
      if (isChrome) browserTip = `您的Chrome版本可能较旧，请更新至版本33+`
      else if (isEdge) browserTip = `请使用Edge 79+或Chrome浏览器`
      else if (isSafari) browserTip = `Safari 14.1+支持有限，建议使用Chrome`
      else browserTip = `当前浏览器不支持Web Speech API，推荐使用最新版Chrome浏览器`
      
      console.warn('[VoiceInput] 浏览器不支持:', { userAgent: navigator.userAgent, hasWebkit: !!window.webkitSpeechRecognition })
      
      // 调试模式：显示详细诊断
      if (DEBUG_MODE) {
        collectSystemDiagnostics()
        message.error(`🎤 语音输入不可用：${browserTip}`, 8)
        
        setTimeout(() => {
          message.info('💡 提示：已生成详细诊断报告，请查看浏览器控制台(F12)获取更多信息', 6)
        }, 1000)
      } else {
        message.error(`🎤 语音输入不可用：${browserTip}`)
      }
      return
    }

    // ═══ Step 1.5: 系统诊断（调试模式）═══
    if (DEBUG_MODE) {
      console.log('🔍 [VoiceInput] === 开始语音输入诊断 ===')
      collectSystemDiagnostics()
      
      checkMicrophoneDevices().then(micInfo => {
        if (micInfo) {
          message.info(`🎤 检测到 ${micInfo.count} 个麦克风设备`, 3)
        }
      })
    }

    // ═══ Step 2: 创建/复用识别实例 ═══
    if (!recognitionRef.current) {
      try {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = false
        recognitionRef.current.interimResults = false
        recognitionRef.current.maxAlternatives = 3  // 增加备选结果数量
        
        // 根据UI语言设置识别语言
        const langMap = {
          'zh': 'zh-CN', 'th': 'th-TH', 'vi': 'vi-VN',
          'ms': 'ms-MY', 'id': 'id-ID', 'en': 'en-US'
        }
        recognitionRef.current.lang = langMap[language] || 'zh-CN'
        
        console.log('[VoiceInput] 实例创建成功:', {
          lang: recognitionRef.current.lang,
          continuous: recognitionRef.current.continuous,
          interimResults: recognitionRef.current.interimResults,
          maxAlternatives: recognitionRef.current.maxAlternatives,
        })
      } catch (err) {
        console.error('[VoiceInput] 创建实例失败:', err)
        message.error('🎤 语音识别初始化失败，请刷新页面重试')
        return
      }
    }

    const recognition = recognitionRef.current
    
    // 动态更新语言（防止切换语言后未更新）
    const langMap = {
      'zh': 'zh-CN', 'th': 'th-TH', 'vi': 'vi-VN',
      'ms': 'ms-MY', 'id': 'id-ID', 'en': 'en-US'
    }
    recognition.lang = langMap[language] || 'zh-CN'

    // 针对电话号码字段启用interimResults以获得更好的实时反馈
    if (fieldName === 'phone') {
      recognition.interimResults = true  // 电话号码字段启用中间结果
      console.log('[VoiceInput] 📱 电话号码模式: 启用中间结果')
    } else {
      recognition.interimResults = false
    }

    // ═══ Step 3: 清理旧的定时器和事件监听 ═══
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
    }

    // ═══ Step 4: 设置事件处理（增强版）═══
    
    // 成功识别结果 - 带置信度过滤和智能后处理
    recognition.onresult = (event) => {
      clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
      
      // 停止音频可视化
      stopAudioVisualization()
      
      const result = event.results[0]
      if (!result || !result[0]) {
        console.warn('[VoiceInput] 空结果:', event)
        setVoiceListening(false)
        return
      }
      
      let transcript = result[0].transcript
      const confidence = result[0].confidence || 0
      
      console.log('[VoiceInput] 原始识别结果:', {
        text: transcript,
        confidence: confidence.toFixed(3),
        isFinal: result.isFinal,
        length: transcript.length,
        fieldName: fieldName,
      })

      // 调试模式：显示详细结果
      if (DEBUG_MODE) {
        console.log('📝 [VoiceInput] 详细识别数据:', {
          allResults: Array.from(event.results).map((r, i) => ({
            index: i,
            transcript: r[0]?.transcript,
            confidence: r[0]?.confidence,
            isFinal: r.isFinal,
          })),
          alternatives: Array.from({ length: result.length }, (_, i) => ({
            index: i,
            transcript: result[i]?.transcript,
            confidence: result[i]?.confidence,
          })).filter(a => a.transcript),
        })
        
        // 针对电话号码字段，显示所有备选结果的提取情况
        if (isPhoneField && result.length > 1) {
          console.log('📱 [VoiceInput] 备选结果分析:')
          for (let i = 1; i < result.length; i++) {
            const altExtract = extractPhoneNumber(result[i]?.transcript)
            console.log(`  备选#${i}: "${result[i]?.transcript}" →`, altExtract)
          }
        }
      }

      // ═══ 针对电话号码字段的特殊处理 ═══
      let finalText = transcript
      let isPhoneField = (fieldName === 'phone')
      let phoneExtractionResult = null

      if (isPhoneField) {
        console.log('[VoiceInput] 📱 检测到电话号码字段，启动智能提取...')
        phoneExtractionResult = extractPhoneNumber(transcript)
        
        // ═══ 备选结果智能选择（如果主结果质量不佳）═══
        if ((!phoneExtractionResult || 
             phoneExtractionResult.confidence !== 'high') && 
            result.length > 1) {
          
          console.log('[VoiceInput] 📱 主结果质量不佳，分析备选结果...')
          let bestAlternative = null
          let bestScore = 0
          
          for (let i = 1; i < result.length; i++) {
            const altText = result[i]?.transcript
            const altConfidence = result[i]?.confidence || 0
            
            if (!altText) continue
            
            const altExtract = extractPhoneNumber(altText)
            
            // 评分机制：综合考虑置信度和提取质量
            let score = altConfidence
            if (altExtract?.confidence === 'high') score += 0.3
            else if (altExtract?.confidence === 'medium') score += 0.15
            else if (altExtract?.confidence === 'low') score += 0.05
            
            // 如果提取到11位有效手机号，大幅加分
            if (altExtract?.phone && /^1[3-9]\d{9}$/.test(altExtract.phone)) {
              score += 0.4
              console.log(`[VoiceInput] 📱 备选#${i} 包含有效11位手机号: ${altExtract.phone} (评分: ${score.toFixed(3)})`)
            }
            
            if (score > bestScore) {
              bestScore = score
              bestAlternative = {
                ...altExtract,
                sourceIndex: i,
                originalText: altText,
                sourceConfidence: altConfidence,
              }
            }
          }
          
          // 如果备选结果明显更好，使用备选结果
          if (bestAlternative && 
              bestScore > (result[0]?.confidence || 0) + 0.2 &&
              bestAlternative.phone) {
            
            console.log('[VoiceInput] 📱 选择更优的备选结果:', bestAlternative)
            
            phoneExtractionResult = {
              ...bestAlternative,
              method: `alternative_${bestAlternative.method}`,
              suggestion: bestAlternative.suggestion || '已从备选结果中选择最佳匹配',
            }
            
            transcript = bestAlternative.originalText  // 更新原始文本用于显示
          }
        }
        
        if (phoneExtractionResult && phoneExtractionResult.phone) {
          finalText = phoneExtractionResult.phone
          
          // 对于电话号码，放宽置信度要求（因为数字串的置信度通常偏低）
          const adjustedConfidence = Math.min(confidence + 0.15, 1.0)  // 提升15%置信度
          
          console.log('[VoiceInput] 📱 电话号码提取结果:', {
            original: transcript,
            extracted: finalText,
            method: phoneExtractionResult.method,
            confidence: phoneExtractionResult.confidence,
            adjustedConfidence: adjustedConfidence.toFixed(3),
          })

          // 如果提取成功且格式正确，直接接受（即使原始置信度较低）
          if (phoneExtractionResult.confidence === 'high' || 
              (phoneExtractionResult.confidence === 'medium' && /^1[3-9]\d{9}$/.test(finalText))) {
            form.setFieldValue(fieldName, finalText)
            
            const successMsg = phoneExtractionResult.confidence === 'high' 
              ? `✅ 手机号识别成功: ${finalText}` 
              : `✅ 手机号已自动纠正: ${finalText} (${phoneExtractionResult.suggestion || ''})`
            
            message.success(successMsg, 5)
            retryCountRef.current = 0
            setVoiceListening(false)
            
            // 显示额外提示（如果需要用户确认）
            if (phoneExtractionResult.original && phoneExtractionResult.original !== finalText) {
              setTimeout(() => {
                message.info(`📋 原始识别: "${transcript}" → 提取为: "${finalText}"`, 4)
              }, 1000)
            }
            return
          }

          // 如果是低置信度但仍有结果，继续走下面的通用流程
          if (phoneExtractionResult.confidence === 'low' || phoneExtractionResult.confidence === 'very_low') {
            console.warn('[VoiceInput] 📱 电话号码提取质量较低:', phoneExtractionResult)
          }
        } else {
          console.warn('[VoiceInput] 📱 未能从识别结果中提取到有效电话号码')
        }
      }

      // ═══ 通用置信度过滤（非电话号码字段或提取失败时）═══
      const effectiveConfidence = isPhoneField ? Math.min(confidence + 0.1, 1.0) : confidence
      
      if (effectiveConfidence > 0.75) {  // 电话号码字段降低阈值至0.75
        form.setFieldValue(fieldName, finalText)
        
        if (isPhoneField && phoneExtractionResult) {
          message.success(`📱 识别成功: "${finalText}" (${Math.round(effectiveConfidence * 100)}%)${phoneExtractionResult.suggestion ? ' - ' + phoneExtractionResult.suggestion : ''}`, 5)
        } else {
          message.success(`✅ 识别成功: "${finalText}" (${Math.round(effectiveConfidence * 100)}%)`)
        }
        
        retryCountRef.current = 0  // 重置重试计数
      } else {
        console.warn(`[VoiceInput] 低置信度(${(effectiveConfidence*100).toFixed(1)}%)，触发重试`)
        
        // 自动重试机制（最多MAX_RETRIES次）
        if (retryCountRef.current < MAX_RETRIES) {
          retryCountRef.current++
          
          // 调试模式：显示重试信息
          if (DEBUG_MODE) {
            message.warning(`⚠️ 置信度${Math.round(effectiveConfidence * 100)}%偏低，自动重试 #${retryCountRef.current}/${MAX_RETRIES}`, 3)
          }
          
          setTimeout(() => {
            console.log(`[VoiceInput] 自动重试 #${retryCountRef.current}/${MAX_RETRIES}`)
            startVoiceInput(fieldName)
          }, 500)
          return
        }
        
        // 重试次数用尽，仍填入但警告
        form.setFieldValue(fieldName, finalText)
        
        if (DEBUG_MODE) {
          message.warning(`⚠️ 识别完成但置信度较低(${Math.round(effectiveConfidence * 100)}%)`, 5)
          
          if (isPhoneField && phoneExtractionResult?.suggestion) {
            message.info(`💡 ${phoneExtractionResult.suggestion}`, 4)
          } else {
            message.info(`💡 建议：请核对内容"${finalText}"是否正确，或重新语音输入`, 4)
          }
        } else {
          if (isPhoneField) {
            message.warning(`📱 请确认手机号"${finalText}"是否正确`, 5)
          } else {
            message.warning(`⚠️ 识别置信度较低(${Math.round(effectiveConfidence * 100)}%)，请核对后确认`)
          }
        }
      }
      
      setVoiceListening(false)
    }

    // 错误处理 - 分类诊断
    recognition.onerror = (event) => {
      clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
      setVoiceListening(false)
      
      // 停止音频可视化
      stopAudioVisualization()
      
      const error = event.error
      let errorMsg = '语音识别失败'
      let errorDetail = ''
      let suggestion = ''

      console.error('[VoiceInput] 错误详情:', {
        name: error.name,
        message: error.message,
        error: error.error,
        code: event.error?.code,
        retryCount: retryCountRef.current,
        maxRetries: MAX_RETRIES,
      })

      // 调试模式：收集详细错误上下文
      if (DEBUG_MODE) {
        console.log('❌ [VoiceInput] 错误发生时的系统状态:', {
          timestamp: new Date().toISOString(),
          isListening: voiceListening,
          recognitionState: recognitionRef.current ? 'active' : 'null',
          audioContextState: audioContextRef.current?.state,
          hasMediaStream: !!mediaStreamRef.current,
          networkStatus: navigator.onLine ? 'online' : 'offline',
        })
        
        // 显示错误报告提示
        setTimeout(() => {
          message.info('📊 详细错误信息已输出到控制台，按F12查看', 4)
        }, 800)
      }

      switch (error.name) {
        case 'not-allowed':
          errorMsg = '🚫 麦克风权限被拒绝'
          errorDetail = '浏览器无法访问麦克风'
          suggestion = '请点击地址栏左侧的🔒图标 → 允许使用麦克风'
          
          // 调试模式：提供更详细的指导
          if (DEBUG_MODE) {
            message.warning('🔧 权限问题排查步骤:', 6)
            setTimeout(() => message.info('1️⃣ 点击地址栏左侧的锁/信息图标', 5), 1000)
            setTimeout(() => message.info('2️⃣ 找到"麦克风"选项并选择"允许"', 5), 2000)
            setTimeout(() => message.info('3️⃣ 刷新页面后重试', 5), 3000)
          }
          break
          
        case 'no-speech':
          errorMsg = '🔇 未检测到语音'
          errorDetail = '可能原因：麦克风未开启/音量过低/环境太安静'
          suggestion = '请检查麦克风是否正常工作，并确保说话清晰响亮'
          
          if (DEBUG_MODE) {
            message.info('💡 排查建议：①检查麦克风是否连接 ②调整麦克风音量 ③在安静环境中测试', 5)
          }
          break
          
        case 'network':
          errorMsg = '🌐 网络连接错误'
          errorDetail = 'Google Speech API需要网络访问'
          suggestion = '请检查网络连接，或尝试刷新页面'
          
          if (DEBUG_MODE) {
            const connectionInfo = navigator.connection 
              ? `网络类型: ${navigator.connection.effectiveType}, RTT: ${navigator.connection.rtt}ms`
              : '无法获取网络信息'
            message.info(`📡 ${connectionInfo}`, 5)
          }
          break
          
        case 'aborted':
          errorMsg = '⏹️ 识别已取消'
          errorDetail = '可能是用户手动停止或重复调用start()'
          suggestion = '无需操作，可重新点击麦克风按钮'
          break
          
        case 'service-not-allowed':
          errorMsg = '🔒 服务不可用'
          errorDetail = '页面可能通过非HTTPS协议加载，或浏览器策略限制'
          suggestion = '请确认使用 https:// 协议访问本页面'
          
          if (DEBUG_MODE) {
            message.info(`🔗 当前协议: ${window.location.protocol}`, 5)
            if (window.location.protocol === 'http:') {
              message.warning('⚠️ 检测到HTTP协议，Web Speech API可能受限', 5)
            }
          }
          break
          
        case 'not-supported':
          errorMsg = '❌ 不支持的语言'
          errorDetail = `当前引擎可能不支持 ${recognition.lang} 语言`
          suggestion = '建议使用中文(普通话)或英语进行语音输入'
          
          if (DEBUG_MODE) {
            message.info(`🌐 当前语言设置: ${recognition.lang}`, 4)
            message.info('✅ 支持的语言: zh-CN(中文), en-US(英语), th-TH(泰语), vi-VN(越南语)', 4)
          }
          break
          
        default:
          errorMsg = `❌ 识别错误: ${error.message || '未知错误'}`
          errorDetail = `Error Code: ${error.error}, Name: ${error.name}`
          suggestion = '请尝试：①刷新页面 ②更换浏览器 ③检查麦克风设置'
          
          if (DEBUG_MODE) {
            message.error(`🐛 未预期的错误类型: ${error.name}`, 8)
            message.info(`完整错误对象: ${JSON.stringify(error, Object.getOwnPropertyNames(error))}`, 6)
          }
      }

      // 显示详细错误信息（调试模式下显示时间更长）
      const displayDuration = DEBUG_MODE ? 8 : 6
      message.error(`${errorMsg} - ${suggestion}`, displayDuration)

      // 如果是可恢复错误且未超过重试次数，自动重试
      const recoverableErrors = ['no-speech', 'network', 'aborted']
      if (recoverableErrors.includes(error.name) && retryCountRef.current < MAX_RETRIES) {
        retryCountRef.current++
        
        if (DEBUG_MODE) {
          message.warning(`🔄 自动重试 #${retryCountRef.current}/${MAX_RETRIES} (${error.name})`, 3)
        }
        
        setTimeout(() => {
          console.log(`[VoiceInput] 自动重试 #${retryCountRef.current}/${MAX_RETRIES}`)
          startVoiceInput(fieldName)
        }, 800)
      } else if (retryCountRef.current >= MAX_RETRIES && DEBUG_MODE) {
        // 重试次数耗尽，显示最终建议
        setTimeout(() => {
          message.warning('⚠️ 已达到最大重试次数，建议：①检查硬件设备 ②更换浏览器 ③联系技术支持', 8)
        }, 1500)
      }
    }

    // 正常结束
    recognition.onend = () => {
      clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
      
      // 停止音频可视化
      stopAudioVisualization()
      
      setVoiceListening(false)
      console.log('[VoiceInput] 识别会话正常结束')
      
      // 调试模式：显示会话统计
      if (DEBUG_MODE) {
        console.log('✅ [VoiceInput] 会话结束统计:', {
          endTime: new Date().toISOString(),
          totalRetries: retryCountRef.current,
          finalLanguage: recognition.lang,
        })
      }
    }

    // ═══ Step 5: 启动识别 ═══
    try {
      setVoiceListening(true)
      
      // 初始化音频可视化（调试模式）
      if (DEBUG_MODE) {
        initAudioVisualization().then(success => {
          if (success) {
            console.log('[VoiceInput] 🎵 音频可视化已启动，可查看音频波形')
            message.info('🎵 音频监控已启动', 2)
          }
        })
      }
      
      recognition.start()
      console.log('[VoiceInput] 开始录音...', {
        lang: recognition.lang,
        continuous: recognition.continuous,
        maxRetries: MAX_RETRIES,
        debugMode: DEBUG_MODE,
      })
      
      // 超时保护
      timeoutTimerRef.current = setTimeout(() => {
        console.warn('[VoiceInput] 录音超时(TIMEOUT_MS ms)，自动停止')
        
        // 停止音频可视化
        stopAudioVisualization()
        
        try {
          recognition.stop()
        } catch (e) {
          console.warn('[VoiceInput] 停止录音时出错:', e)
        }
        setVoiceListening(false)
        message.warning('⏱️ 录音超时，请重试或手动输入')
      }, TIMEOUT_MS)
      
    } catch (startErr) {
      console.error('[VoiceInput] start() 调用失败:', startErr)
      setVoiceListening(false)
      
      // 停止音频可视化（如果启动失败）
      stopAudioVisualization()
      
      if (startErr.name === 'InvalidStateError') {
        message.warning('⚠️ 正在录音中，请先完成当前输入再开始新的语音输入')
      } else {
        message.error(`🎤 无法启动语音识别: ${startErr.message || '未知错误'}`)
        
        // 调试模式：显示详细错误信息
        if (DEBUG_MODE) {
          setTimeout(() => {
            message.info(`📋 错误详情: ${startErr.name} - ${startErr.message}`, 6)
          }, 500)
        }
      }
    }
  }, [language, form])

  // ── 发送验证码 ──
  const handleSendCode = async () => {
    try {
      const phone = form.getFieldValue('phone')
      if (!phone || phone.length < 10) {
        message.warning('请输入正确的手机号码')
        return
      }
      await fetch(`${apiBase}/api/auth/sms-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      message.success('验证码已发送')
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch {
      message.error('发送验证码失败，请稍后重试')
    }
  }

  // ── 手机验证码登录 ──
  const handleSMSLogin = async (values) => {
    setSubmitting(true)
    try {
      const resp = await fetch(`${apiBase}/api/auth/login-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: values.phone, code: values.smsCode }),
      })
      const json = await resp.json()
      if (json.code === 200 && json.data?.token) {
        const { token, user } = json.data
        login(user, token)
        message.success(`欢迎回来，${user.nickname}！`)
        await new Promise(resolve => setTimeout(resolve, 300))
        navigate(from || ROLE_REDIRECT[user.role] || '/', { replace: true })
      } else {
        message.error(json.message || '验证码错误或已过期')
      }
    } catch {
      message.error('网络连接失败')
    } finally {
      setSubmitting(false)
    }
  }

  // ── 账号密码登录 ──
  const handlePasswordLogin = async (values) => {
    setSubmitting(true)
    try {
      const resp = await fetch(`${apiBase}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: values.username, password: values.password }),
      })
      const json = await resp.json()
      if (json.code === 200 && json.data?.token) {
        const { token, user } = json.data
        login(user, token)
        message.success(`欢迎回来，${user.nickname}！`)
        await new Promise(resolve => setTimeout(resolve, 300))
        navigate(from || ROLE_REDIRECT[user.role] || '/', { replace: true })
      } else {
        message.error(json.message || '用户名或密码错误')
      }
    } catch {
      message.error('网络连接失败')
    } finally {
      setSubmitting(false)
    }
  }

  // ── 邮箱登录 ──
  const handleEmailLogin = async (values) => {
    setSubmitting(true)
    try {
      const resp = await fetch(`${apiBase}/api/auth/login-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: values.email, password: values.emailPassword }),
      })
      const json = await resp.json()
      if (json.code === 200 && json.data?.token) {
        const { token, user } = json.data
        login(user, token)
        message.success(`Welcome back, ${user.nickname}!`)
        await new Promise(resolve => setTimeout(resolve, 300))
        navigate(from || ROLE_REDIRECT[user.role] || '/', { replace: true })
      } else {
        message.error(json.message || '邮箱或密码错误')
      }
    } catch {
      message.error('网络连接失败')
    } finally {
      setSubmitting(false)
    }
  }

  const onFinish = (values) => {
    if (loginMethod === 'sms') handleSMSLogin(values)
    else if (loginMethod === 'password') handlePasswordLogin(values)
    else handleEmailLogin(values)
  }

  const handleDemo = async (role) => {
    setDemoLoading(role)
    try {
      await setDemoUser(role)
      message.success('演示登录成功！')
      await new Promise(resolve => setTimeout(resolve, 300))
      const roleBase = role.replace(/\d+$/, '')
      navigate(ROLE_REDIRECT[roleBase] || ROLE_REDIRECT.farmer, { replace: true })
    } catch {
      message.error('演示登录失败')
    } finally {
      setDemoLoading(null)
    }
  }

  // ── 东盟语言优先排序 ──
  const sortedLanguages = [...languages].sort((a, b) => {
    const aseanOrder = { vi: 1, th: 2, id: 3, ms: 4, km: 5, my: 6, la: 7, zh: 8, en: 9 }
    return (aseanOrder[a.code] || 99) - (aseanOrder[b.code] || 99)
  })

  // ── Tab项配置 ──
  const tabItems = [
    {
      key: 'sms',
      label: (
        <span style={{ fontSize: 15, fontWeight: 600 }}>
          <MobileOutlined style={{ marginRight: 6 }} />
          手机验证码
        </span>
      ),
    },
    {
      key: 'password',
      label: (
        <span style={{ fontSize: 15, fontWeight: 600 }}>
          <UserOutlined style={{ marginRight: 6 }} />
          账号密码
        </span>
      ),
    },
    {
      key: 'email',
      label: (
        <span style={{ fontSize: 15, fontWeight: 600 }}>
          <MailOutlined style={{ marginRight: 6 }} />
          邮箱登录
        </span>
      ),
    },
  ]

  return (
    <div className="login-page-wrapper" style={{
      minHeight: '100vh',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* ── 背景层：实景高清图 + 深绿渐变蒙版 ── */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 0, background: '#052e16' }}>
        <img src="https://images.unsplash.com/photo-1517685352821-92cf88aee5a5?w=1920&q=80&auto=format"
          alt="广西柑橘果园实景"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', position: 'absolute', top: 0, left: 0 }}
          loading="eager" decoding="async"
          onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1560493676-a4037bb8d4c57?w=1920&q=80&auto=format"
            e.target.onerror = () => { e.target.src = "https://images.unsplash.com/photo-1500937386664-5d6a73db7790?w=1920&q=80&auto=format"; e.target.onerror = null }
          }}
        />
      </div>

      {/* ── 75%透明度深绿渐变蒙版 ── */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 1,
        background: `linear-gradient(180deg, rgba(5,41,22,0.78) 0%, rgba(10,60,30,0.76) 25%, rgba(20,83,45,0.74) 50%, rgba(15,65,35,0.76) 75%, rgba(26,71,49,0.78) 100%)`,
        backdropFilter: 'blur(1px)', WebkitBackdropFilter: 'blur(1px)',
      }} />

      {/* ── 微光氛围层 ── */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
        background: `radial-gradient(ellipse 80% 60% at 25% 35%, rgba(34,197,94,0.06) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 75% 65%, rgba(249,115,22,0.04) 0%, transparent 70%)`,
      }} />

      {/* ═════════════ 内容层 ═════════════ */}
      <div style={{ position: 'relative', zIndex: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>

        {/* 语言切换 - 右上角（东盟语言优先） */}
        <div style={{ position: 'absolute', top: 20, right: 24, display: 'flex', gap: 6, zIndex: 10, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 320 }}>
          {sortedLanguages.map(lang => (
            <button key={lang.code} onClick={() => setLanguage(lang.code)}
              aria-label={`Switch to ${lang.name}`}
              style={{
                padding: '6px 12px', borderRadius: 20, fontSize: 13, fontWeight: language === lang.code ? 700 : 400,
                transition: 'all 0.25s ease',
                background: language === lang.code ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.15)',
                color: language === lang.code ? '#052e16' : 'rgba(255,255,255,0.9)',
                border: language === lang.code ? 'none' : '1px solid rgba(255,255,255,0.2)',
                cursor: 'pointer', boxShadow: language === lang.code ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                minWidth: 48, minHeight: 32,
              }}>
              {lang.flag} {lang.label}
            </button>
          ))}
        </div>

        {/* ── 顶部LOGO区域 ── */}
        <div style={{ paddingTop: 72, paddingBottom: 20, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20,
            background: 'linear-gradient(135deg, #f97316 0%, #22c55e 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36,
            boxShadow: '0 8px 32px rgba(34,197,94,0.35), 0 2px 8px rgba(0,0,0,0.1)',
            marginBottom: 16, animation: 'logoFloat 3s ease-in-out infinite',
          }}>🍊</div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: '#ffffff', letterSpacing: 1, textShadow: '0 2px 8px rgba(0,0,0,0.2)', lineHeight: 1.2 }}>
            桂农通 GuiNongTong
          </h1>
          <div style={{ marginTop: 6, fontSize: 14, fontWeight: 500, color: '#86efac', letterSpacing: 2, textTransform: 'uppercase' }}>
            ASEAN AI Agricultural Trade Assistant
          </div>
        </div>

        {/* ── 中央登录区域 ── */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 16px', minHeight: 520 }}>
          <div style={{
            width: '100%', maxWidth: 440,
            background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
            borderRadius: 24, border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 8px 48px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05) inset',
            padding: '28px 28px 24px',
          }}>
            {/* RCEP信任度说明 */}
            <div style={{
              textAlign: 'center', marginBottom: 16, padding: '8px 12px',
              borderRadius: 10, background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.15)',
            }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: '#86efac', letterSpacing: 0.5 }}>
                🌏 RCEP 零关税政策覆盖・广西口岸直连
              </span>
            </div>

            {/* 登录标题 + 注册链接 */}
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#ffffff', textAlign: 'center' }}>
                {t('login.welcome')}
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: 14, color: 'rgba(187,247,208,0.75)', textAlign: 'center' }}>
                {t('login.noAccount')}{' '}
                <Link to="/register" style={{ color: '#86efac', fontWeight: 600, textDecoration: 'none', borderBottom: '1px dashed #86efac' }}>
                  {t('login.registerNow')}
                </Link>
              </p>
            </div>

            {/* ── 登录方式Tab切换 ── */}
            <Tabs activeKey={loginMethod} onChange={setLoginMethod}
              items={tabItems.filter(item => item.key === 'password')}
              centered
              size="middle"
              style={{ marginBottom: 20 }}
              tabBarStyle={{ marginBottom: 16, borderBottomColor: 'rgba(255,255,255,0.1)' }}
            />

            {/* ── 表单区域 ── */}
            <Form form={form} layout="vertical" onFinish={onFinish} size="large" requiredMark={false}>
              {/* ===== 手机验证码登录 ===== */}
              {loginMethod === 'sms' && (
                <>
                  <Form.Item name="phone" rules={[{ required: true, message: '请输入手机号' }, { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的11位手机号' }]} style={{ marginBottom: 16 }}>
                    <div style={{ position: 'relative' }}>
                      <Input prefix={<MobileOutlined style={{ color: '#86efac', fontSize: 16 }} />}
                        placeholder="请输入手机号 / Phone Number"
                        autoComplete="tel" maxLength={11}
                        style={{ height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: 15 }}
                      />
                      <button type="button" onClick={() => startVoiceInput('phone')} aria-label="语音输入手机号"
                        onMouseEnter={(e) => e.currentTarget.style.color = '#22c55e'}
                        onMouseLeave={(e) => e.currentTarget.style.color = voiceListening ? '#ef4444' : 'rgba(134,239,172,0.6)'}
                        style={{
                          position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: voiceListening ? '#ef4444' : 'rgba(134,239,172,0.6)',
                          fontSize: 18, padding: 4, minWidth: 32, minHeight: 32,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          borderRadius: 8, transition: 'color 0.2s',
                        }}>
                        {voiceListening ? '🔴' : <SoundOutlined />}
                      </button>
                    </div>
                  </Form.Item>
                  <Form.Item name="smsCode" rules={[{ required: true, message: '请输入验证码' }, { len: 6, message: '验证码为6位数字' }]} style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <Input prefix={<SafetyCertificateOutlined style={{ color: '#86efac', fontSize: 16 }} />}
                        placeholder="请输入验证码" maxLength={6}
                        style={{ height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: 15, flex: 1 }}
                      />
                      <Button onClick={handleSendCode} disabled={countdown > 0}
                        style={{ height: 52, borderRadius: 14, minWidth: 120, fontSize: 14, fontWeight: 600,
                          background: countdown > 0 ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.2)',
                          borderColor: countdown > 0 ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.4)',
                          color: countdown > 0 ? 'rgba(255,255,255,0.4)' : '#86efac', flexShrink: 0,
                        }}>
                        {countdown > 0 ? `${countdown}s` : '获取验证码'}
                      </Button>
                    </div>
                  </Form.Item>
                </>
              )}

              {/* ===== 账号密码登录 ===== */}
              {loginMethod === 'password' && (
                <>
                  <Form.Item name="username" rules={[{ required: true, message: t('login.requiredUsername') }]} style={{ marginBottom: 16 }}>
                    <div style={{ position: 'relative' }}>
                      <Input prefix={<UserOutlined style={{ color: '#86efac', fontSize: 16 }} />}
                        placeholder={t('login.usernamePlaceholder')} autoComplete="username"
                        style={{ height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: 15 }}
                      />
                      <button type="button" onClick={() => startVoiceInput('username')} aria-label="语音输入用户名"
                        style={{
                          position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'rgba(134,239,172,0.6)', fontSize: 18, padding: 4, minWidth: 32, minHeight: 32,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8,
                        }}>
                        <SoundOutlined />
                      </button>
                    </div>
                  </Form.Item>
                  <Form.Item name="password" rules={[{ required: true, message: t('login.requiredPassword') }]} style={{ marginBottom: 20 }}>
                    <Input.Password prefix={<LockOutlined style={{ color: '#86efac', fontSize: 16 }} />}
                      placeholder={t('login.passwordPlaceholder')} autoComplete="current-password"
                      style={{ height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: 15 }}
                    />
                  </Form.Item>
                </>
              )}

              {/* ===== 邮箱登录 ===== */}
              {loginMethod === 'email' && (
                <>
                  <Form.Item name="email" rules={[{ required: true, message: '请输入邮箱地址' }, { type: 'email', message: '请输入正确的邮箱格式' }]} style={{ marginBottom: 16 }}>
                    <Input prefix={<MailOutlined style={{ color: '#86efac', fontSize: 16 }} />}
                      placeholder="请输入邮箱 / Email Address" autoComplete="email"
                      style={{ height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: 15 }}
                    />
                  </Form.Item>
                  <Form.Item name="emailPassword" rules={[{ required: true, message: '请输入密码' }, { min: 6, message: '密码至少6位' }]} style={{ marginBottom: 20 }}>
                    <Input.Password prefix={<LockOutlined style={{ color: '#86efac', fontSize: 16 }} />} placeholder="请输入密码 / Password" autoComplete="current-password"
                      style={{ height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: 15 }}
                    />
                  </Form.Item>
                </>
              )}

              {/* 登录按钮 - 最小触控区54px */}
              <Button type="primary" htmlType="submit" loading={submitting} block
                style={{
                  height: 54, borderRadius: 14, fontSize: 17, fontWeight: 700,
                  background: 'linear-gradient(135deg, #16a34a 0%, #22c55e 50%, #16a34a 100%)',
                  border: 'none', boxShadow: '0 4px 16px rgba(22,163,74,0.4)',
                  letterSpacing: 2, textTransform: 'uppercase', transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(22,163,74,0.5)' }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(22,163,74,0.4)' }}
              >
                {t('login.loginButton')}
              </Button>
            </Form>

            {/* 快速演示入口 */}
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <button onClick={() => setShowDemo(v => !v)}
                style={{
                  width: '100%', background: 'none', border: 'none', color: 'rgba(134,239,172,0.65)', fontSize: 14,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 0,
                  transition: 'color 0.2s ease', minHeight: 36,
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(134,239,172,0.95)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(134,239,172,0.65)'}
              >
                <span>⚡</span><span>{t('login.demoAccounts')}</span><span style={{ fontSize: 11 }}>{showDemo ? '▲' : '▼'}</span>
              </button>
              {showDemo && (
                <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {DEMO_ACCOUNTS.map(acc => (
                    <button key={acc.role} onClick={() => handleDemo(acc.role)} disabled={demoLoading === acc.role}
                      style={{
                        textAlign: 'left', padding: '10px 12px', borderRadius: 12,
                        border: `1px solid ${acc.border}50`, background: `${acc.bg}18`,
                        cursor: demoLoading === acc.role ? 'not-allowed' : 'pointer', transition: 'all 0.2s ease',
                        opacity: demoLoading === acc.role ? 0.6 : 1, transform: demoLoading === acc.role ? 'scale(0.98)' : 'scale(1)',
                        minHeight: 56,
                      }}
                      onMouseEnter={(e) => { if (demoLoading !== acc.role) { e.currentTarget.background = `${acc.bg}30`; e.currentTarget.borderColor = acc.border; e.currentTarget.transform = 'scale(1.02)' } }}
                      onMouseLeave={(e) => { if (demoLoading !== acc.role) { e.currentTarget.background = `${acc.bg}18`; e.currentTarget.borderColor = `${acc.border}50`; e.currentTarget.transform = 'scale(1)' } }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 600, color: acc.color, lineHeight: 1.3 }}>{demoLoading === acc.role ? t('login.loggingIn') : acc.label}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>{acc.sublabel}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── 底部页脚区域 ── */}
        <div style={{ padding: '24px 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.9)', textAlign: 'center', letterSpacing: 0.5 }}>
            🌏 连接广西沃土与东盟市场 · AI智能匹配 · CATA零关税通道
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {[
              { icon: '🤖', text: 'AI智能撮合' }, { icon: '🔗', text: '区块链溯源' }, { icon: '🌐', text: '四语实时翻译' },
              { icon: '🚛', text: '跨境物流直连' }, { icon: '✅', text: '海关AEO认证' },
            ].map((item, i) => (
              <span key={i} style={{
                display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 14px', borderRadius: 20,
                background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)',
                color: 'rgba(187,247,208,0.85)', fontSize: 12, fontWeight: 500,
              }}><span>{item.icon}</span>{item.text}</span>
            ))}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(134,239,172,0.45)', textAlign: 'center', lineHeight: 1.6, maxWidth: 500 }}>
            凭祥友谊关 · 东兴口岸 · 防城港 · 南宁国际铁路港 · CAFTA自贸区 · RCEP成员国
          </div>
        </div>
      </div>

      <style>{`
        @keyframes logoFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        .login-page-wrapper .ant-input { background: transparent !important; }
        .login-page-wrapper .ant-input::placeholder { color: rgba(134,239,172,0.5) !important; }
        .login-page-wrapper .ant-input-affix-wrapper { background: rgba(255,255,255,0.08) !important; border-color: rgba(255,255,255,0.15) !important; }
        .login-page-wrapper .ant-input-affix-wrapper:hover, .login-page-wrapper .ant-input-affix-wrapper:focus-within { border-color: rgba(34,197,94,0.5) !important; box-shadow: 0 0 0 2px rgba(34,197,94,0.1) !important; }
        .login-page-wrapper .ant-form-item-explain-error { color: #fca5a5 !important; font-size: 13px !important; }
        .login-page-wrapper .ant-tabs-tab { color: rgba(187,247,208,0.6) !important; font-size: 15px !important; padding: 8px 16px !important; min-height: 44px !important; }
        .login-page-wrapper .ant-tabs-tab-active .ant-tabs-tab-btn { color: #86efac !important; font-weight: 700 !important; }
        .login-page-wrapper .ant-tabs-ink-bar { background: #22c55e !important; }
        .login-page-wrapper .ant-tabs-nav::before { border-bottom-color: rgba(255,255,255,0.1) !important; }
        @media (max-width: 480px) {
          .login-page-wrapper > div[style*="z-index: 2"] > div[style*="paddingTop"] h1 { font-size: 24px !important; }
          .login-page-wrapper > div[style*="z-index: 2"] > div[style*="paddingTop"] > div:last-child { font-size: 12px !important; }
        }
      `}</style>
    </div>
  )
}

export function SwitchUserModal({ onClose }) {
  const { setDemoUser } = useAuthStore()
  const navigate = useNavigate()
  const ROLE_REDIRECT = { farmer: '/farmer', buyer: '/buyer', admin: '/admin' }
  const SWITCH_ACCOUNTS = [
    { role: 'farmer', label: '🌾 农民端', sublabel: 'farmer_wuming', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
    { role: 'buyer', label: '🛒 采购商端', sublabel: 'buyer_vietnam', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
    { role: 'admin', label: '⚙️ 管理后台', sublabel: 'admin', color: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe' },
  ]
  const handleSwitch = async (role) => { navigate('/login', { replace: true }); onClose?.() }
  return (
    <div className="space-y-2 p-1 w-56">
      <div className="text-xs text-gray-400 px-1 pb-1 font-medium">切换演示账号</div>
      {SWITCH_ACCOUNTS.map(acc => (
        <div key={acc.role} className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => handleSwitch(acc.role)}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-base" style={{ background: acc.bg, border: `1px solid ${acc.border}` }}>{acc.label.split(' ')[0]}</div>
          <div className="flex-1"><div className="text-sm font-medium" style={{ color: acc.color }}>{acc.label.slice(2)}</div><div className="text-xs text-gray-400">{acc.sublabel}</div></div>
        </div>
      ))}
    </div>
  )
}
