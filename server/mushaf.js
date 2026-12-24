// মুসহাফের পাতার ফন্ট: npm-এর অপরিবর্তনীয় ভার্সন থেকে (jsDelivr), শুধু সাময়িক ক্যাশ; আমাদের কাছে স্থায়ী কপি নেই।
// স্বত্ব: King Fahd Glorious Qur'an Printing Complex। বিক্রি বা পেইড সুবিধা হিসেবে দেওয়া যাবে না।
// ভার্সন বদলাবেন না: শব্দের ক্রম static/mushaf-1.json-এর সাথে বাঁধা।
import { Bad } from './util.js';
const B = 'https://cdn.jsdelivr.net/npm/', A = '@tlawat/mushaf-fonts-qpc-v4@1.20260912.0/fonts/p', X = { 161: 'quran-qcf4@1.1.0/fonts-woff2/QCF4_Hafs_13_W.woff2', 351: 'quran-qcf4@1.1.0/fonts-woff2/QCF4_Hafs_27_W.woff2' };
export async function mushaf(env, req, ctx, path) {
  const p = +(/^([1-9]\d{0,2})\.woff2$/.exec(path)?.[1] || 0); if (!p || p > 604) throw new Bad('none', 404);
  const key = new Request(new URL(req.url).origin + '/api/mushaf/' + path), hit = await caches.default.match(key); if (hit) return hit;
  let r; try { r = await fetch((env.MUSHAF_URL || B) + (X[p] || A + p + '.woff2'), { signal: AbortSignal.timeout(20000) }); } catch { throw new Bad('audio', 502); }
  if (!r.ok) throw new Bad('audio', 502);
  const out = new Response(r.body, { headers: { 'content-type': 'font/woff2', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } }); ctx.waitUntil(caches.default.put(key, out.clone())); return out;
}
