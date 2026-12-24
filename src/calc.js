// নোটের ভেতরে হিসাব: "১২+৮=" লিখলেই উত্তর। বাংলা, আরবি ও ইংরেজি সংখ্যা; + - × ÷ % ও বন্ধনী।
// eval নেই; নিজের ছোট হিসাবযন্ত্র, তাই অক্ষর যা-ই আসুক শুধু অঙ্কই হয়।
const SETS = ['0123456789', '০১২৩৪৫৬৭৮৯', '٠١٢٣٤٥٦٧٨٩', '۰۱۲۳۴۵۶۷۸۹'], ANY = /[0-9০-৯٠-٩۰-۹]/;
const plain = s => s.replace(/[০-৯٠-٩۰-۹]/g, c => SETS.map(x => x.indexOf(c)).find(i => i >= 0)).replace(/[−–—]/g, '-').replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/٫/g, '.').replace(/٬/g, ',').replace(/٪/g, '%');
const NUM = /^(\d{1,3}(,\d{2,3})*,\d{3}|\d+)?(\.\d+)?/;

export function calc(src) { // ফেরত: সংখ্যা, অথবা null (অঙ্ক না হলে, শূন্য দিয়ে ভাগে, বা সংখ্যা বেশি বড় হলে)
  const s = plain(src); let i = 0, ops = 0; const skip = () => { while (s[i] === ' ' || s[i] === '\u00a0') i++; }, no = () => { throw 0; };
  const atom = () => { // {v, pct}
    skip(); if (s[i] === '-') { i++; const a = atom(); return { v: -a.v, pct: a.pct }; }
    let v; if (s[i] === '(') { i++; v = sum(); skip(); if (s[i++] !== ')') no(); } else { const m = NUM.exec(s.slice(i))[0]; if (!m) no(); i += m.length; v = +m.replace(/,/g, ''); }
    skip(); if (s[i] === '%') { i++; return { v, pct: true }; } return { v };
  };
  const mul = () => { let a = atom(); for (;;) { skip(); const o = s[i]; if (o !== '*' && o !== '/') return a; i++; ops++; const b = atom(), x = a.pct ? a.v / 100 : a.v, y = b.pct ? b.v / 100 : b.v; if (o === '/' && !y) no(); a = { v: o === '*' ? x * y : x / y }; } };
  const sum = () => { const f = mul(); let v = f.pct ? f.v / 100 : f.v; for (;;) { skip(); const o = s[i]; if (o !== '+' && o !== '-') return v; i++; ops++; const b = mul(), y = b.pct ? v * b.v / 100 : b.v; v = o === '+' ? v + y : v - y; } }; // ৫০০-১০% = ৪৫০, ক্যালকুলেটরের মতো
  try { const v = sum(); skip(); if (i < s.length || !ops || !Number.isFinite(v) || Math.abs(v) > 1e15) return null; return tidy(v); } catch { return null; }
}
const setOf = e => SETS.find(x => x.includes([...e].findLast(c => ANY.test(c))));
const tidy = v => Math.abs(v - Math.round(v)) < 1e-9 * Math.max(1, Math.abs(v)) ? Math.round(v) || 0 : +v.toFixed(Math.abs(v) < 1 ? 8 : 4);
// উত্তর সেই সংখ্যাতেই, যাতে লেখা হয়েছে; লাখের কমা থাকলে উত্তরেও লাখের কমা
function show(v, set, like) {
  let t = String(v); if (/e/.test(t)) t = v.toFixed(8).replace(/0+$/, '');
  if (/\d,\d/.test(like)) { const [a, b] = t.split('.'); t = a.replace(/\d+/, n => BigInt(n).toLocaleString(/\d,\d\d,/.test(like) ? 'en-IN' : 'en-US')) + (b ? '.' + b : ''); }
  return t.replace(/\d/g, d => set[d]);
}
// before: কার্সরের আগের লেখা, শেষে "="। ফেরত: বসানোর উত্তর বা ''
export function answer(before) {
  const line = before.slice(before.lastIndexOf('\n') + 1), m = /([0-9০-৯٠-٩۰-۹.,٫٬()+\-−–—*×xX÷/%٪ \u00a0]+)=$/.exec(line); if (!m) return '';
  let e = m[1], v = null; const gap = /[ \u00a0]$/.test(e) ? ' ' : '', pre = line.slice(0, m.index).trimEnd();
  if (pre && !pre.endsWith('=')) e = e.replace(/^[\s\u00a0\-−–—+*/.,]+(?=[0-9০-৯٠-٩۰-۹(])/, ''); // "আজহার - ১+২": নামের পরের ড্যাশ বিয়োগ নয়
  e = e.replace(/^[ \u00a0]*[-−–—][ \u00a0]+/, ''); // "- ৫+৩": লাইনের শুরুর ড্যাশ তালিকার চিহ্ন
  for (;;) { v = calc(e); if (v !== null) break; const k = e.trimStart().search(/[ \u00a0]/); if (k < 0) return ''; e = e.trimStart().slice(k).replace(/^[ \u00a0]*[-−–—][ \u00a0]+/, ''); } // আগের সংখ্যা ("১. ৫+৩=") বাদ দিয়ে দেখা
  return gap + show(v, setOf(e), plain(e));
}

/* ---------- মোট= : উপরের প্রতি লাইনের শেষ সংখ্যার যোগফল ---------- */
const WORD = '(?:total|sum|মোট|মােট|টোটাল|সর্বমোট|সর্বমােট|المجموع|مجموع|الإجمالي|الاجمالي|إجمالي|اجمالي)', GRAND = /^\s*(?:grand\s|সর্ব)/i;
const HEAD = new RegExp(`^\\s*(?:grand\\s+)?${WORD}(?![\\p{L}\\p{M}])(?:[ \\u00a0]+[^\\s\\d=০-৯٠-٩۰-۹]+){0,3}[ \\u00a0]*[:-]?[ \\u00a0]*=`, 'iu');
export const isTotal = line => HEAD.test(line) && line.trimEnd().endsWith('=') && line.indexOf('=') === line.trimEnd().length - 1;
// লাইনের শেষ সংখ্যা; তারিখ, সময়, আয়াত নম্বর (২:২৫৫), ফোন নম্বর ও "১." ক্রমিক বাদ
export function lastNumber(line) {
  let s = plain(line).trim(); if (s.endsWith('=')) s += plain(answer(line.trim()) || '');
  s = s.replace(/^\d+[.)](?!\d)/, m => ' '.repeat(m.length));
  const all = [...s.matchAll(/\d[\d,:/.]*\d|\d/g)], m = all.at(-1); if (!m) return null;
  const x = m[0], before = s.slice(0, m.index); if (/:/.test(x) || /^\d+\/\d+\/\d+$/.test(x) || /\d-$/.test(before) && /\d{1,2}-\d{1,2}-\d{4}$/.test(s) || /^0\d{8,}$/.test(x) || /\+$/.test(before) && x.length > 9) return null;
  const raw = /\//.test(x) ? x.split('/').at(-1) : x, n = NUM.exec(raw)?.[0]; if (!n || n !== raw) return null;
  return { v: +n.replace(/,/g, '') * (/(^|=)\s*-$/.test(before) ? -1 : 1), raw: n, set: setOf(line) }; // বিয়োগ শুধু "=-৫০" বা লাইনের শুরুর "-৫০"; "চাল -৫০" মানে চাল ৫০
}
// lines: উপরের লাইনগুলো, উপর থেকে নিচে; null মানে সেখানে নতুন ভাগ (শিরোনাম)
export function total(line, lines) {
  const grand = GRAND.test(line), got = [];
  for (const l of [...lines].reverse()) { if (l === null || !grand && HEAD.test(l)) break; if (HEAD.test(l)) continue; const n = lastNumber(l); if (n) got.push(n); }
  if (!got.length) return ''; const v = got.reduce((a, n) => a + n.v, 0); if (Math.abs(v) > 1e15) return '';
  return (/[ \u00a0]=$/.test(line) ? ' ' : '') + show(tidy(v), got[0].set, got.map(n => n.raw).find(r => /\d,\d\d,/.test(r)) || got.map(n => n.raw).find(r => r.includes(',')) || '');
}
export const OLD = /^[ \u00a0]?-?[0-9০-৯٠-٩۰-۹][0-9০-৯٠-٩۰-۹,]*(\.[0-9০-৯٠-٩۰-۹]+)?/; // "=" আবার লিখলে আগের উত্তর এটিতে মেলে, তার জায়গায় নতুনটি বসে
