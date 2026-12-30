// হিসাবের নিয়ম: অ্যাপ, সিঙ্ক আর বাইরের পাতা একই ফাইল ধরে গোনে, তাই অঙ্ক কখনো আলাদা হয় না।
// প্রতিষ্ঠান: {k:'o', name, del, made, mu, lines:{}}। মানুষের খাতায় org = প্রতিষ্ঠানের পরিচয় ('' = ব্যক্তিগত), ty = 'c' কাস্টমার, 's' সাপ্লায়ার, '' পার্সন, tu = এ দুটি কখন বদলেছে।
// tu আলাদা, কারণ পুরনো অ্যাপ এগুলো চেনে না: সেখান থেকে নাম বদলালেও প্রতিষ্ঠান ও ধরন মোছে না (keep, merge)। প্রতিষ্ঠানের দিনের খাতা: d-২০২৬-১২-<পরিচয়>
// টাকা সবসময় পয়সায় (পূর্ণ সংখ্যা)। মানুষের খাতায় d=1 দিলাম (আমি পাব), d=-1 পেলাম। দিনের খাতায় d=1 আয়, d=-1 খরচ।
// খাতা: {k:'p'|'d', name, tel, cur, note, due, del, made, mu, lines:{id:{d,a,n,day,at,u,e,c,cur} | {x:1,u}}}; মোছা লেখার চিহ্ন (x) থাকে, নইলে অন্য ফোন থেকে ফিরে আসত
import { dmy } from './tarikh.js';
// কাগজ: f:[{i পরিচয়, t ধরন, n নাম, s মাপ}], fu = কখন বদলেছে। fu আলাদা, কারণ পুরনো অ্যাপ f চেনে না, ফেলে দেয় (place-এর মতোই)
export const FMAX = 6, FTYPE = /^(image\/(jpeg|png|webp|gif)|application\/pdf)$/;
export const MAX = 1e13, CURS = ['৳', 'SR', '₹', 'Rs', '$', '€', '£', 'AED', 'RM', 'QR', 'KD', 'OMR', 'BD', 'S$'];
export const OUT = ['food', 'bazar', 'jatra', 'rent', 'bill', 'med', 'family', 'edu', 'sadaqa', 'oth'], INN = ['salary', 'biz', 'gift', 'oth'];
const ID = /^(?!__proto__$)[\w-]{1,64}$/, s = (v, n) => typeof v === 'string' ? v.normalize('NFC').trim().slice(0, n) : '', ts = v => Number.isSafeInteger(v) && v > 0 && v < 1e14 ? v : 0;
export const okDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && d >= '1950-01-01' && d < '2200' && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
export const okId = v => typeof v === 'string' && ID.test(v);
const bills = l => ts(l?.fu) && !l.x ? { f: (Array.isArray(l.f) ? l.f : []).filter(x => x && okId(x.i) && FTYPE.test(x.t)).slice(0, FMAX).map(x => ({ i: x.i, t: x.t, n: s(x.n, 120), s: ts(x.s) })), fu: l.fu } : {};
const line = (l, k) => {
  if (!l || typeof l !== 'object' || !ts(l.u)) return null; if (l.x) return { x: 1, u: l.u };
  if (l.d !== 1 && l.d !== -1 || !Number.isSafeInteger(l.a) || l.a <= 0 || l.a > MAX || !okDay(l.day)) return null;
  return { d: l.d, a: l.a, n: s(l.n, 500), day: l.day, at: ts(l.at) || l.u, u: l.u, ...(ts(l.e) && { e: l.e }), ...(k === 'd' && { c: s(l.c, 12), cur: s(l.cur, 6) || '৳' }), ...bills(l) };
};
const place = b => ts(b.tu) ? { org: okId(b.org) ? b.org : '', ty: b.ty === 'c' || b.ty === 's' ? b.ty : '', tu: b.tu } : {};
// পুরনো অ্যাপ থেকে আসা খাতায় প্রতিষ্ঠান ও ধরন না থাকলে সার্ভার আগেরটাই রাখে
export function keep(now, was) {
  if (!now?.lines || !was?.lines || now.k !== was.k) return now; let out = now;
  if (now.k === 'p' && !ts(now.tu) && ts(was.tu)) out = { ...now, ...place(was) };
  for (const [i, l] of Object.entries(was.lines)) { const n = now.lines[i]; if (n && !n.x && !ts(n.fu) && ts(l?.fu) && !l.x) { if (out.lines === now.lines) out = { ...out, lines: { ...now.lines } }; out.lines[i] = { ...n, ...bills(l) }; } }
  return out;
}
// বাইরে থেকে আসা খাতা (সার্ভার, ব্যাকআপ) যাচাই; ক্রম সবসময় এক, তাই লেখা মিলিয়ে সমান কি না বোঝা যায়
export function clean(b) {
  if (!b || typeof b !== 'object' || !['p', 'd', 'o'].includes(b.k) || !b.lines || typeof b.lines !== 'object') return null;
  const lines = Object.fromEntries(Object.keys(b.lines).filter(okId).sort().map(i => [i, line(b.lines[i], b.k)]).filter(x => x[1]));
  if (b.k === 'o') return { k: 'o', name: s(b.name, 60) || '?', del: ts(b.del), made: ts(b.made), mu: ts(b.mu), lines: {} };
  return b.k === 'd' ? { k: 'd', lines } : { k: 'p', name: s(b.name, 80) || '?', tel: s(b.tel, 30), cur: s(b.cur, 6) || '৳', note: s(b.note, 300), due: okDay(b.due) ? b.due : '', del: ts(b.del), made: ts(b.made), mu: ts(b.mu), ...place(b), lines };
}
const later = (a, b, k) => !a ? b : !b ? a : a[k] !== b[k] ? (a[k] > b[k] ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
const meld = (a, b) => { if (!a || !b) return a || b; const bare = ({ f, fu, ...x }) => x, m = later(bare(a), bare(b), 'u'), P = bills(a), Q = bills(b); return m.x ? m : { ...m, ...(!P.fu ? Q : !Q.fu ? P : later(P, Q, 'fu')) }; };
// দুই ফোনের খাতা মেলানো: প্রতিটি লেনদেনের নতুনটি থাকে, কোনোটি চাপা পড়ে না। যে ফোনেই মেলানো হোক ফল এক
export function merge(a, b) {
  a = clean(a); b = clean(b); if (!a || !b) return a || b; const lines = {}; for (const i of new Set([...Object.keys(a.lines), ...Object.keys(b.lines)])) lines[i] = meld(a.lines[i], b.lines[i]);
  const head = ({ lines, org, ty, tu, ...m }) => m, P = place(a), Q = place(b), spot = !P.tu ? Q : !Q.tu ? P : later(P, Q, 'tu');
  if (a.k !== b.k) return JSON.stringify(a) >= JSON.stringify(b) ? a : b; return clean({ ...(a.k === 'd' ? a : later(head(a), head(b), 'mu')), ...(a.k === 'p' && spot), lines });
}
export const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));
export const list = b => Object.entries(b.lines).filter(([, l]) => !l.x).map(([id, l]) => ({ id, ...l })).sort((x, y) => x.day < y.day ? -1 : x.day > y.day ? 1 : x.at - y.at || (x.id < y.id ? -1 : 1));
export const balance = b => Object.values(b.lines).reduce((t, l) => l.x ? t : t + l.d * l.a, 0);
// প্রতিটি লেখার পরে কত দাঁড়াল
export const running = b => { let r = 0; return list(b).map(l => ({ ...l, run: r += l.d * l.a })); };
const LOC = { bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' };
export const money = (lang, v, cur) => cur + ' ' + new Intl.NumberFormat(LOC[lang], { minimumFractionDigits: v % 100 ? 2 : 0 }).format(Math.abs(v) / 100);
export const dayText = (lang, d, o = {}) => dmy(lang, d, { wk: !!o.weekday }), monText = (lang, d) => new Intl.DateTimeFormat(LOC[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(d));
// "২০০+৫০" লেখাও চলে
export function parse(v) { let t = 0; for (const p of String(v).split('+')) { const x = p.replace(/[০-৯]/g, c => c.charCodeAt(0) - 0x9e6).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).replace(/٫/g, '.').replace(/[,٬\s]/g, ''), m = /^(\d{1,11})(?:\.(\d{0,2}))?$/.exec(x); if (!m) return 0; t += +m[1] * 100 + +(m[2] || '').padEnd(2, '0'); } return t > 0 && t <= MAX ? t : 0; }
const CC = { '৳': '880', SR: '966', '₹': '91', Rs: '92', AED: '971', RM: '60', QR: '974', KD: '965', OMR: '968', BD: '973', 'S$': '65', '£': '44' };
export function phone(tel, cur) { const d = tel.replace(/[০-৯]/g, c => c.charCodeAt(0) - 0x9e6).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1); if (d.startsWith('00')) return d.slice(2); if (/^01\d{9}$/.test(d)) return '880' + d.slice(1); if (/^05\d{8}$/.test(d)) return (cur === 'AED' ? '971' : '966') + d.slice(1); return d.startsWith('0') && CC[cur] ? CC[cur] + d.slice(1) : d.length > 9 ? d : ''; }

/* ---------- "আমার হিসাব"-এর ব্যাকআপ (.azcb.json) ---------- */
const SYM = { BDT: '৳', SAR: 'SR', USD: '$', AED: 'AED', QAR: 'QR', KWD: 'KD', OMR: 'OMR', BHD: 'BD', MYR: 'RM', SGD: 'S$', INR: '₹', PKR: 'Rs', EUR: '€', GBP: '£' };
const cents = v => Math.round((typeof v === 'number' ? v : parseFloat(v)) * 100);
// ফেরত: {books:{id:খাতা}, lines, skipped, files}। পরিচয় (id) আগেরটাই থাকে, তাই একই ফাইল দুবার দিলেও দ্বিগুণ হয় না
export function fromAzcb(data, day = t => new Date(t).toISOString().slice(0, 10)) {
  if (data?.app !== 'azcb' || !Array.isArray(data.parties)) return null; const out = {}, sum = {}, when = ts(data.exportedAt) || Date.now(); let lines = 0, skipped = 0, files = 0;
  const cur = c => SYM[c] || s(c, 6) || '৳', idOf = v => { const x = 'az-' + String(v).replace(/[^\w-]/g, '_').slice(0, 58); return okId(x) ? x : null; };
  for (const p of data.parties) { const id = p?.id != null && idOf(p.id); if (!id) { skipped++; continue; } out[id] = { k: 'p', name: p.name || '?', tel: String(p.phone || ''), cur: cur(p.currency || data.book?.currency), note: p.note || '', due: p.dueAt ? day(+p.dueAt) : '', del: 0, made: ts(p.createdAt) || when, mu: when, lines: {} }; sum[id] = 0; }
  for (const x of Array.isArray(data.txns) ? data.txns : []) {
    const b = out[idOf(x?.partyId)], a = cents(x?.amount), id = x?.id != null && idOf(x.id); if (!b || !id || !(a > 0) || a > MAX || x.type !== 'gave' && x.type !== 'got') { skipped++; continue; } files += x.files?.length || 0;
    const at = ts(x.ts) || when, inv = Array.isArray(x.items) ? x.items.map(i => `${i.n} × ${i.q}`).join(', ') : '', n = [x.note, inv].filter(Boolean).join('\n'), d = x.type === 'gave' ? 1 : -1;
    if (!b.lines[id]) lines++; b.lines[id] = { d, a, n, day: day(at), at, u: when };
  }
  for (const id in out) out[id] = clean(out[id]); return { books: out, lines, skipped, files };
}
