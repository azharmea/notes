import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const csp = /Content-Security-Policy: (.*)/.exec(fs.readFileSync('static/_headers', 'utf8'))[1];
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join('public', path.normalize(p)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain', 'content-security-policy': csp }); r.end(fs.readFileSync(f)); }).listen(8123);
