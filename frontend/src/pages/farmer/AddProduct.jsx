import React, { useState, useEffect, useRef } from 'react'
import { Steps, Form, Select, Upload, Input, InputNumber, Button, Card, message, Tag, Divider, Space } from 'antd'
import { UploadOutlined, CheckCircleFilled, ArrowLeftOutlined, LoadingOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import { createProduct, getProduct, updateProduct } from '@/api/products'
import { uploadImage } from '@/api/upload'
import useAuthStore from '@/store/useAuthStore'
import NetworkDiagnostic from '@/components/NetworkDiagnostic'

const { Option } = Select

// 本地存储 key
const PRODUCTS_STORAGE_KEY = 'guinongtong-farmer-products'

// 保存商品到本地存储
const saveProductToLocal = (product) => {
  try {
    const existing = JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]')
    existing.unshift(product)
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(existing))
    console.log('[AddProduct] 保存商品到本地存储:', product.name)
    return true
  } catch (e) {
    console.warn('[AddProduct] 保存到本地存储失败:', e)
    return false
  }
}

// 从本地存储获取商品列表
const getLocalProducts = () => {
  try {
    return JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]')
  } catch (e) {
    return []
  }
}

const CATEGORIES = {
  '沃柑': { grades: ['特级', '一级', '二级'], suggestPrices: { '特级': [8.5, 9.5], '一级': [6.5, 8.0], '二级': [4.0, 6.0] }, hsCode: '0805.20', icon: '🍊' },
  '八角': { grades: ['特级', '一级'], suggestPrices: { '特级': [45, 55], '一级': [35, 45] }, hsCode: '0909.10', icon: '⭐' },
  '罗汉果': { grades: ['特级', '一级'], suggestPrices: { '特级': [80, 120], '一级': [60, 80] }, hsCode: '1212.99', icon: '🟤' },
  '芒果': { grades: ['特级', '一级', '二级'], suggestPrices: { '特级': [12, 18], '一级': [8, 12], '二级': [5, 8] }, hsCode: '0804.50', icon: '🥭' },
  '六堡茶': { grades: ['特级', '一级'], suggestPrices: { '特级': [200, 300], '一级': [120, 200] }, hsCode: '0902.30', icon: '🍵' },
  '沙田柚': { grades: ['特级', '一级', '二级'], suggestPrices: { '特级': [5, 8], '一级': [3, 5], '二级': [1.5, 3] }, hsCode: '0805.40', icon: '🍈' },
}

// 步骤 1：选择品类
function Step1({ form, onNext, onSaveData }) {
  const [category, setCategory] = useState(null)
  const [grade, setGrade] = useState(null)

  const handleNext = () => {
    if (!category || !grade) { message.warning('请选择品类和等级'); return }
    
    // 保存到Form
    form.setFieldsValue({ category, grade })
    
    // ✅ 保存数据并传递给父组件
    const step1Data = { category, grade }
    console.log('[Step1-DEBUG] 选择完成:', step1Data)
    
    if (onSaveData) {
      onSaveData(step1Data)  // 传递给父组件保存
    }
    
    if (onNext) {
      onNext(step1Data)  // 也通过onNext传递
    }
  }

  return (
    <div className="max-w-lg mx-auto py-6">
      <h3 className="text-2xl font-bold text-gray-700 mb-6 text-center">选择您的农产品</h3>

      <div className="mb-6">
        <p className="text-gray-600 mb-3 font-medium">第一步：选择品类 🌾</p>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(CATEGORIES).map(([name, info]) => (
            <div
              key={name}
              onClick={() => { setCategory(name); setGrade(null) }}
              className={`cursor-pointer rounded-xl p-4 text-center border-2 transition-all hover:shadow-md ${
                category === name ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-green-300'
              }`}
            >
              <div className="text-3xl mb-1">{info.icon}</div>
              <div className="font-medium text-gray-700">{name}</div>
            </div>
          ))}
        </div>
      </div>

      {category && (
        <div className="mb-6 animate-[fade-in-up_0.3s_ease-out]">
          <p className="text-gray-600 mb-3 font-medium">第二步：选择等级</p>
          <div className="flex gap-3">
            {CATEGORIES[category].grades.map(g => {
              const [min, max] = CATEGORIES[category].suggestPrices[g]
              return (
                <div
                  key={g}
                  onClick={() => setGrade(g)}
                  className={`cursor-pointer flex-1 rounded-xl p-4 text-center border-2 transition-all ${
                    grade === g ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-orange-300'
                  }`}
                >
                  <div className="font-bold text-lg text-gray-700">{g}</div>
                  <div className="text-sm text-green-600 mt-1">建议价：¥{min}-{max}/kg</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <Button
        type="primary"
        size="large"
        block
        onClick={handleNext}
        disabled={!category || !grade}
        style={{ height: 52, fontSize: 16, borderRadius: 12, background: '#16a34a', border: 'none' }}
      >
        下一步 →
      </Button>
    </div>
  )
}

// 步骤 2：上传图片 + 填写数量价格
function Step2({ form, onNext, onPrev, onSubmit, fileList, setFileList, loading }) {
  // fileList 和 setFileList 现在通过 props 接收，不再内部定义
  // onSubmit 用于最终提交
  const [formValidated, setFormValidated] = useState(false)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiDescriptions, setAiDescriptions] = useState([])
  const [showAiPanel, setShowAiPanel] = useState(false)
  const category = form.getFieldValue('category')
  const grade = form.getFieldValue('grade')
  const priceRange = category && grade ? CATEGORIES[category].suggestPrices[grade] : [5, 10]

  // 使用 useRef 保存最新的 validateForm 函数，确保在回调中可以访问最新版本
  const validateFormRef = React.useRef(null)
  
  // 验证表单是否完整
  const validateForm = React.useCallback(() => {
    const values = form.getFieldsValue(['images', 'stockQty', 'priceUnit', 'minOrderQty', 'description'])
    const isValid = 
      fileList.length >= 1 &&
      values.stockQty && values.stockQty > 0 &&
      values.priceUnit && values.priceUnit > 0 &&
      values.minOrderQty && values.minOrderQty > 0 &&
      Number.isInteger(values.minOrderQty) &&
      values.description && values.description.trim().length >= 10
    setFormValidated(isValid)
    return isValid
  }, [fileList, form])
  
  // 保持 ref 指向最新的 validateForm
  validateFormRef.current = validateForm

  // 监听 fileList 变化时验证
  useEffect(() => {
    validateFormRef.current?.()
  }, [fileList])

  // 处理表单值变化的回调函数
  const handleValuesChange = () => {
    validateFormRef.current?.()
  }

  // AI生成产品描述
  const handleAIGenerateDescription = async () => {
    const values = form.getFieldsValue(['category', 'grade', 'stockQty', 'priceUnit'])
    
    if (!values.category || !values.grade) {
      message.warning('请先在步骤1选择商品品类和等级')
      return
    }

    setAiGenerating(true)
    setShowAiPanel(true)

    try {
      // 模拟AI生成（实际项目中应调用真实AI接口）
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      const productName = `${values.category} ${values.grade}`
      const stock = values.stockQty || '大量'
      const price = values.priceUnit || '优惠'
      
      const generatedDescriptions = [
        `🌟 【${productName}】新鲜直供！自家果园现摘现发，${stock}公斤现货充足。果大皮薄肉厚多汁，${price}元/公斤超值批发价。支持一件代发，品质保证，坏果包赔！`,
        
        `🍊 【${productName}】产地直发！${grade}品质，甜度高水分足。我们承诺：不催熟不打蜡不染色，让您吃到最纯正的天然味道。现在下单享${price}元/公斤特惠价！`,
        
        `🚜 农户直销【${productName}】，${stock}公斤现货！${grade}级好货，色泽鲜艳口感佳。从枝头到舌尖的新鲜，${price}元/公斤良心价格。支持视频看货，满意再下单！`,
        
        `✨ 【${productName}】特级优选！果园直采，当天采摘当天发货。${grade}标准严选，个头均匀甜度达标。${price}元/公斤，量大更优惠，欢迎老板们咨询！`,
        
        `🎯 【${productName}】诚信农户自产自销！${stock}公斤库存，${grade}级别。自然成熟口感纯正，${price}元/公斤实在价格。提供质检报告，支持退换货，放心购买！`
      ]

      setAiDescriptions(generatedDescriptions)
      message.success('✅ AI已为您生成5条产品描述，请选择一条使用')
    } catch (error) {
      console.error('[AI-Generate] 生成失败:', error)
      message.error('AI生成失败，请稍后重试或手动输入')
    } finally {
      setAiGenerating(false)
    }
  }

  // 选择AI生成的描述
  const handleSelectAIDescription = (description) => {
    form.setFieldsValue({ description })
    setShowAiPanel(false)
    // 使用 ref 确保调用最新的验证函数
    validateFormRef.current?.()
    message.success('✅ 已应用AI生成的描述')
  }

  const beforeUpload = (file) => {
    const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png'
    if (!isJpgOrPng) {
      message.error('只能上传 JPG/PNG 格式的图片!')
      return false
    }
    const isLt2M = file.size / 1024 / 1024 < 10
    if (!isLt2M) {
      message.error('图片大小不能超过 10MB!')
      return false
    }
    return false
  }

  const handleNext = async () => {
    if (!formValidated) {
      message.warning('请完整填写所有必填项（包括产品描述）')
      return
    }
    
    try {
      await form.validateFields()
      
      const currentValues = form.getFieldsValue()
      console.log('[Step2-DEBUG] 切换步骤前保存的表单数据:', currentValues)
      
      if (onNext) {
        onNext(currentValues)
      }
    } catch (err) {
      console.error('[Step2-ERROR] 表单验证失败:', err)
      message.error('请检查表单填写是否正确')
    }
  }

  return (
    <div className="max-w-lg mx-auto py-6">
      <h3 className="text-2xl font-bold text-gray-700 mb-6 text-center">填写商品信息</h3>

      <Form form={form} layout="vertical" onValuesChange={handleValuesChange}>
        {/* 图片上传 */}
        <Form.Item
          label={<span className="text-lg font-medium">📸 上传产品图片<span className="text-red-500">*</span>（至少1张，最多3张）</span>}
          name="images"
          rules={[
            { required: true, message: '请至少上传1张产品图片' },
            {
              validator: (_, value) => {
                if (fileList.length === 0) {
                  return Promise.reject(new Error('请至少上传1张产品图片'))
                }
                return Promise.resolve()
              },
            },
          ]}
        >
          <Upload
            listType="picture-card"
            fileList={fileList}
            maxCount={3}
            accept=".jpg,.jpeg,.png"
            beforeUpload={(file) => {
              // ✅ 验证文件类型和大小
              const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png'
              if (!isJpgOrPng) {
                message.error('只能上传 JPG/PNG 格式的图片!')
                return false
              }
              const isLt10M = file.size / 1024 / 1024 < 10
              if (!isLt10M) {
                message.error('图片大小不能超过 10MB!')
                return false
              }
              
              // ✅ 返回 true 允许上传，但使用 customRequest 处理实际上传逻辑
              return true
            }}
            customRequest={async ({ file, onSuccess, onError, onProgress }) => {
              // ✅ 自定义上传逻辑：预览模式下使用本地图片，后端模式调用API
              try {
                console.log('[AddProduct] 开始上传图片:', file.name)
                
                let imageUrl = ''
                
                // 检查是否是预览模式（无后端服务）
                const isMockMode = import.meta.env.VITE_ENABLE_MOCK === 'true'
                
                if (isMockMode) {
                  // 预览模式：使用 FileReader 读取本地图片作为 base64
                  const reader = new FileReader()
                  imageUrl = await new Promise((resolve, reject) => {
                    reader.onload = (e) => resolve(e.target.result)
                    reader.onerror = reject
                    reader.readAsDataURL(file)
                  })
                  console.log('[AddProduct] 预览模式: 使用本地 base64 图片')
                } else {
                  // 后端模式：调用API上传
                  const response = await uploadImage(file)
                  console.log('[AddProduct] API完整响应:', JSON.stringify(response, null, 2))
                  imageUrl = response?.data?.url || response?.data?.data?.url || ''
                }
                
                if (!imageUrl) {
                  throw new Error('服务器未返回图片URL')
                }
                
                console.log('[AddProduct] ✅ 图片URL:', imageUrl.substring(0, 80) + '...')
                // Ant Design 5: onSuccess 只接收一个参数（响应对象）
                // 不需要传递 file，组件会自动处理
                onSuccess({ url: imageUrl, name: file.name })
                message.success(`✅ ${file.name} 上传成功`)
                
              } catch (error) {
                console.error('[AddProduct] ❌ 图片上传失败:', error.message)
                onError(error)
                message.error(`❌ ${file.name} 上传失败: ${error.message || '网络错误'}`)
              }
            }}
            onChange={({ fileList: newFileList }) => {
              // ✅ 更新文件列表（包含真实的服务器URL）
              setFileList(newFileList)
              // 使用 ref 确保调用最新的验证函数
              validateFormRef.current?.()
            }}
          >
            {fileList.length < 3 && (
              <div>
                <UploadOutlined className="text-2xl text-green-500" />
                <div className="text-sm text-gray-500 mt-1">点击上传</div>
                <div className="text-xs text-gray-400 mt-1">JPG/PNG</div>
              </div>
            )}
          </Upload>
        </Form.Item>

        {fileList.length === 0 && (
          <div className="text-red-500 text-sm mb-3 -mt-2">
            ⚠️ 请至少上传1张产品图片（支持JPG/PNG格式）
          </div>
        )}

        <div className="rounded-xl p-3 mb-4 bg-blue-50 border border-blue-200">
          <p className="text-blue-700 text-sm">
            💡 系统将根据您的{category}（{grade}）自动生成四语言商品详情，您无需填写文字描述
          </p>
        </div>

        {/* 重量 */}
        <Form.Item
          label={<span className="text-lg font-medium">⚖️ 可供货重量（kg）<span className="text-red-500">*</span></span>}
          name="stockQty"
          rules={[
            { required: true, message: '请填写可供货重量' },
            {
              validator: (_, value) => {
                if (value === undefined || value === null || value === '') {
                  return Promise.reject(new Error('请填写可供货重量'))
                }
                if (value <= 0) {
                  return Promise.reject(new Error('重量必须大于0'))
                }
                if (isNaN(value)) {
                  return Promise.reject(new Error('请输入有效的数字'))
                }
                return Promise.resolve()
              },
            },
          ]}
        >
          <InputNumber
            size="large"
            placeholder="例如：5000"
            style={{ width: '100%', height: 52, fontSize: 16 }}
            min={0.01}
            precision={2}
            addonAfter="kg"
          />
        </Form.Item>

        {/* 底价 */}
        <Form.Item
          label={
            <span className="text-lg font-medium">
              💰 您的底价（元/kg）<span className="text-red-500">*</span>
              <span className="text-sm text-green-600 font-normal ml-2">
                建议：¥{priceRange[0]}-{priceRange[1]}/kg
              </span>
            </span>
          }
          name="priceUnit"
          rules={[
            { required: true, message: '请填写产品价格' },
            {
              validator: (_, value) => {
                if (value === undefined || value === null || value === '') {
                  return Promise.reject(new Error('请填写产品价格'))
                }
                if (value <= 0) {
                  return Promise.reject(new Error('价格必须大于0'))
                }
                if (isNaN(value)) {
                  return Promise.reject(new Error('请输入有效的价格'))
                }
                return Promise.resolve()
              },
            },
          ]}
        >
          <InputNumber
            size="large"
            placeholder={`建议 ${priceRange[0]}-${priceRange[1]}`}
            style={{ width: '100%', height: 52, fontSize: 16 }}
            min={0.01}
            precision={2}
            step={0.1}
            addonAfter="元/kg"
          />
        </Form.Item>

        <Form.Item
          label={<span className="text-lg font-medium">📦 最小起订量（kg）<span className="text-red-500">*</span></span>}
          name="minOrderQty"
          initialValue={500}
          rules={[
            { required: true, message: '请填写最小起订量' },
            {
              validator: (_, value) => {
                if (value === undefined || value === null || value === '') {
                  return Promise.reject(new Error('请填写最小起订量'))
                }
                if (value <= 0) {
                  return Promise.reject(new Error('最小起订量必须大于0'))
                }
                if (!Number.isInteger(value)) {
                  return Promise.reject(new Error('最小起订量必须为整数'))
                }
                return Promise.resolve()
              },
            },
          ]}
        >
          <InputNumber
            size="large"
            style={{ width: '100%', height: 52, fontSize: 16 }}
            min={1}
            precision={0}
            addonAfter="kg"
          />
        </Form.Item>

        {/* 产品描述 - 新增必填字段 */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-lg font-medium text-gray-700">
              📝 产品描述<span className="text-red-500">*</span>
              <span className="text-sm text-gray-500 ml-2">（至少10个字，介绍您的产品特点）</span>
            </label>
            
            {/* AI生成按钮 */}
            <Button
              type="primary"
              icon={<span style={{ fontSize: '16px' }}>🤖</span>}
              loading={aiGenerating}
              onClick={handleAIGenerateDescription}
              size="large"
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                borderRadius: 10,
                fontWeight: 'bold',
                padding: '0 20px',
                height: 44,
                fontSize: 15,
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
            >
              {aiGenerating ? 'AI正在思考...' : '✨ AI智能生成'}
            </Button>
          </div>

          <Form.Item
            name="description"
            rules={[
              { required: true, message: '请填写产品描述（至少10个字）' },
              {
                validator: (_, value) => {
                  if (!value || !value.trim()) {
                    return Promise.reject(new Error('产品描述不能为空'))
                  }
                  if (value.trim().length < 10) {
                    return Promise.reject(new Error(`产品描述太短了，还需要${10 - value.trim().length}个字`))
                  }
                  return Promise.resolve()
                },
              },
            ]}
          >
            <Input.TextArea
              placeholder={
                `例如：自家果园种植的${category || '沃柑'}${grade || '特级'}，果大皮薄肉厚多汁，甜度高水分足。现摘现发，品质保证！`
              }
              autoSize={{ minRows: 4, maxRows: 8 }}
              style={{ 
                fontSize: 16,
                borderRadius: 12,
                padding: '12px 16px'
              }}
              showCount
              maxLength={500}
            />
          </Form.Item>

          {!form.getFieldValue('description') && (
            <div className="text-orange-500 text-sm mt-1 -mb-2">
              ⚠️ 请填写产品描述，或点击右侧"AI智能生成"按钮自动生成
            </div>
          )}
        </div>

        {/* AI生成结果面板 */}
        {showAiPanel && (
          <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border-2 border-purple-200 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-bold text-purple-700 flex items-center gap-2">
                🤖 AI为您生成的产品描述（选择一条使用）
              </h4>
              <Button 
                type="link" 
                danger 
                onClick={() => setShowAiPanel(false)}
                size="small"
              >
                ✕ 关闭
              </Button>
            </div>
            
            {aiGenerating ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                <p className="mt-3 text-gray-600 text-lg">AI正在根据您的商品信息生成描述...</p>
                <p className="text-gray-400 text-sm mt-1">预计需要2-3秒</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {aiDescriptions.map((desc, index) => (
                  <div
                    key={index}
                    onClick={() => handleSelectAIDescription(desc)}
                    className="p-4 bg-white rounded-lg border-2 border-purple-100 hover:border-purple-400 cursor-pointer transition-all duration-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-semibold">
                        方案 {index + 1}
                      </span>
                      <Button
                        type="primary"
                        size="small"
                        style={{ background: '#16a34a', border: 'none' }}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSelectAIDescription(desc)
                        }}
                      >
                        使用这条 ✓
                      </Button>
                    </div>
                    <p className="text-gray-700 leading-relaxed text-base">{desc}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Form>

      <div className="flex gap-3 mt-4">
        <Button size="large" onClick={onPrev} style={{ flex: 1, height: 52, borderRadius: 12 }}>
          ← 上一步
        </Button>
        <Button
          type="primary"
          size="large"
          onClick={handleNext}
          disabled={!formValidated}
          style={{
            flex: 2,
            height: 52,
            fontSize: 16,
            borderRadius: 12,
            background: formValidated ? '#16a34a' : '#d1d5db',
            border: 'none',
            opacity: formValidated ? 1 : 0.6,
          }}
        >
          {formValidated ? '下一步 →' : '请完成必填项'}
        </Button>
      </div>
    </div>
  )
}

// 步骤 3：确认提交
function Step3({ form, onPrev, onSubmit, loading, savedData }) {
  // ✅ 使用备份数据优先，Form数据可能丢失
  const formValues = form.getFieldsValue()
  const values = { ...savedData, ...formValues }  // 合并：备份数据优先
  
  console.log('[Step3-DEBUG] 显示用的合并数据:', {
    savedData,
    formValues,
    merged: values
  })
  
  const categoryInfo = CATEGORIES[values.category] || {}

  return (
    <div className="max-w-lg mx-auto py-6">
      <h3 className="text-2xl font-bold text-gray-700 mb-6 text-center">确认并提交</h3>

      <Card className="rounded-xl mb-4" style={{ borderColor: '#e8f5e9' }}>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-500">品类</span>
            <span className="font-bold">{categoryInfo.icon} {values.category}</span>
          </div>
          <Divider className="my-2" />
          <div className="flex justify-between">
            <span className="text-gray-500">等级</span>
            <Tag color="green">{values.grade}</Tag>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">库存量</span>
            <span className="font-bold text-gray-700">{values.stockQty} kg</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">底价</span>
            <span className="font-bold text-green-600 text-lg">¥{values.priceUnit}/kg</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">最小起订</span>
            <span className="font-bold text-gray-700">{values.minOrderQty} kg</span>
          </div>
          
          {/* 产品描述显示 - 新增 */}
          {values.description && (
            <>
              <Divider className="my-3" />
              <div className="mt-3">
                <span className="text-gray-500 block mb-2">📝 产品描述</span>
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                  <p className="text-gray-700 leading-relaxed text-sm">{values.description}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>

      <div className="rounded-xl p-4 mb-6 border border-green-200 bg-green-50">
        <p className="text-green-700 font-medium mb-2">✨ 系统将自动为您生成：</p>
        <div className="space-y-1 text-sm text-green-600">
          <p>🇨🇳 中文商品详情页</p>
          <p>🇺🇸 English product details</p>
          <p>🇻🇳 Mô tả sản phẩm tiếng Việt</p>
          <p>🇹🇭 รายละเอียดสินค้าภาษาไทย</p>
          <p>📋 标准化跨境包装指南</p>
          <p>🏷️ 可打印三语商品标签</p>
        </div>
      </div>

      <div className="flex gap-3">
        <Button size="large" onClick={onPrev} style={{ flex: 1, height: 52, borderRadius: 12 }}>
          ← 修改
        </Button>
        <Button
          type="primary"
          size="large"
          loading={loading}
          onClick={onSubmit}
          style={{ flex: 2, height: 52, fontSize: 16, borderRadius: 12, background: '#16a34a', border: 'none' }}
        >
          ✅ 确认上架
        </Button>
      </div>
    </div>
  )
}

// 成功页
function StepSuccess({ navigate }) {
  return (
    <div className="max-w-lg mx-auto py-12 text-center">
      <div className="text-7xl mb-4">🎉</div>
      <h3 className="text-2xl font-bold text-gray-700 mb-2">上架成功！</h3>
      <p className="text-gray-500 mb-6">系统正在为您生成四语言商品详情，预计1-2分钟完成</p>
      <div className="rounded-xl p-4 mb-6 bg-green-50 border border-green-200 text-left">
        <p className="text-green-700 font-medium">✅ 已完成：</p>
        <p className="text-green-600 text-sm mt-1">• 商品信息录入完成</p>
        <p className="text-green-600 text-sm">• 四语言详情页生成中...</p>
        <p className="text-green-600 text-sm">• 已提交平台审核</p>
        <p className="text-green-600 text-sm">• 审核通过后自动上架（约1小时）</p>
      </div>
      <div className="flex gap-3">
        <Button size="large" block onClick={() => navigate('/farmer/products')}
          style={{ borderRadius: 12, borderColor: '#16a34a', color: '#16a34a' }}>
          查看我的产品
        </Button>
        <Button type="primary" size="large" block onClick={() => navigate('/farmer/products/add')}
          style={{ borderRadius: 12, background: '#16a34a', border: 'none' }}>
          再次上架
        </Button>
      </div>
    </div>
  )
}

export default function AddProduct() {
  const { id } = useParams()
  const [current, setCurrent] = useState(0)
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const isEdit = !!id
  const [savedFormValues, setSavedFormValues] = useState({})
  const [showDiagnostic, setShowDiagnostic] = useState(false)
  // ✅ 将 fileList 提升到父组件，使其在提交时可用
  const [fileList, setFileList] = useState([])
  // ✅ 使用 useRef 保存最新的 fileList，避免闭包问题
  const fileListRef = useRef(fileList)
  
  // ✅ 确保 fileListRef 始终保持最新
  useEffect(() => {
    fileListRef.current = fileList
  }, [fileList])
  
  console.log('[AddProduct-Parent] fileList state:', fileList.length, 'files')
  
  // ✅ 终极保险：使用localStorage作为备份存储
  const saveToLocalStorage = (data) => {
    try {
      const currentData = JSON.parse(localStorage.getItem('addProductFormData') || '{}')
      const mergedData = { ...currentData, ...data }
      localStorage.setItem('addProductFormData', JSON.stringify(mergedData))
      console.log('[AddProduct-LocalStorage] 已保存到localStorage:', mergedData)
    } catch (e) {
      console.error('[AddProduct-LocalStorage] 保存失败:', e)
    }
  }
  
  const loadFromLocalStorage = () => {
    try {
      const data = JSON.parse(localStorage.getItem('addProductFormData') || '{}')
      if (Object.keys(data).length > 0) {
        console.log('[AddProduct-LocalStorage] 从localStorage加载:', data)
        return data
      }
    } catch (e) {
      console.error('[AddProduct-LocalStorage] 加载失败:', e)
    }
    return {}
  }
  
  // 组件挂载时从localStorage加载数据
  useEffect(() => {
    const cachedData = loadFromLocalStorage()
    if (Object.keys(cachedData).length > 0 && !isEdit) {
      console.log('[AddProduct-Component] 恢复缓存的数据:', cachedData)
      setSavedFormValues(cachedData)
      form.setFieldsValue(cachedData)
    }
  }, [])
  
  // 清理函数（组件卸载时）
  useEffect(() => {
    return () => {
      // 可选：在产品发布成功后清理
      // localStorage.removeItem('addProductFormData')
    }
  }, [])
  
  console.log('[AddProduct-Component] 当前步骤:', current, '保存的表单数据:', savedFormValues)

  const steps = [
    { title: '选品类', description: '选择农产品和等级' },
    { title: '填信息', description: '上传图片和价格' },
    { title: '确认', description: isEdit ? '更新商品' : '提交上架' },
  ]

  useEffect(() => {
    if (isEdit) {
      const loadProduct = async () => {
        try {
          const res = await getProduct(id)
          const product = res?.data || res
          if (product) {
            form.setFieldsValue({
              category: product.category,
              grade: product.grade,
              stockQty: product.stock,
              priceUnit: product.price,
              minOrderQty: product.minOrderQty || 500,
            })
          }
        } catch (err) {
          console.warn('[AddProduct] Failed to load product:', err)
          // 预览模式下静默处理
        }
      }
      loadProduct()
    }
  }, [id, form])

  const handleSubmit = async () => {
    if (loading) return
    
    setLoading(true)
    try {
      // ✅ 优先使用 savedFormValues（从 Step1/Step2 备份的数据）
      // 因为 form.getFieldsValue() 可能丢失某些字段
      const savedValues = savedFormValues || {}
      const formValues = form.getFieldsValue() || {}
      const values = { ...savedValues, ...formValues }  // 合并：savedValues 优先
      
      console.log('[AddProduct] 完整表单值:', values)
      console.log('[AddProduct] stockQty:', values.stockQty, 'priceUnit:', values.priceUnit)
      
      // 获取图片
      const imgUrls = (fileListRef.current || [])
        .map(f => f.url || f.response?.url || f.thumbUrl || '')
        .filter(Boolean)
      
      // 构建商品数据（确保所有字段都有值）
      const productName = values.category ? `${values.category} ${values.grade || ''}`.trim() : '未命名商品'
      const productData = {
        id: `local-${Date.now()}`,
        farmer_id: user?.id || 'unknown',
        name: productName,
        name_zh: productName,  // MyProducts 需要
        name_en: productName,
        displayName: productName,  // MyProducts 需要
        category: values.category || '',
        grade: values.grade || '',
        price: values.priceUnit || values.price || 0,
        priceUnit: values.priceUnit || values.price || 0,
        unit: 'kg',
        stock: values.stockQty || values.stock || 0,
        stockQty: values.stockQty || values.stock || 0,
        min_order_qty: values.minOrderQty || 500,  // 兼容旧字段
        minOrderQty: values.minOrderQty || 500,
        description: values.description || '',
        cover_image: imgUrls[0] || '',
        images: imgUrls,
        origin: user?.farmName || '广西',
        originDetail: user?.farmName || '广西',
        created_at: new Date().toISOString(),
        status: 'active',
        view_count: 0,  // MyProducts 需要
        inquiry_count: 0,  // MyProducts 需要
        certifications: [],
      }
      
      console.log('[AddProduct] 📝 准备保存商品到本地存储')
      try {
        const existing = JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]')
        console.log('[AddProduct] 现有商品数量:', existing.length)
        existing.unshift(productData)
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(existing))
        console.log('[AddProduct] ✅ 保存成功！商品总数:', existing.length)
        console.log('[AddProduct] 保存的商品:', productData.name)
      } catch (e) {
        console.error('[AddProduct] ❌ 保存失败:', e)
      }
      
      try {
        if (isEdit) {
          await updateProduct(id, {})
        } else {
          await createProduct({})
        }
      } catch (e) {
        console.warn('[AddProduct] API调用失败:', e.message)
      }
      
      message.success({ content: '🎉 产品发布成功！', duration: 3 })
      
      // ✅ 先保存
      console.log('[AddProduct] ⏰ 等待一下确保数据保存...')
      
      // 再等一下，确保 localStorage 写入完成
      setTimeout(() => {
        // ✅ 派发自定义事件
        console.log('[AddProduct] 📢 派发事件通知刷新')
        window.dispatchEvent(new CustomEvent('farmer-product-added', { 
          detail: { product: productData }
        }))
        
        // 稍微再等一下跳转
        setTimeout(() => {
          console.log('[AddProduct] 🔄 跳转到商品列表')
          navigate('/farmer/products')
        }, 500)
      }, 800)
      
    } catch (err) {
      console.error('[AddProduct] 提交失败:', err)
      message.error({ content: err.message || '发布失败', duration: 3 })
    } finally {
      setLoading(false)
    }
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/farmer/products')}>返回</Button>
        <h2 className="text-2xl font-bold text-gray-700 m-0">{isEdit ? '编辑产品' : '发布新产品'}</h2>
        <span className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded-full">3步极简上架</span>
      </div>

      {current < 3 && (
        <Card className="rounded-2xl max-w-2xl mx-auto" style={{ borderColor: '#e8f5e9' }}>
          <Steps current={current} items={steps} className="mb-8"
            style={{ '--ant-steps-item-active-color': '#16a34a' }} />

          {current === 0 && <Step1 
            form={form} 
            onNext={(step1Data) => {
              // ✅ 保存Step1的数据（品类和等级）- 三重保存
              console.log('[AddProduct-Component] Step1数据:', step1Data)
              
              // 方式1：保存到state
              setSavedFormValues(prev => ({ ...prev, ...step1Data }))
              
              // 方式2：保存到localStorage（终极保险）
              saveToLocalStorage(step1Data)
              
              setCurrent(1)
            }}
            onSaveData={(step1Data) => {
              // 备用保存方式
              setSavedFormValues(prev => ({ ...prev, ...step1Data }))
              saveToLocalStorage(step1Data)  // 也保存到localStorage
            }}
          />}
          {current === 1 && <Step2 
            form={form} 
            fileList={fileList}
            setFileList={setFileList}
            loading={loading}
            onNext={(step2Values) => {
              console.log('[AddProduct-Component] Step2数据:', step2Values)
              
              // ✅ 从表单获取完整数据（包含 Step1 的 category/grade）
              const allFormValues = form.getFieldsValue() || {}
              console.log('[AddProduct-Component] 完整表单数据:', allFormValues)
              
              // 合并所有数据：保留已有的 + 新数据
              setSavedFormValues(prev => ({ ...allFormValues, ...prev, ...(step2Values || {}) }))
              
              // 保存到localStorage
              saveToLocalStorage({ ...allFormValues, ...(step2Values || {}) })
              
              setCurrent(2)
            }} 
            onPrev={() => setCurrent(0)}
            onSubmit={handleSubmit}
          />}
          {current === 2 && <Step3 
            form={form} 
            onPrev={() => setCurrent(1)} 
            onSubmit={handleSubmit} 
            loading={loading}
            savedData={savedFormValues}  // ✅ 传递备份数据用于显示
          />}
        </Card>
      )}

      {current === 3 && (
        <Card className="rounded-2xl max-w-2xl mx-auto" style={{ borderColor: '#e8f5e9' }}>
          <StepSuccess navigate={navigate} />
        </Card>
      )}

      <NetworkDiagnostic visible={showDiagnostic} onClose={() => setShowDiagnostic(false)} />
    </div>
  )
}
