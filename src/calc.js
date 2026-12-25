// নোটের ভেতরে হিসাব: "১২+৮=" লিখলেই উত্তর। বাংলা, আরবি ও ইংরেজি সংখ্যা; + - × ÷ % ও বন্ধনী।
// eval নেই; নিজের ছোট হিসাবযন্ত্র, তাই অক্ষর যা-ই আসুক শুধু অঙ্কই হয়।
const SETS = ['0123456789', '০১২৩৪৫৬৭৮৯', '٠١٢٣٤٥٦٧٨٩', '۰۱۲۳۴۵۶۷۸۹'], ANY = /[0-9০-৯٠-٩۰-۹]/;
const digits = s => s.replace(/[০-৯٠-٩۰-۹]/g, c => SETS.map(x => x.indexOf(c)).find(i => i >= 0)).replace(/[−–—]/g, '-').replace(/٫/g, '.').replace(/٬/g, ',').replace(/\u00a0/g, ' '); // প্রতি অক্ষরের জায়গায় একটিই অক্ষর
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
const tidy = v => +v.toFixed(Math.abs(v) < 1 ? 8 : 4) || 0; // পয়সা কখনো হারায় না, আর ০.১+০.২-এর মতো যন্ত্রের খুঁতও থাকে না
// উত্তর সেই সংখ্যাতেই, যাতে লেখা হয়েছে; লাখের কমা থাকলে উত্তরেও লাখের কমা
function show(v, set, like) {
  let t = String(v); if (/e/.test(t)) t = v.toFixed(8).replace(/0+$/, '');
  if (/\d,\d/.test(like)) { const [a, b] = t.split('.'); t = a.replace(/\d+/, n => BigInt(n).toLocaleString(/\d,\d\d,/.test(like) ? 'en-IN' : 'en-US')) + (b ? '.' + b : ''); }
  return t.replace(/\d/g, d => set[d]);
}
const CUR = '(?:৳|\\$|€|£|/-|টাকা(?:র)?|taka|tk\\.?|bdt|রি(?:\u09df|\u09af\u09bc)াল|riyals?|sar|sr|ريال|ر\\.س\\.?|درهم|aed|ডলার|dollars?|usd)(?![\\p{L}\\p{M}])';
// before: কার্সরের আগের লেখা, শেষে "="। ফেরত: বসানোর উত্তর বা ''। নিয়ম: সন্দেহ থাকলে ভুল উত্তরের চেয়ে উত্তর না দেওয়া ভালো
export function answer(before) {
  const line = before.slice(before.lastIndexOf('\n') + 1), m = /([0-9০-৯٠-٩۰-۹.,٫٬()+\-−–—*×xX÷/%٪ \u00a0]+)=$/.exec(line); if (!m) return '';
  let e = m[1]; const gap = /[ \u00a0]$/.test(e) ? ' ' : '', head = line.slice(0, m.index), pre = digits(head).trimEnd();
  if (pre && !pre.endsWith('=')) {
    if (/\p{L}\p{M}*$/u.test(head)) e = e.replace(/^[xX]+(?=[ \u00a0])/, ''); // "max 5+3"
    if (/\d\s*:$/.test(pre)) return '';
    const op = plain(e).trimStart()[0];
    if ('+*/%'.includes(op) || op === '-' && new RegExp(`\\d\\s*${CUR}$`, 'iu').test(pre)) return ''; // "one+2+5=", "৫ টাকা-৩+১=": আগের সংখ্যাটি বাদ পড়ে যেত
    e = e.replace(/^[\s\u00a0\-−–—.,)]+/, ''); // "আজহার - ১+২": নামের পরের ড্যাশ বিয়োগ নয়
  } else if (!pre) e = e.replace(/^[ \u00a0]*[0-9০-৯٠-٩۰-۹]+[.)][ \u00a0]+/, '').replace(/^[ \u00a0]*[-−–—][ \u00a0]+/, ''); // "১. ৫+৩", "- ৫+৩": তালিকার চিহ্ন
  const v = calc(e); return v === null ? '' : gap + show(v, setOf(e), plain(e));
}
export const value = s => +digits(s).replace(/[, ]/g, '');
// লেখা উত্তর আর আসল উত্তর এক কি না; "৩.৩৩"-এর মতো নিজে ছোট করে লেখা চলে
export const same = (have, want) => { const h = digits(have).trim(), dec = (h.split('.')[1] || '').length; return Math.abs(value(have) - value(want)) <= (Number.isInteger(value(want)) ? 1e-9 : .5 * 10 ** -dec + 1e-9); };

/* ---------- মোট= : উপরের প্রতি লাইনের শেষ সংখ্যার যোগফল ---------- */
const WORD = '(?:total|sum|মোট|মােট|টোটাল|সর্বমোট|সর্বমােট|المجموع|مجموع|الإجمالي|الاجمالي|إجمالي|اجمالي)', GRAND = /^\s*(?:grand\s|সর্ব)/i;
const HEAD = new RegExp(`^\\s*(?:grand\\s+)?${WORD}(?![\\p{L}\\p{M}])(?:[ \\u00a0]+[^\\s\\d=০-৯٠-٩۰-۹]+){0,3}[ \\u00a0]*[:-]?[ \\u00a0]*=`, 'iu');
export const isHead = line => HEAD.test(line);
export const isTotal = line => !!kind(line) && line.trimEnd().endsWith('=') && line.indexOf('=') === line.trimEnd().length - 1;
const N = '(\\d[\\d,.]*\\d|\\d)', END = new RegExp(`(-?)${N}\\s*(?:${CUR})?(?:\\s*(?:মাত্র|only|فقط))?[\\s.।,;]*$`, 'iu'), MONEY = new RegExp(`(-?)${N}\\s*${CUR}`, 'giu');
const DATE = /\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}|\d+\s*:\s*\d+(?:\s*[-:]\s*\d+)*|\+?\d{11,}|(?<![\d.,])0\d{8,}/g; // তারিখ, সময়, আয়াত নম্বর, ফোন নম্বর
/* ---------- হাতে থাকল= / বাকি থাকল= : যোগ-বিয়োগ, আর সব মিলিয়ে …= : একই নামের লাইনগুলোর যোগ ---------- */
const NFC = s => s.normalize('NFC'), B = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', word = l => new RegExp(NFC(`${B}(?:${l})${E}`), 'iu'), start = l => new RegExp(NFC(`^\\s*(?:${l})${E}[ ]*[:-]?[ ]*=`), 'iu');
const HAND = start('হাতে (?:থাকল|থাকলো|আছে|রইল)|অবশিষ্ট|ব্যালেন্স|balance|cash in hand|in hand|left over|(?:المتبقي|الباقي) (?:في|معي)[\\p{L} ]*|الرصيد');
const DUE = start('বাকি (?:থাকল|থাকলো|রইল|রইলো|আছে)|balance due|still due|due|المتبقي|الباقي'), ALL = /^\s*(?:সব মিলিয়ে|সব মিলিয়ে|overall|مجمل)\s+([^=\d০-৯٠-٩۰-۹]*?)\s*[:-]?\s*=/iu;
const W = { // আগে যোগ, পরে বিয়োগ। দুই দিকের শব্দই থাকলে বা কোনোটিই না থাকলে ধরা হয় না, চিহ্ন দিয়ে জানানো হয়
  hand: [word('আয়|বিক্রি|জমা|পেলাম|পেয়েছি|জের|হাতে ছিল|বেতন|আদায়|ধার নিলাম|income|sales?|received|opening|brought forward|salary|الدخل|دخل|المبيعات|مبيعات|رصيد سابق|رصيد أول اليوم|راتب|المقبوض'), word('খরচ|খরচা|ব্যয়|ক্রয়|কেনা|দিলাম|দিয়েছি|পরিশোধ|ধার দিলাম|expenses?|spent|paid|purchases?|bought|المصروفات|مصروفات|المصروف|مصروف|المشتريات|مشتريات|المدفوع|مدفوع|دفعت')],
  due: [word('ক্রয়|বাকি|বিক্রি|আগের বাকি|পাওনা|purchases?|previous due|old due|sales?|credit|المشتريات|مشتريات|المبيعات|مبيعات|دين|باق سابق|الدين'), word('নগদ|দিলাম|দিলেন|দিয়েছি|জমা|পরিশোধ|ফেরত|ছাড়|পেলাম|paid|cash|returned|returns?|discount|نقد[اً]*|دفعت|دفع|المدفوع|مدفوع|مرتجع|خصم')],
};
const label = l => { const s = digits(l), i = s.search(/[\d=]/); return NFC(i < 0 ? s : s.slice(0, i)); };
export const kind = line => { const s = NFC(line).replace(/\u00a0/g, ' '); return HEAD.test(line) ? 'sum' : HAND.test(s) ? 'hand' : DUE.test(s) ? 'due' : ALL.test(s) ? 'all' : ''; };
const other = line => { const k = kind(line); return k && k !== 'sum' ? k : ''; };
// ফেরত: [[লাইন, মান]]; বিয়োগের মান ঋণাত্মক
function balance(k, lines) {
  let from = lines.length; while (from > 0 && !(lines[from - 1] !== null && ['hand', 'due', 'all'].includes(kind(lines[from - 1])))) from--;
  const used = [], skipped = [], inside = new Set(), [plus, minus] = W[k];
  for (let i = from; i < lines.length; i++) if (lines[i] !== null && HEAD.test(lines[i]) && !GRAND.test(lines[i])) { const x = tally(lines[i].slice(0, lines[i].indexOf('=') + 1), lines.slice(0, i)); for (const [j] of [...x.used, ...x.skipped]) inside.add(j); }
  for (let i = from; i < lines.length; i++) {
    const l = lines[i]; if (l === null || inside.has(i)) continue; const head = HEAD.test(l); if (head && GRAND.test(l)) continue; const n = lineValue(l); if (!n) continue;
    const w = label(l), p = plus.test(w), m = minus.test(w), sign = p === m ? head && k === 'due' && !p ? 1 : 0 : p ? 1 : -1;
    if (n.skip || !sign) skipped.push([i, n]); else used.push([i, { ...n, v: sign * n.v }]);
  }
  return [used, skipped];
}
function overall(line, lines) {
  const key = NFC(ALL.exec(NFC(line).replace(/\u00a0/g, ' '))[1]).trim(); if (!key) return [[], []]; const has = word(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  let hit = lines.map((l, i) => [i, l]).filter(([, l]) => l !== null && kind(l) !== 'all' && has.test(label(l))); const heads = hit.filter(([, l]) => kind(l)); if (heads.length) hit = heads; // "বাকি থাকল=" থাকলে শুধু সেগুলো, নইলে "আগের বাকি" দুইবার ধরা হতো
  const used = [], skipped = []; for (const [i, l] of hit) { const n = lineValue(l); if (n) (n.skip ? skipped : used).push([i, n]); } return [used, skipped];
}
// একটি লাইন থেকে কত ধরা হবে: {v, from, to} নেওয়া হলো; {skip, from, to} সংখ্যা আছে কিন্তু কোনটি টাকা নিশ্চিত নয়; null ধরার কিছু নেই
export function lineValue(line) {
  let s = digits(line).replace(/\/=(?=\s*$)/, '/-').replace(/^\s*\d+[.)](?!\d)/, m => ' '.repeat(m.length)); if (!/\d/.test(s)) return null;
  const first = s.search(/\d/), last = s.length - [...s].reverse().join('').search(/\d/), no = { skip: true, from: first, to: last };
  const take = (sign, raw, at) => { const n = NUM.exec(raw)[0]; return n && n === raw ? { v: sign * +n.replace(/,/g, ''), raw: n, set: setOf(line.slice(at, at + raw.length)), from: at, to: at + raw.length } : no; };
  const eq = s.lastIndexOf('=');
  if (eq >= 0) { // হিসাবের লাইন: শেষ "="-এর পরের উত্তর
    const m = /^(\s*)(-?)(\d[\d,.]*\d|\d)/.exec(s.slice(eq + 1));
    if (m) return /^\s*([+*/×÷%:]|[xX-]\s*\d)/.test(s.slice(eq + 1 + m[0].length)) ? no : take(m[2] ? -1 : 1, m[3], eq + 1 + m[1].length + m[2].length);
    const a = s.slice(eq + 1).trim() ? '' : answer(line.slice(0, eq + 1)); return a ? { v: value(a), raw: digits(a).trim().replace('-', ''), set: setOf(a), from: first, to: last } : no;
  }
  const bare = s.replace(DATE, ''); if (!/\d/.test(bare)) return null;
  let m = END.exec(s); if (!m) { m = [...s.matchAll(MONEY)].at(-1); if (!m) { const k = /^\s*-(\d[\d,.]*\d|\d)(?=\s+\D*$)/.exec(s); return k ? take(-1, k[1], k[0].length - k[1].length) : no; } } // "-৫০ ফেরত"
  const pre = s.slice(0, m.index); // আগে আরেকটি সংখ্যা বা চিহ্ন লেগে থাকলে ("১ ২০০", "৫-২০০", "৩x৫০") নিশ্চিত নই
  if (/[\d.,:/+*×÷@%#]\s*$/.test(pre) && !/[^\d\s][.,:]\s*$/.test(pre) || /(^|[\s\d])[xX]\s*$/.test(pre) || m[1] && /\d\s*$/.test(pre) || /\d\s*-\s*$/.test(pre)) return no;
  return take(m[1] && !pre.trim() ? -1 : 1, m[2], m.index + m[1].length);
}
// lines: উপরের লাইনগুলো, উপর থেকে নিচে; null মানে সেখানে নতুন ভাগ (শিরোনাম)। ফেরত: {text, used: [[লাইন, মান]], skipped}
export function tally(line, lines) {
  const grand = GRAND.test(line), k = other(line); let used = [], skipped = [];
  if (k) [used, skipped] = k === 'all' ? overall(line, lines) : balance(k, lines);
  else for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i]; if (l === null || !grand && HEAD.test(l) || other(l)) break; if (HEAD.test(l)) continue; const n = lineValue(l); if (n) (n.skip ? skipped : used).unshift([i, n]); }
  const v = used.reduce((a, [, n]) => a + n.v, 0), raws = used.map(([, n]) => n.raw);
  return { k, used, skipped, text: !used.length || skipped.length && (k === 'hand' || k === 'due') || Math.abs(v) > 1e15 ? '' : show(tidy(v), used.at(-1)[1].set, raws.find(r => /\d,\d\d,/.test(r)) || raws.find(r => r.includes(',')) || '') };
}
export const total = (line, lines) => { const r = tally(line, lines).text; return r && (/[ \u00a0]=$/.test(line) ? ' ' : '') + r; };
export const OLD = /^[ \u00a0]?-?[0-9০-৯٠-٩۰-۹][0-9০-৯٠-٩۰-۹,]*(\.[0-9০-৯٠-٩۰-۹]+)?/; // "=" আবার লিখলে আগের উত্তর এটিতে মেলে, তার জায়গায় নতুনটি বসে
