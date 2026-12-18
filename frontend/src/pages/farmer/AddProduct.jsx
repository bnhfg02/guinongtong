import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Form, Input, InputNumber, Select, Upload, Spin, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { createProduct, getProduct, updateProduct } from '@/api/products'
import { uploadImage } from '@/api/upload'

const categories = {
  citrus: '柑橘',
  tropical: '热带水果',
  spice: '香料',
  tea: '茶叶',
  specialty: '特产',
  other: '其他',
}
const required = [{ required: true, message: '请填写此项' }]
const src = (url) =>
  url.startsWith('/') ? (import.meta.env.VITE_API_BASE || 'http://localhost:3001') + url : url

export default function AddProduct() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(id))
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(!id)
  useEffect(() => {
    let active = true
    if (id)
      getProduct(id)
        .then(({ data }) => {
          if (!active) return
          form.setFieldsValue({
            ...data,
            price: Number(data.price),
            stock: Number(data.stock),
            description: data.description_zh || data.description,
          })
          const urls = [data.cover_image, ...(data.images || []).map((x) => x.url || x)].filter(
            (x) => typeof x === 'string' && x,
          )
          setFiles(
            [...new Set(urls)].map((url, i) => ({
              uid: String(i),
              name: '商品图',
              status: 'done',
              url: src(url),
              raw: url,
            })),
          )
          setLoaded(true)
        })
        .catch(() => active && setError('无法读取商品，请返回列表重试'))
        .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id, form])

  async function save(values) {
    if (busy || !loaded) return
    if (files.some((f) => f.status !== 'done')) return setError('请等待图片上传完成，或移除失败的图片。')
    setBusy(true)
    setError('')
    try {
      const images = files.map((f) => f.raw || f.response?.url).filter(Boolean)
      const body = {
        ...values,
        description_zh: values.description,
        images,
        cover_image: images[0] || '',
        minOrderQty: values.min_order_qty,
      }
      const result = id ? await updateProduct(id, body) : await createProduct(body)
      if (!result.data?.id) throw new Error('未收到保存确认，请检查网络后重试')
      message.success(id ? '商品已更新' : '商品已发布')
      navigate('/farmer/products', { replace: true })
    } catch (e) {
      setError(e.message || '保存失败，请重试')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="gnt-editor">
      <Button type="link" onClick={() => navigate('/farmer/products')}>
        ← 我的商品
      </Button>
      <h2>{id ? '编辑商品' : '发布农产品'}</h2>
      {loading ? (
        <Spin />
      ) : (
        <Form
          form={form}
          layout="vertical"
          disabled={busy || !loaded}
          initialValues={{ unit: 'kg', min_order_qty: 1 }}
          onFinish={save}
        >
          <div className="gnt-fields">
            <Form.Item label="商品名称" name="name_zh" rules={[{ required: true, whitespace: true }]}>
              <Input maxLength={100} placeholder="例如 武鸣沃柑" />
            </Form.Item>
            <Form.Item label="品类" name="category" rules={required}>
              <Select options={Object.entries(categories).map(([value, label]) => ({ value, label }))} />
            </Form.Item>
            <Form.Item label="产地" name="origin" rules={required}>
              <Input maxLength={100} placeholder="广西南宁武鸣区" />
            </Form.Item>
            <Form.Item label="等级" name="grade">
              <Input maxLength={40} placeholder="例如 一级" />
            </Form.Item>
            <Form.Item label="单价（元）" name="price" rules={required}>
              <InputNumber min={0.01} max={999999.99} precision={2} />
            </Form.Item>
            <Form.Item label="计量单位" name="unit" rules={required}>
              <Select options={['kg', '斤', '吨', '箱'].map((value) => ({ value }))} />
            </Form.Item>
            <Form.Item label="可供数量" name="stock" rules={required}>
              <InputNumber min={1} max={10000000} precision={0} />
            </Form.Item>
            <Form.Item
              label="起订量"
              name="min_order_qty"
              dependencies={['stock']}
              rules={[
                ...required,
                {
                  validator: (_, v) =>
                    v > form.getFieldValue('stock')
                      ? Promise.reject(new Error('不能超过可供数量'))
                      : Promise.resolve(),
                },
              ]}
            >
              <InputNumber min={1} precision={0} />
            </Form.Item>
          </div>
          <Form.Item
            label="商品说明"
            name="description"
            rules={[{ required: true, min: 10, whitespace: true, message: '请填写至少 10 个字' }]}
          >
            <Input.TextArea rows={3} maxLength={2000} placeholder="介绍成熟度、包装方式、供货时间等" />
          </Form.Item>
          <Form.Item label="商品图片（最多 3 张，首张用作封面）">
            <Upload
              listType="picture-card"
              accept="image/jpeg,image/png"
              fileList={files}
              maxCount={3}
              onChange={({ fileList }) => setFiles(fileList)}
              customRequest={async ({ file, onSuccess, onError }) => {
                try {
                  const { data } = await uploadImage(file)
                  onSuccess(data)
                } catch (e) {
                  onError(e)
                }
              }}
            >
              {files.length < 3 && (
                <span>
                  <PlusOutlined /> 添加
                </span>
              )}
            </Upload>
          </Form.Item>
          {error && <Alert type="error" title={error} showIcon />}
          <Button type="primary" htmlType="submit" loading={busy} size="large">
            {id ? '保存修改' : '确认发布'}
          </Button>
        </Form>
      )}
    </section>
  )
}
