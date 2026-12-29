// শেয়ার পাতায় আয়াতের তিলাওয়াত। পাতায় কোনো কোড নেই, তাই ব্রাউজারের নিজের <audio>; কয়েক আয়াত এক ফাইলে জুড়ে আসে।
import { createHash } from 'node:crypto';
import { Bad } from './util.js';
import { chena, flat } from '../src/chena.js';
import { FOLDER } from '../src/qari.js';
const mark = k => createHash('sha256').update(k).digest('base64url').slice(0, 10); // k আগেই flat করা: দুবার flat করলে কিছু আয়াত বদলে যায়
export const ayaKey = ar => mark(flat(ar));
const QARI = 'husary', MOST = 20; let ix = null; // এক ফাইলে সর্বোচ্চ ২০ আয়াত
const three = n => String(n + 1).padStart(3, '0');
// লেখা ও উৎস থেকে অডিওর ঠিকানাগুলো; পুরোপুরি না মিললে খালি
export async function finder(env, origin) {
  ix ||= await env.ASSETS.fetch(new Request(origin + '/aya/chena.json')).then(r => r.ok ? r.json() : null).catch(() => null); if (!ix) return () => [];
  return (text, note) => { const runs = []; for (const [s, v] of chena(text, note, k => ix.k[mark(k)], s => ix.n[s])) { const r = runs.at(-1); if (r && r[0] === s && r[2] === v - 1 && v - r[1] < MOST) r[2] = v; else runs.push([s, v, v]); } return runs.map(([s, a, b]) => `/api/tilawat/${QARI}/${three(s)}${three(a)}-${three(b)}.mp3`); };
}
/* ---------- জোড়া ফাইল ---------- */
const RATE = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
// শুরুর-শেষের ID3 আর "এই ফাইল এত লম্বা" লেখা প্রথম ফ্রেম বাদ, নইলে ব্রাউজার ভাবে প্রথম আয়াতেই শেষ
export function bare(u) {
  let i = 0, n = u.length; while (u[i] === 73 && u[i + 1] === 68 && u[i + 2] === 51) i += 10 + ((u[i + 6] & 127) << 21 | (u[i + 7] & 127) << 14 | (u[i + 8] & 127) << 7 | u[i + 9] & 127); if (n > 128 && u[n - 128] === 84 && u[n - 127] === 65 && u[n - 126] === 71) n -= 128;
  if (u[i] === 255 && (u[i + 1] & 254) === 250) { const len = Math.floor(144000 * RATE[u[i + 2] >> 4] / HZ[u[i + 2] >> 2 & 3]) + (u[i + 2] >> 1 & 1), head = String.fromCharCode(...u.subarray(i + 4, i + 60)); if (len > 0 && /Xing|Info|VBRI/.test(head)) i += len; }
  return u.subarray(Math.min(i, n), n);
}
export const JOR = /^husary\/(\d{3})(\d{3})-(\d{3})\.mp3$/;
export async function jor(env, req, ctx, path) {
  const [, s, a, b] = JOR.exec(path).map(Number); if (s < 1 || s > 114 || a < 1 || b < a || b > 286 || b - a >= MOST) throw new Bad('none', 404);
  const key = new Request(new URL(req.url).origin + '/api/tilawat/' + path), hit = await caches.default.match(key); let all;
  if (hit) all = new Uint8Array(await hit.arrayBuffer());
  else {
    const want = Array.from({ length: b - a + 1 }, (_, i) => [s, a + i]); if (a === 1 && s !== 1 && s !== 9) want.unshift([1, 1]); // সূরার শুরুতে বিসমিল্লাহ, অ্যাপের মতোই
    const parts = await Promise.all(want.map(async ([x, y]) => { let r; try { r = await fetch(`${env.TILAWAT_URL || 'https://everyayah.com/data'}/${FOLDER[QARI]}/${three(x - 1)}${three(y - 1)}.mp3`, { signal: AbortSignal.timeout(20000) }); } catch { throw new Bad('audio', 502); } if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') || '')) throw new Bad('audio', r.status === 404 ? 404 : 502); return bare(new Uint8Array(await r.arrayBuffer())); }));
    all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    ctx.waitUntil(caches.default.put(key, new Response(all.slice(), { headers: { 'content-type': 'audio/mpeg', 'content-length': String(all.length), 'cache-control': 'public, max-age=2592000' } })));
  }
  return cut(req, all);
}
// iPhone টুকরো টুকরো চায়, না পেলে বাজায় না; লম্বা রেকর্ডের মাঝখান থেকে বাজাতেও এটাই লাগে
function cut(req, all) {
  const H = { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=2592000', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' }, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || !m[1] && !m[2]) return new Response(all, { headers: { ...H, 'content-length': String(all.length) } });
  const from = m[1] ? +m[1] : Math.max(0, all.length - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], all.length - 1) : all.length - 1; if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${all.length}` } });
  return new Response(all.subarray(from, to + 1), { status: 206, headers: { ...H, 'content-length': String(to - from + 1), 'content-range': `bytes ${from}-${to}/${all.length}` } });
}
/* ---------- যিক্‌রের রেকর্ড: ফাইলটি যেমন ছিল তেমনই ---------- */
export async function zikrAwaz(env, req, name) {
  if (name !== 'hisn-027.mp3') throw new Bad('none', 404);
  const r = await env.ASSETS.fetch(new Request(new URL(req.url).origin + '/zikr-awaz/' + name)); if (!r.ok) throw new Bad('audio', 502);
  return cut(req, new Uint8Array(await r.arrayBuffer()));
}
