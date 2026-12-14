const test = require('node:test');
const assert = require('node:assert');
const app = require('../server');

let server, base;
test.before(() => new Promise(r => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); }));
test.after(() => server.close());

test('GET /health returns ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).status, 'ok');
});

test('home page renders title', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /Cats vs Dogs/);
});

test('voting increments the count', async () => {
  await fetch(`${base}/vote/cat`, { method: 'POST', redirect: 'manual' });
  const votes = await (await fetch(`${base}/api/votes`)).json();
  assert.strictEqual(votes.cat, 1);
});

test('unknown animal is rejected', async () => {
  const res = await fetch(`${base}/vote/bird`, { method: 'POST' });
  assert.strictEqual(res.status, 400);
});

test('/metrics exposes prometheus metrics', async () => {
  const text = await (await fetch(`${base}/metrics`)).text();
  assert.match(text, /http_requests_total/);
});

test('home page shows total votes and leader', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /Total votes: \d+ \| Leader:/);
});
