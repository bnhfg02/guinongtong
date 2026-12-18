// Run locally against a disposable DB on a local MySQL instance only.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const mysql = require('mysql2/promise')
const root = path.resolve(__dirname, '..')
require('dotenv').config({ path: path.join(root, '.env') })
const name = 'gnt_test_' + randomUUID().replaceAll('-', '')
Object.assign(process.env, {
  DB_NAME: name,
  DB_HOST: '127.0.0.1',
  JWT_SECRET: randomUUID(),
  ARK_API_KEY: '',
  ARK_MODEL_ID: '',
})
async function main() {
  const db = await mysql.createConnection({
    host: '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    multipleStatements: true,
  })
  let server,
    pool,
    created = false,
    failed = 0,
    total = 0
  try {
    const ddl = fs.readFileSync(path.join(root, 'sql/init.sql'), 'utf8')
    assert.match(ddl, /CREATE DATABASE `guinongtong`/)
    await db.query('CREATE DATABASE ' + name + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
    created = true
    await db.query('USE ' + name + ';' + ddl.split('USE `guinongtong`;')[1])
    const app = require('../app')
    pool = require('../config/database').pool
    server = app.listen(0, '127.0.0.1')
    await require('node:events').once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port
    const tokens = {}
    async function call(role, route, body, method = body ? 'POST' : 'GET', ok = [200, 201]) {
      const headers = {}
      if (tokens[role]) headers.Authorization = 'Bearer ' + tokens[role]
      if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(body)
      }
      const r = await fetch(base + '/api/' + route, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(6000),
      })
      const j = await r.json()
      total++
      if (!ok.includes(r.status)) {
        failed++
        console.error('FAIL', role, method, route, r.status, j.message)
      }
      return j.data || {}
    }
    for (const [r, username] of Object.entries({ b: 'buyer_vietnam', f: 'farmer_wuming', a: 'admin' })) {
      const data = await call('', 'auth/login', { username, password: 'password' })
      assert.equal(data.user.role, { b: 'buyer', f: 'farmer', a: 'admin' }[r])
      tokens[r] = data.token
    }
    await call('', 'auth/register', {
      username: 'qa_demo',
      password: randomUUID(),
      role: 'buyer',
      nickname: '测试',
    })
    await call('b', 'auth/profile', { nickname: '测试采购商' }, 'PUT')
    for (const route of [
      'auth/profile',
      'products',
      'products/p-citrus-001',
      'products/p-citrus-001/trace',
      'orders',
      'orders/order-001',
      'logistics/order-001',
      'logistics/trace/p-citrus-001',
      'logistics/trace/p-citrus-001/qr',
      'certification',
      'certification?status=approved',
      'certification/cert-001',
      'market/products',
      'market/stats',
      'market/categories',
      'procurement',
      'procurement/req-001',
      'ai/history',
      'analytics/overview',
      'analytics/price-trend',
      'analytics/trade-flow',
      'analytics/demand-heatmap',
    ])
      await call('b', route)
    assert.equal((await call('a', 'certification/cert-001')).expiry_date, '2026-03-01')
    await call('a', 'orders')
    await call('f', 'market/refresh', {})
    for (const r of ['chat/stream', 'material-gen', 'price-suggest', 'translate'])
      await call('b', 'ai/' + r, {}, 'POST', [400, 503])
    for (const r of ['chat/stream', 'material-gen', 'price-suggest', 'translate']) {
      await call(
        'b',
        'ai/' + r,
        {
          messages: [{ role: 'user', content: '你好' }],
          productName: '沃柑',
          text: '沃柑',
          targetMarket: 'VN',
        },
        'POST',
        [503],
      )
    }
    const { client } = require('../config/ai')
    const original = client.chat.completions.create
    process.env.ARK_API_KEY = 'local-fixture'
    process.env.ARK_MODEL_ID = 'local-fixture'
    try {
      client.chat.completions.create = async (opts) => {
        if (opts.stream)
          return [
            { choices: [{ delta: { content: '沃柑' } }] },
            { choices: [{ delta: { content: '价格' } }] },
          ]
        return { choices: [{ message: { content: JSON.stringify({ description: '测试文案' }) } }] }
      }
      const stream = await fetch(base + '/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '测试' }] }),
      })
      assert.match(stream.headers.get('content-type'), /text\/event-stream/)
      assert.match(await stream.text(), /沃柑[\s\S]*价格[\s\S]*\[DONE\]/)
      total++
      const material = await call('b', 'ai/material-gen', {
        productId: 'p-citrus-001',
        targetLang: 'zh',
      })
      assert.equal(material.description, '测试文案')
    } finally {
      client.chat.completions.create = original
      process.env.ARK_API_KEY = ''
      process.env.ARK_MODEL_ID = ''
    }
    const item = await call('f', 'products', {
      name_zh: '测试沃柑',
      category: 'citrus',
      description: '测试用广西新鲜有机沃柑，产自武鸣',
      price: 8,
      stock: 600,
      minOrderQty: 5,
    })
    assert.ok(item.id)
    const product_id = item.id
    await call('f', 'products/' + product_id, { price: 9 }, 'PUT')
    const cert = await call('f', 'certification', { product_id, cert_type: 'GAP', issuer: '演示' })
    const audit = 'certification/' + cert.id + '/status'
    await call('f', audit, { status: 'approved' }, 'PATCH', [403])
    await call('a', audit, { status: 'approved' }, 'PATCH')
    await call('a', audit, { status: 'rejected' }, 'PATCH', [409])
    assert.ok((await call('b', 'products/' + product_id)).certifications.includes('GAP'))
    const inquiry = await call('b', 'inquiries', { product_id, quantity: 10, message: '询价' })
    await call('f', 'inquiries')
    await call('f', 'inquiries/unread-count')
    if (inquiry.id) await call('f', 'inquiries/' + inquiry.id + '/reply', { reply: '有货' })
    const chat = await call('b', 'chat', { buyer_id: 'u-buyer-001', farmer_id: 'u-farmer-001' })
    if (chat.id) {
      await call('b', 'chat/' + chat.id + '/message', { content: '你好' })
      await call('f', 'chat/list')
      await call('f', 'chat/unread-count')
      await call('f', 'chat/' + chat.id + '/messages')
      await call('f', 'chat/' + chat.id + '/read', {})
    }
    const req = await call('b', 'procurement', {
      product_name: '沃柑',
      category: 'citrus',
      quantity: 20,
      target_price: 8,
      destination_country: 'VN',
      deadline: '2030-12-30',
    })
    if (req.id)
      await call('f', 'procurement/' + req.id + '/match', { offer_price: 8, offer_quantity: 20 })
    for (const field of ['image', 'images']) {
      const form = new FormData()
      for (let n = 0; n < (field === 'images' ? 2 : 1); n++)
        form.append(
          field,
          new Blob([fs.readFileSync(path.join(root, '../docs/trace.png'))], { type: 'image/png' }),
          'sample.png',
        )
      const x = await call('f', 'upload/' + field, form)
      if (field === 'images') assert.equal(x.successCount, 2)
      for (const file of x.images || [x])
        if (file.filename) {
          const r = await fetch(base + file.url)
          assert.equal(r.status, 200)
          await r.arrayBuffer()
          await call('f', 'upload/image/' + file.filename, undefined, 'DELETE')
        }
    }
    const buy = (quantity, ok) =>
      call('b', 'orders', { product_id, quantity, destination_country: 'VN' }, 'POST', ok)
    const change = (id, status, ok) =>
      call(
        ['delivered', 'completed', 'cancelled'].includes(status) ? 'b' : 'f',
        'orders/' + id + '/status',
        { status },
        'PATCH',
        ok,
      )
    const order = await buy(10)
    if (order.id)
      for (const s of ['confirmed', 'processing', 'shipped', 'delivered', 'completed'])
        await change(order.id, s)
    const second = await buy(20)
    if (second.id) {
      await change(second.id, 'cancelled')
      await change(second.id, 'cancelled', [400, 409])
    }
    const readStock = async () => Number((await call('b', 'products/' + product_id)).stock)
    assert.equal(await readStock(), 590)
    await buy(1, [400])
    const attempts = await Promise.all([buy(500, [201, 400]), buy(500, [201, 400])])
    assert.equal(await readStock(), 90)
    await call('f', 'products/' + product_id, undefined, 'DELETE')
    console.log('RESULT', total, 'requests', failed, 'failures')
    assert.equal(failed, 0)
    assert.equal(attempts.filter((x) => x.id).length, 1)
  } finally {
    server?.close()
    await pool?.end()
    if (created) await db.query('DROP DATABASE ' + name)
    await db.end()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
