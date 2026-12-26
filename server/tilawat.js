// তিলাওয়াত: everyayah.com-এর অডিও আমাদের ঠিকানা দিয়ে যায়, যাতে CSP শক্ত থাকে আর ব্যবহারকারীর ঠিকানা বাইরে না যায়।
// স্থায়ী কপি রাখা হয় না; Cloudflare-এর সাময়িক ক্যাশ আর শ্রোতার নিজের ডিভাইস, এই দুই জায়গায় থাকে।
import { Bad } from './util.js';
import { FOLDER as Q } from '../src/qari.js';
// একটি শব্দের আওয়াজ: Quran Foundation (quran.com)। তাদের শর্তে কপি এক সপ্তাহের বেশি রাখা যায় না, তাই ক্যাশ ৬ দিন
export async function shobdo(env, req, ctx, path) {
  const [, s, v, w] = /^(\d{3})(\d{3})(\d{3})\.mp3$/.exec(path) || []; if (!s || +s < 1 || +s > 114 || +v < 1 || +v > 286 || +w < 1 || +w > 130) throw new Bad('none', 404);
  return pass(req, ctx, 'shobdo/' + path, `${env.SHOBDO_URL || 'https://audio.qurancdn.com/wbw'}/${s}_${v}_${w}.mp3`, 'public, max-age=518400');
}
export async function tilawat(env, req, ctx, path) {
  const [, who, s, v] = /^([a-z]+)\/(\d{3})(\d{3})\.mp3$/.exec(path) || []; if (!Object.hasOwn(Q, who) || +s < 1 || +s > 114 || +v < 1 || +v > 286) throw new Bad('none', 404);
  return pass(req, ctx, 'tilawat/' + path, `${env.TILAWAT_URL || 'https://everyayah.com/data'}/${Q[who]}/${s}${v}.mp3`, 'public, max-age=31536000, immutable');
}
async function pass(req, ctx, path, from, keep) {
  const key = new Request(new URL(req.url).origin + '/api/' + path), hit = await caches.default.match(key); if (hit) return hit;
  let r; try { r = await fetch(from, { signal: AbortSignal.timeout(20000) }); } catch { throw new Bad('audio', 502); }
  if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') || '')) throw new Bad(r.status === 404 ? 'none' : 'audio', r.status === 404 ? 404 : 502);
  const out = new Response(r.body, { headers: { 'content-type': 'audio/mpeg', 'cache-control': keep, 'x-content-type-options': 'nosniff', ...(r.headers.get('content-length') && { 'content-length': r.headers.get('content-length') }) } });
  ctx.waitUntil(caches.default.put(key, out.clone())); return out;
}
