// একটি শব্দের আওয়াজ, আর তিলাওয়াতের সময় কোন শব্দ চলছে তার হিসাব
import { TIMED } from './qari.js';
const D = new Map();
export const timed = q => TIMED.includes(q);
// প্রতি শব্দ শুরুর সময় (সেন্টিসেকেন্ড); না থাকলে null, তখন শুধু আয়াত রঙিন হয়
export async function times(q, s, v) {
  if (!timed(q)) return null; if (!D.has(q)) D.set(q, fetch(`/seg/${q}-1.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { D.delete(q); return null; }));
  const x = (await D.get(q))?.[s]?.[v]; if (!x) return null; let n = 0; return x.map(d => n += d);
}
const wa = new Audio(), DAY = 864e5, SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; let open = false, run = 0, end = null, url = '', swept = false;
export function hush() { run++; wa.pause(); end?.(); end = null; }
const three = n => String(n).padStart(3, '0');
async function blob(u) { // Quran Foundation-এর শর্ত: কপি এক সপ্তাহের বেশি নয়
  let c = null; const old = r => Date.now() - (+r.headers.get('x-at') || 0) > 6 * DAY;
  try { c = await caches.open('ilm-shobdo'); if (!swept) { swept = true; (async () => { const K = await c.keys(); for (const k of K) { const r = await c.match(k); if (r && (K.length > 1500 || old(r))) await c.delete(k); } })().catch(() => {}); } const m = await c.match(u); if (m && !old(m)) return await m.blob(); } catch {}
  const r = await fetch(u); if (!r.ok) throw new Error('audio'); const b = await r.blob(); if (!b.size) throw new Error('audio');
  try { await c?.put(u, new Response(b, { headers: { 'content-type': 'audio/mpeg', 'x-at': String(Date.now()) } })); } catch {} return b;
}
// F: ফাইলের নম্বর (আমাদের এক শব্দ কখনো তাদের দুই)। শেষ হলে true, মাঝপথে থামলে false
export async function say(s, v, F) {
  hush(); const me = run; if (!open) { open = true; wa.src = SILENT; wa.play().catch(() => {}); } // iPhone: চাপের ভেতরেই একবার চালু করতে হয়
  const B = await Promise.all(F.map(w => blob(`/api/shobdo/${three(s + 1)}${three(v + 1)}${three(w)}.mp3`))); if (me !== run) return false;
  for (const b of B) { if (url) URL.revokeObjectURL(url); wa.src = url = URL.createObjectURL(b); await new Promise((ok, no) => { end = ok; wa.onended = ok; wa.onerror = () => no(new Error('audio')); wa.play().catch(e => { if (e.name === 'NotAllowedError') no(e); }); }); if (me !== run) return false; }
  return true;
}
