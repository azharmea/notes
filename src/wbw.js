// শব্দে শব্দে বাংলা অর্থ (Quran Foundation)। একবার নামলে ডিভাইসে থাকে, সপ্তাহে একবার নিজে মিলিয়ে নেয়।
import * as Q from './quran.js';
const URL_ = '/api/wbw', AT = 'ilm-wbw-at', WEEK = 6 * 864e5; let D = null, job = null;
const when = () => { try { return +localStorage.getItem(AT) || 0; } catch { return 0; } }, mark = () => { try { localStorage.setItem(AT, Date.now()); } catch {} };
const box = async () => { try { return await caches.open('ilm-wbw'); } catch { return null; } };
async function net(v) { const r = await fetch(URL_ + (v ? '?v=' + v : '')); if (!r.ok) throw new Error('wbw'); const x = await r.json(), c = await box(); if (x.gone) { D = null; await c?.delete(URL_); throw new Error('gone'); } if (x.s) { if (x.s.length !== 114) throw new Error('wbw'); D = x; await c?.put(URL_, new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })); } mark(); }
export const load = () => job ??= (async () => {
  if (!D) { const m = await (await box())?.match(URL_); if (m) D = await m.json(); }
  if (!D) await net(); else if (Date.now() - when() > WEEK) net(D.v).catch(() => {});
})().finally(() => { job = null; });
export const use = d => { D = d; };
// আমাদের লেখায় যা এক শব্দ, তাদের কাছে দুই (PAIR); আর তাদের যা এক, আমাদের দুই (JOIN)। চাবি সূরা*১০০০+আয়াত (০ থেকে), মান শব্দের ক্রম
const PAIR = { 14006: 0, 26019: 3, 35021: 0, 36163: 0, 40046: 24 }, JOIN = { 1180: 2, 7005: 3, 12036: 7, 36129: 2 };
// আয়াতের i-তম শব্দ (۞ বাদে, ০ থেকে) তাদের কততম: আওয়াজের ফাইলের নম্বর, ১ থেকে
export function files(s, v, i) { const k = s * 1000 + v, p = PAIR[k], j = JOIN[k]; if (p != null) return i === p ? [i + 1, i + 2] : [i + (i > p ? 2 : 1)]; return [i + (j != null && i > j ? 0 : 1)]; }
// [{ t আরবি, b বাংলা, i আমাদের প্রথম শব্দের ক্রম, n কয় শব্দ }]; না মিললে null, ভুল অর্থ কখনো নয়
export function words(s, v) {
  const A = Q.verse(s, v).ar.replace(/۞\s*/, '').trim().split(/\s+/), B = D?.s[s]?.[v]; if (!B) return null; const key = s * 1000 + v, out = []; let j = 0;
  for (let i = 0; i < A.length;) { const two = JOIN[key] === i ? 2 : 1, pair = PAIR[key] === i ? 2 : 1; out.push({ t: A.slice(i, i + two).join(' '), b: B.slice(j, j + pair).join(' '), i, n: two }); i += two; j += pair; }
  return j === B.length ? out : null;
}
