// তিলাওয়াত: everyayah.com-এর অডিও আমাদের ঠিকানা দিয়ে যায়, যাতে CSP শক্ত থাকে আর ব্যবহারকারীর ঠিকানা বাইরে না যায়।
// স্থায়ী কপি রাখা হয় না; Cloudflare-এর সাময়িক ক্যাশ আর শ্রোতার নিজের ডিভাইস, এই দুই জায়গায় থাকে।
import { Bad } from './util.js';
const Q = { husary: 'Husary_128kbps', minshawi: 'Minshawy_Murattal_128kbps', afasy: 'Alafasy_128kbps', sudais: 'Abdurrahmaan_As-Sudais_64kbps', basit: 'Abdul_Basit_Murattal_64kbps' };
export async function tilawat(env, req, ctx, path) {
  const [, who, s, v] = /^([a-z]+)\/(\d{3})(\d{3})\.mp3$/.exec(path) || []; if (!Object.hasOwn(Q, who) || +s < 1 || +s > 114 || +v < 1 || +v > 286) throw new Bad('none', 404);
  const key = new Request(new URL(req.url).origin + '/api/tilawat/' + path), hit = await caches.default.match(key); if (hit) return hit;
  let r; try { r = await fetch(`${env.TILAWAT_URL || 'https://everyayah.com/data'}/${Q[who]}/${s}${v}.mp3`, { signal: AbortSignal.timeout(20000) }); } catch { throw new Bad('audio', 502); }
  if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') || '')) throw new Bad(r.status === 404 ? 'none' : 'audio', r.status === 404 ? 404 : 502);
  const out = new Response(r.body, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', ...(r.headers.get('content-length') && { 'content-length': r.headers.get('content-length') }) } });
  ctx.waitUntil(caches.default.put(key, out.clone())); return out;
}
