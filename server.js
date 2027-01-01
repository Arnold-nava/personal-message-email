const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const STATS_FILE = process.env.STATS_FILE || path.join(__dirname, 'stats.json');
const PASSWORD = process.env.STATS_PASSWORD;
const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/photo.png': ['photo.png', 'image/png'] };

// Totals only: no IPs, cookies, user agents or timestamps are stored.
const stats = fs.existsSync(STATS_FILE)
  ? JSON.parse(fs.readFileSync(STATS_FILE, 'utf8'))
  : { clicks: 0, visits: 0, activeSeconds: 0 };

// shortcut: one process and a local file, switch to a database if the host has no persistent disk
function add(key, amount) {
  stats[key] += amount;
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats));
}

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const optedOut = req.headers['sec-gpc'] === '1' || req.headers.dnt === '1';
  const reply = (status, body = '', headers = {}) => {
    res.writeHead(status, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', ...headers });
    res.end(body);
  };

  if (req.method === 'GET' && url === '/read') {
    if (!optedOut) add('clicks', 1);
    return reply(302, '', { Location: '/' });
  }

  // shortcut: counts can be faked by anyone with the link, add rate limiting if that matters
  if (req.method === 'POST' && url === '/event') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 200) req.destroy(); });
    req.on('end', () => {
      let event;
      try { event = JSON.parse(body); } catch { return reply(400); }
      const seconds = event?.seconds;
      const validTime = Number.isInteger(seconds) && seconds > 0 && seconds <= 86400;
      if (event?.visit !== true && !validTime) return reply(400);
      if (!optedOut) event.visit === true ? add('visits', 1) : add('activeSeconds', seconds);
      reply(204);
    });
    return;
  }

  if (req.method === 'GET' && url === '/stats' && PASSWORD) {
    const given = Buffer.from((req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
    if (given.slice(given.indexOf(':') + 1) !== PASSWORD)
      return reply(401, 'Password required', { 'WWW-Authenticate': 'Basic realm="Stats"' });
    return reply(200, JSON.stringify(stats, null, 2), { 'Content-Type': 'application/json' });
  }

  if (req.method === 'GET' && FILES[url]) {
    const [file, type] = FILES[url];
    return reply(200, fs.readFileSync(path.join(__dirname, 'public', file)), { 'Content-Type': type });
  }
  reply(404, 'Not found');
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`http://localhost:${port}`));
}
module.exports = server;
