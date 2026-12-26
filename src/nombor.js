// নোটের স্থায়ী নম্বর: নোট ১, নোট ২…। নোটের ভেতরে নয়, আলাদা এক তালিকায় (kv 'nos') থাকে, তাই নম্বর বসলে কোনো নোট "বদলেছে" ধরা হয় না।
// নিয়ম: তৈরির ক্রমে নতুন নোট পায় সবচেয়ে বড়টির পরেরটি। মোছা নোটের নম্বর আর কেউ পায় না।
import * as db from './db.js';
let M = { top: 0, ids: {} };
const whole = v => Number.isInteger(v) && v > 0 && v < 1e7;
export function clean(x) { const ids = {}; let top = whole(x?.top) ? x.top : 0; for (const [k, v] of Object.entries(x?.ids && typeof x.ids === 'object' ? x.ids : {})) if (/^[\w-]{1,64}$/.test(k) && whole(v)) { ids[k] = v; if (v > top) top = v; } return { top, ids }; }
// সার্ভারের তালিকাই চূড়ান্ত: সেখানে থাকা নম্বর কখনো বদলায় না। এখানকার বাড়তি নোটের নম্বর মিলে গেলে সেটি নতুন নম্বর নেয়
export function merge(mine, theirs) {
  const a = clean(mine), o = clean(theirs), used = new Set(Object.values(o.ids)); const extra = Object.entries(a.ids).filter(([k]) => !(k in o.ids)).sort((x, y) => x[1] - y[1]);
  o.top = Math.max(o.top, a.top); for (const [k, v] of extra) { const n = used.has(v) ? ++o.top : v; o.ids[k] = n; used.add(n); } return o;
}
export const same = (a, b) => { a = clean(a); b = clean(b); const k = Object.keys(a.ids); return a.top === b.top && k.length === Object.keys(b.ids).length && k.every(x => a.ids[x] === b.ids[x]); };
export const no = id => M.ids[id] || 0;
export const load = async () => { M = clean(await db.get('kv', 'nos')); };
export const reset = () => { M = { top: 0, ids: {} }; };
const full = n => !n.mold && !n.deleted && (n.enc || n.title || n.text || n.assets?.length || Date.now() - n.created > 36e5) && !(n.id === 'welcome' && n.rev <= 1); // এইমাত্র খোলা খালি পাতা (বন্ধ করলে মুছে যায়), নমুনা ও ট্র্যাশের নোট নম্বর পায় না
export async function fill(notes) {
  const want = notes.filter(n => full(n) && !M.ids[n.id]).sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : 1)); if (!want.length) return false;
  await db.edit('kv', 'nos', cur => { const m = clean(cur); let hit = false; for (const n of want) if (!m.ids[n.id]) { m.ids[n.id] = ++m.top; hit = true; } M = m; return hit ? { ...m, rev: (cur?.rev || 0) + 1 } : undefined; });
  return true;
}
// খোঁজার ঘরে "নোট ১২", "note 12", "১২", "#12"
export function asked(q) {
  const s = q.replace(/[০-৯]/g, c => c.charCodeAt(0) - 0x9e6).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).trim();
  const m = /^(?:(?:নোট|নোত|note|ملاحظة|الملاحظة)\s*)?(?:(?:নং|নম্বর|নাম্বার|no\.?|number|رقم)\s*)?[#:]?\s*(\d{1,7})$/i.exec(s); return m ? +m[1] : 0;
}
