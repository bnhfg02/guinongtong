const assert = require('node:assert/strict');

const base = process.env.GNT_URL || 'http://127.0.0.1:3001';

async function request(path, options = {}, status = 200) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(8000), ...options });
  assert.equal(response.status, status, path + ' HTTP ' + response.status);
  const json = await response.json();
  console.log('OK', response.status, path);
  return json.data ?? json;
}

async function run() {
  assert.equal((await request('/health')).status, 'ok');
  const first = await request('/api/products?pageNum=1&pageSize=2');
  assert.equal(first.list.length, 2);
  const id = first.list[0].id;
  assert.equal((await request('/api/products/' + id)).id, id);
  const filtered = await request('/api/products?lang=en&keyword=Orah');
  assert.ok(filtered.list.some(item => item.name.includes('Orah')));
  const trace = await request('/api/products/p-citrus-001/trace');
  assert.ok(trace.traces.length > 0);
  const timeline = await request('/api/logistics/trace/p-citrus-001');
  assert.equal(timeline.traces.length, trace.traces.length);
  await request('/api/market/products', {}, 401);
  const login = await request('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'buyer_vietnam', password: 'password' })
  });
  assert.equal(login.user.role, 'buyer');
  const headers = { Authorization: 'Bearer ' + login.token };
  const market = await request('/api/market/products?keyword=Orah&lang=en', { headers });
  assert.ok(market.list[0].displayDescription);
  await request('/api/products', { method: 'POST', headers }, 403);
  console.log('Demo checks passed');
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
