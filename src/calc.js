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
  try { const v = sum(); skip(); if (i < s.length || !ops || !Number.isFinite(v) || Math.abs(v) > 1e15) return null; return +v.toPrecision(15) === Math.round(v) ? Math.round(v) || 0 : +v.toFixed(Math.abs(v) < 1 ? 8 : 4); } catch { return null; }
}
// before: কার্সরের আগের লেখা, শেষে "="। ফেরত: বসানোর উত্তর বা ''
export function answer(before) {
  const m = /([0-9০-৯٠-٩۰-۹.,٫٬()+\-−–—*×xX÷/%٪ \u00a0]+)=$/.exec(before); if (!m) return '';
  let e = m[1], v = null; const gap = /[ \u00a0]$/.test(e) ? ' ' : ''; // আগের লেখার সংখ্যা ("১. ৫+৩=") বাদ দিয়ে দেখা
  for (;;) { v = calc(e); if (v !== null) break; const k = e.trimStart().search(/[ \u00a0]/); if (k < 0) return ''; e = e.trimStart().slice(k); }
  const set = SETS.find(x => x.includes([...e].findLast(c => ANY.test(c)))), p = plain(e);
  let t = String(v); if (/e/.test(t)) t = v.toFixed(8).replace(/0+$/, ''); if (/\d,\d/.test(p)) { const [a, b] = t.split('.'); t = a.replace(/\d+/, n => BigInt(n).toLocaleString(/\d,\d\d,/.test(p) ? 'en-IN' : 'en-US')) + (b ? '.' + b : ''); } // লাখের কমা থাকলে উত্তরেও লাখের কমা
  return gap + t.replace(/\d/g, d => set[d]);
}
export const OLD = /^[ \u00a0]?-?[0-9০-৯٠-٩۰-۹][0-9০-৯٠-٩۰-۹,]*(\.[0-9০-৯٠-٩۰-۹]+)?/; // "=" আবার লিখলে আগের উত্তর এটিতে মেলে, তার জায়গায় নতুনটি বসে
