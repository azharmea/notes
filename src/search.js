// স্মার্ট সার্চ: হরকত, বাংলা বানানের কাছাকাছি অক্ষর ও তিন ভাষার সংখ্যা এক রূপে এনে মেলায়।
const M = {};
const same = (to, from) => { for (const c of from) M[c] = to; };
// বাংলা
same('ি', 'িী'); same('ু', 'ুূ'); same('ই', 'ইঈ'); same('উ', 'উঊ'); same('ন', 'নণঞ'); same('স', 'সশষ');
same('জ', 'জয'); same('ত', 'তৎ'); same('ং', 'ংঙ'); same('রি', 'ঋৃ'); same('', '্ঁঃ\u200c\u200d\u09bc');
// আরবি
same('ا', 'اأإآٱ'); same('ي', 'يىئی'); same('ك', 'كک'); same('ه', 'هةہ'); same('و', 'وؤ'); same('', 'ءـ');
'০১২৩৪৫৬৭৮৯'.split('').forEach((c, i) => M[c] = '' + i);
'٠١٢٣٤٥٦٧٨٩'.split('').forEach((c, i) => M[c] = '' + i);
'۰۱۲۳۴۵۶۷۸۹'.split('').forEach((c, i) => M[c] = '' + i);
const HARAKAT = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0300-\u036f\u200e\u200f]/;

// মিলানোর রূপ + প্রতিটি অক্ষর মূল লেখার কোথায় ছিল (হাইলাইটের জন্য)
export function fold(s) {
  let out = ''; const map = [];
  const push = (t, i) => { for (const c of t) { out += c; for (let k = 0; k < c.length; k++) map.push(i); } };
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (s[i + 1] === '\u09bc') { // নুকতা আলাদা থাকলে: ড় ঢ় য়
      if (c === 'ড' || c === 'ঢ') { push('র', i++); continue; }
      if (c === 'য') { push('\u09df', i++); continue; }
    }
    if (c === '\u09dc' || c === '\u09dd') { push('র', i); continue; }
    if (c === '\u09df') { push('\u09df', i); continue; }
    if (HARAKAT.test(c)) continue;
    if (c in M) { push(M[c], i); continue; }
    if (c >= '\u00c0' && c < '\u0250') c = c.normalize('NFD')[0];
    push(c.toLowerCase(), i);
  }
  return { out, map };
}
export const words = s => s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

// দুই শব্দে কয়টি অক্ষরের তফাত (max পেরোলে থেমে যায়)
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      r[j] = v; if (v < low) low = v;
    }
    if (low > max) return max + 1;
    p2 = p; p = r;
  }
  return p[b.length];
}
const slack = q => q.length < 4 ? 0 : q.length < 8 ? 1 : 2;
function near(q, list) {
  const k = slack(q); if (!k) return null;
  for (const w of list) {
    if (distance(q, w, k) <= k) return w;
    if (w.length > q.length && distance(q, w.slice(0, q.length), k) <= k) return w.slice(0, q.length);
  }
  return null;
}

const cache = new Map(); // id -> {rev, title, body, extra, words}
export function forget(id) { cache.delete(id); }
function indexOf(n) {
  const key = n.rev + '|' + n.title + '|' + (n.tags || []).join();
  let e = cache.get(n.id);
  if (e?.key === key) return e;
  const title = fold(n.title || '').out, body = fold(n.text || '').out;
  const extra = fold([...(n.tags || []), ...(n.cites || []).flatMap(c => [c.book, c.author])].join(' ')).out;
  cache.set(n.id, e = { key, title, body, extra, words: null });
  return e;
}
export function search(notes, query) {
  const qs = words(fold(query).out);
  if (!qs.length) return [];
  const run = fuzzy => {
    const res = [];
    for (const n of notes) {
      if (n.enc) continue;
      const e = indexOf(n); let score = 0; const hits = [];
      for (const q of qs) {
        let s = 0, hit = q;
        if (e.title.includes(q)) s += 6;
        if (e.extra.includes(q)) s += 4;
        if (e.body.includes(q)) s += 2;
        if (!s && fuzzy) {
          e.words ??= [...new Set(words(e.title + ' ' + e.extra + ' ' + e.body))];
          hit = near(q, e.words); if (hit) s = 1;
        }
        if (!s) { score = 0; break; }
        score += s; hits.push(hit);
      }
      if (score) res.push({ note: n, score, hits });
    }
    return res.sort((a, b) => b.score - a.score || b.note.updated - a.note.updated);
  };
  const exact = run(false);
  if (exact.length >= 3) return exact;
  const seen = new Set(exact.map(r => r.note.id));
  return [...exact, ...run(true).filter(r => !seen.has(r.note.id))];
}
// মূল লেখাকে [অংশ, মিলেছে কি না] টুকরায় ভাগ করে
export function mark(text, hits, around = 0) {
  const { out, map } = fold(text), spans = [];
  for (const h of hits) for (let i = out.indexOf(h); i >= 0 && spans.length < 40; i = out.indexOf(h, i + h.length)) {
    let end = i + h.length < map.length ? map[i + h.length] : text.length;
    spans.push([map[i], end]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  let from = 0;
  if (around && spans.length && spans[0][0] > around) from = Math.max(0, text.lastIndexOf(' ', spans[0][0] - around / 2));
  const parts = []; let at = from; if (from) parts.push(['… ', false]);
  for (const [a, b] of spans) { if (a < at) continue; if (a > at) parts.push([text.slice(at, a), false]); parts.push([text.slice(a, b), true]); at = b; }
  parts.push([text.slice(at, around ? from + 220 : undefined).slice(0), false]);
  return parts.filter(p => p[0]);
}
