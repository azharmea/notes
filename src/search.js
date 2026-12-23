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
// fold().out-এর দ্রুত রূপ: অবস্থানের মানচিত্র লাগে না বলে টেবিল দেখে সরাসরি বদলায়
const FAST = new Uint16Array(65536);
for (let i = 1; i < 65536; i++) FAST[i] = i;
for (let i = 1; i < 0x2100; i++) { const c = String.fromCharCode(i); if (HARAKAT.test(c)) FAST[i] = 0; else { const o = fold(c).out; FAST[i] = o.length === 1 ? o.charCodeAt(0) : o.length ? 1 : 0; } }
for (const c in M) FAST[c.charCodeAt(0)] = M[c].length === 1 ? M[c].charCodeAt(0) : M[c].length ? 1 : 0; // 1 = এক অক্ষর থেকে একাধিক
let buf = new Uint16Array(4096);
export function foldText(s) {
  const n = s.length; if (buf.length < n * 3) buf = new Uint16Array(n * 3 + 1024);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const c = s.charCodeAt(i);
    if (c > 0x9a0 && c < 0x9e0 && s.charCodeAt(i + 1) === 0x9bc) { // নুকতা
      if (c === 0x9a1 || c === 0x9a2) { buf[k++] = 0x9b0; i++; continue; }
      if (c === 0x9af) { buf[k++] = 0x9df; i++; continue; }
    }
    const m = FAST[c]; if (m === 0) continue;
    if (m !== 1) { buf[k++] = m; continue; }
    const x = c < 0x2100 || s[i] in M ? fold(s[i]).out : s[i].toLowerCase(); for (let q = 0; q < x.length; q++) buf[k++] = x.charCodeAt(q);
  }
  let out = ''; for (let i = 0; i < k; i += 8192) out += String.fromCharCode.apply(null, buf.subarray(i, Math.min(k, i + 8192)));
  return out;
}

const cache = new Map(); // id -> {key, title, body, extra, worded}
const vocab = new Map(); // সব নোটের আলাদা আলাদা শব্দ -> অক্ষরের ছাপ; ভুল বানান শুধু এখানে মেলানো হয়, তাই দ্রুত
const maskOf = w => { let m = 0; for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) & 31); return m; };
const bits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
export function forget(id) { cache.delete(id); }
function indexOf(n) {
  const key = n.rev + '|' + n.updated + '|' + n.title + '|' + (n.tags || []).join();
  let e = cache.get(n.id);
  if (e?.key === key) return e;
  const title = foldText(n.title || ''), body = foldText(n.text || '');
  const extra = foldText([...(n.tags || []), ...(n.cites || []).flatMap(c => [c.book, c.author])].join(' '));
  cache.set(n.id, e = { key, title, body, extra, worded: false });
  return e;
}
function addWords(e) { if (e.worded) return; e.worded = true; for (const w of words(e.title + ' ' + e.extra + ' ' + e.body)) if (!vocab.has(w)) vocab.set(w, maskOf(w)); }
// অবসরে একটু একটু করে সূচি বানিয়ে রাখা, যাতে প্রথম সার্চেও অপেক্ষা না লাগে
let warming = 0;
export function warm(notes) {
  const turn = ++warming, list = [...notes]; let i = 0;
  const later = globalThis.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 30);
  const step = () => { if (turn !== warming) return; const end = performance.now() + 8; while (i < list.length && performance.now() < end) { const n = list[i++]; if (!n.enc) addWords(indexOf(n)); } if (i < list.length) later(step); };
  later(step);
}
function similar(q) {
  const k = slack(q); if (!k) return [];
  const m = maskOf(q), found = new Set();
  for (const [w, wm] of vocab) {
    if (w.length < q.length - k || bits(m & ~wm) > k) continue;
    if (w.length <= q.length + k && distance(q, w, k) <= k) found.add(w);
    else if (w.length > q.length) { const p = w.slice(0, q.length); if (distance(q, p, k) <= k) found.add(p); }
    if (found.size > 60) break;
  }
  return [...found];
}
export function search(notes, query) {
  const qs = words(fold(query).out);
  if (!qs.length) return [];
  const run = near => {
    const res = [];
    for (const n of notes) {
      if (n.enc) continue;
      const e = indexOf(n); let score = 0; const hits = [];
      for (const q of qs) {
        let s = 0, hit = q;
        if (e.title.includes(q)) s += 6;
        if (e.extra.includes(q)) s += 4;
        if (e.body.includes(q)) s += 2;
        if (!s && near) { hit = near.get(q).find(w => e.title.includes(w) || e.extra.includes(w) || e.body.includes(w)); if (hit) s = 1; }
        if (!s) { score = 0; break; }
        score += s; hits.push(hit);
      }
      if (score) res.push({ note: n, score, hits });
    }
    return res.sort((a, b) => b.score - a.score || b.note.updated - a.note.updated);
  };
  const exact = run(null);
  if (exact.length >= 3) return exact;
  for (const n of notes) if (!n.enc) addWords(indexOf(n));
  const near = new Map(qs.map(q => [q, similar(q)]));
  const seen = new Set(exact.map(r => r.note.id));
  return [...exact, ...run(near).filter(r => !seen.has(r.note.id))];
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
