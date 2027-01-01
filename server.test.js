const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const os = require('node:os');
process.env.STATS_FILE = path.join(os.tmpdir(), `letter-stats-${process.pid}.json`);
process.env.STATS_PASSWORD = 'test-only';
const server = require('./server');

test('counts totals, honours opt-out, protects stats', async t => {
  await new Promise(r => server.listen(0, r));
  t.after(() => { server.close(); require('node:fs').rmSync(process.env.STATS_FILE, { force: true }); });
  const base = `http://localhost:${server.address().port}`;
  const event = (body, headers) => fetch(base + '/event', { method: 'POST', body, headers }).then(r => r.status);

  const click = await fetch(base + '/read', { redirect: 'manual' });
  assert.equal(click.headers.get('location'), '/');
  await fetch(base + '/read', { redirect: 'manual', headers: { 'Sec-GPC': '1' } });
  assert.equal(await event('{"visit":true}'), 204);
  assert.equal(await event('{"visit":true}', { DNT: '1' }), 204);
  assert.equal(await event('{"seconds":12}'), 204);
  for (const bad of ['{"seconds":-5}', '{"seconds":"9"}', 'null', 'oops']) assert.equal(await event(bad), 400);

  assert.equal((await fetch(base + '/stats')).status, 401);
  const auth = { Authorization: 'Basic ' + Buffer.from('me:test-only').toString('base64') };
  assert.deepEqual(await (await fetch(base + '/stats', { headers: auth })).json(), { clicks: 1, visits: 1, activeSeconds: 12 });
});
