// পাকা নোটের নিয়ম। সার্ভার, অ্যাপ আর বাইরের পাতা তিনজনই এই একটি ফাইল ধরে হিসাব করে, তাই অঙ্ক কখনো আলাদা হয় না।
// টাকা সবসময় পয়সায় (পূর্ণ সংখ্যা)। bal > 0 মানে b-এর কাছে a পাবেন।
export const MAX = 1e13, OTHER = { a: 'b', b: 'a' };
export const start = () => ({ n: 0, list: [], ev: [], by: new Map(), names: { a: '', b: '' }, title: '', joined: false, acted: false, closed: 0, closeAsk: '', last: 0, type: 'duo', rates: [], lock: '', monthAsk: null, months: {} });
const counts = e => e.st === 'ok' && !e.dead && !e.wiped;
// কর্মচারীর খাতায় একটি লেখার দাম: লেখার মুহূর্তে জানা দর ধরে, তাই পরে দর বদলালেও পুরনো হিসাব নড়ে না
export const worth = e => e.d?.k === 'oth' ? (e.d.sg === 'cut' ? -e.d.amt : e.d.amt) : !e.d || !e.r ? 0 : e.d.k === 'ot' ? Math.round(e.d.min * e.r.ot / 60) : e.d.k === 'del' ? e.d.cnt * e.r.del : 0;
// oth (অন্যান্য): বেতন, বোনাস, মাল নেওয়া। sg 'add' কর্মচারীর পাওনা বাড়ায়, 'cut' কমায়; দরের সঙ্গে সম্পর্ক নেই
export const rateOn = (s, day) => s.rates.reduce((r, x) => !x.from || x.from <= day ? x : r, s.rates[0] || { ot: 0, del: 0 });
const work = e => e.d && (e.d.k === 'ot' || e.d.k === 'del' || e.d.k === 'oth');
// more: অন্যান্যর যোগ-বিয়োগ, sum থেকে আলাদা, যাতে কাজের আয় পরিষ্কার থাকে; না থাকলে ঘরটিই নেই
export const month = (s, m) => s.list.reduce((t, e) => { if (counts(e) && work(e) && e.d.day.slice(0, 7) === m) { if (e.d.k === 'oth') { t.more = (t.more || 0) + worth(e); return t; } if (e.d.k === 'ot') t.min += e.d.min; else t.cnt += e.d.cnt; t.sum += worth(e); } return t; }, { min: 0, cnt: 0, sum: 0 });
export const nextMonth = s => s.list.reduce((m, e) => { const x = work(e) && !e.dead && !e.wiped && e.st !== 'no' ? e.d.day.slice(0, 7) : ''; return x && x > s.lock && (!m || x < m) ? x : m; }, ''); // মাস একটার পর একটা বন্ধ হয়
export const span = d => { const p = t => +t.slice(0, 2) * 60 + +t.slice(3), a = Date.parse(d.day) / 6e4 + p(d.from); let b = Date.parse(d.day) / 6e4 + p(d.to); if (b <= a) b += 1440; return [a, b]; };
const clash = (s, d, skip) => { const [a, b] = span(d); return s.list.some(e => e.d?.k === 'ot' && !e.dead && !e.wiped && e.st !== 'no' && !skip.includes(e.n) && (([c, z]) => a < z && c < b)(span(e.d))); };
const shut = (s, e) => s.type === 'staff' && work(e) && (e.d.day.slice(0, 7) <= s.lock || !!s.monthAsk && e.d.day.slice(0, 7) <= s.monthAsk.m);
// একটি লেখা হিসাব কতটা নাড়ায়; balance ও জের দুটোই এটি থেকে, তাই কখনো আলাদা হয় না
export const moves = e => !e.d ? 0 : e.d.k === 'pay' ? e.d.amt : e.d.k ? 0 - worth(e) : e.d.dir === 'ab' ? e.d.amt : e.d.dir === 'ba' ? -e.d.amt : 0;
export const balance = (s, on = counts) => s.list.reduce((t, e) => t + (on(e) ? moves(e) : 0), 0);
// জের: শুধু মানা লেখা, পর্দার ক্রমেই: কর্মচারীর খাতা মাস ধরে দেখায়, তাই আগে কাজের মাস, তারপর লেখার ক্রম। n → [আগের, পরের]; শেষেরটির "পরের" = balance। পুরনো লেখা পরে মানলে তার পরের জেরগুলো নতুন করে বসে
export const jer = s => { let t = 0; const m = new Map(); const mo = e => s.type === 'staff' && e.d?.day ? e.d.day.slice(0, 7) : ''; for (const e of s.list.filter(e => counts(e) && moves(e)).sort((a, b) => mo(a) < mo(b) ? -1 : mo(a) > mo(b) ? 1 : a.n - b.n)) { const v = moves(e); if (v) m.set(e.n, [t, t += v]); } return m; };
export const news = s => s.list.some(e => e.d?.k === 'oth'); // পুরনো অ্যাপ এ ধরন চেনে না, ভুল পাওনা দেখাত; সার্ভার তাকে আটকায়
export const open = e => !e.dead && !e.wiped && e.st === 'wait';
// ঝুলে থাকা সব লেখা মানলে কত হবে; টাকার কিছু ঝুলে না থাকলে null। সংশোধন ঝুলে থাকলে পুরনোটির বদলে নতুনটি ধরা হয়
export const ifAll = s => s.list.some(e => (open(e) || e.pend) && e.d && (e.d.dir || e.d.k === 'pay' || worth(e))) && s.list.some(open) ? balance(s, e => open(e) || counts(e) && !(e.pend && open(s.by.get(e.pend)))) : null;
// মোট লেনদেন, শুধু দুজনের মানা লেখা। from: এই দিন থেকে ('' মানে শুরু থেকে); dayOf: তারিখ ছাড়া লেখার দিন
export const totals = (s, from, dayOf) => s.list.reduce((t, e) => { const d = e.d; if (!counts(e) || !d || (d.day || dayOf(e.at)) < from) return t; if (d.k === 'ot') { t.ot += worth(e); t.min += d.min; } else if (d.k === 'del') { t.del += worth(e); t.cnt += d.cnt; } else if (d.k === 'oth') t.oth += worth(e); else if (d.k === 'pay') t.pay += d.amt; else if (d.dir) t[d.dir] += d.amt; return t; }, { ot: 0, min: 0, del: 0, cnt: 0, oth: 0, pay: 0, ab: 0, ba: 0 });
// x-এর কাছে কী কী উত্তর চাওয়া আছে
export const todo = (s, x) => s.closed ? 0 : s.list.filter(e => open(e) && e.by !== x || e.ask && e.ask !== x && !e.wiped).length + (s.monthAsk && s.monthAsk.by !== x ? 1 : 0) + (s.closeAsk && s.closeAsk !== x ? 1 : 0);

export function clean(d) { // একটি লেখার যাচাই; ভুল হলে null
  if (!d || typeof d !== 'object') return null; const dir = d.dir === 'ab' || d.dir === 'ba' ? d.dir : '', note = typeof d.note === 'string' ? d.note.normalize('NFC').trim() : '', day = d.day || '';
  if (note.length > 500 || day && !(/^\d{4}-\d\d-\d\d$/.test(day) && !isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day && day >= '1950-01-01')) return null;
  if (d.k !== undefined) { // কর্মচারীর খাতার লেখা
    if (!['ot', 'del', 'pay', 'oth', 'word'].includes(d.k) || d.k !== 'word' && !day) return null; const T = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (d.k === 'ot') { if (!T.test(d.from) || !T.test(d.to) || d.from === d.to) return null; const [a, b] = span({ day, from: d.from, to: d.to }); return b - a > 960 ? null : { k: 'ot', day, from: d.from, to: d.to, min: b - a, note }; }
    if (d.k === 'del') return Number.isInteger(d.cnt) && d.cnt > 0 && d.cnt <= 500 ? { k: 'del', day, cnt: d.cnt, note } : null;
    if (d.k === 'pay') return Number.isSafeInteger(d.amt) && d.amt > 0 && d.amt <= MAX ? { k: 'pay', day, amt: d.amt, note } : null;
    if (d.k === 'oth') { const what = typeof d.what === 'string' ? d.what.normalize('NFC').trim() : ''; return what && what.length <= 60 && (d.sg === 'add' || d.sg === 'cut') && Number.isSafeInteger(d.amt) && d.amt > 0 && d.amt <= MAX ? { k: 'oth', day, sg: d.sg, amt: d.amt, what, note } : null; }
    return note ? { k: 'word', day, note } : null;
  }
  if (dir ? !(Number.isSafeInteger(d.amt) && d.amt > 0 && d.amt <= MAX) : !note) return null; return { dir, amt: dir ? d.amt : 0, note, day };
}
export const rates = d => d && [d.ot, d.del].every(v => Number.isSafeInteger(v) && v >= 0 && v <= 1e9) ? { ot: d.ot, del: d.del } : null;
// কাজটি এই অবস্থায় করা যায় কি না; '' মানে যায়
export function check(s, x, kind, ref, d) {
  const e = ref ? s.by.get(ref) : null; if (kind === 'link') return '';
  if (s.closed) return 'pkclosed';
  const staff = s.type === 'staff'; if (d && (kind === 'new' || kind === 'fix')) { if (staff !== (d.k !== undefined)) return 'input'; if (staff) { if (kind === 'fix' && e?.d && e.d.k !== d.k) return 'input'; if (shut(s, { d })) return 'pkmonth'; if (d.k === 'ot' && clash(s, d, e ? [e.n, e.base] : [])) return 'pkclash'; } }
  if (kind === 'new') return '';
  if (kind === 'rate') return staff && x === 'a' ? '' : 'input';
  if (kind === 'pub_on' || kind === 'pub_off') return staff && x === 'b' ? '' : 'input'; // বেতনের কথা বাইরে দেখানো শুধু কর্মচারীর ইচ্ছায়
  if (kind === 'unjoin') return x === 'a' && s.joined && !s.acted ? '' : 'pklate';
  if (!s.joined && kind !== 'fix') return 'pkalone';
  if (kind === 'close_ask') return s.closeAsk ? 'pklate' : '';
  if (kind === 'close_ok' || kind === 'close_no') return s.closeAsk && s.closeAsk !== x ? '' : 'pklate';
  if (kind === 'month_ask') { if (!staff || s.monthAsk) return 'pklate'; if (d && d.m !== nextMonth(s)) return 'pklate'; const m = d?.m || nextMonth(s); return !m ? 'pklate' : s.list.some(y => work(y) && y.d.day.slice(0, 7) <= m && (open(y) || y.ask && !y.wiped)) ? 'pkwait' : ''; }
  if (kind === 'month_ok') return s.monthAsk && s.monthAsk.by !== x ? '' : 'pklate';
  if (kind === 'month_no') return s.monthAsk ? '' : 'pklate';
  if (!e || e.wiped) return 'pklate'; if (kind !== 'hide' && shut(s, e)) return 'pkmonth'; const base = e.base && s.by.get(e.base);
  if (kind === 'fix') return e.by === x && !e.dead && !e.pend && !(base && e.st === 'no' && base.pend) && !(base && base.dead && e.st !== 'ok') ? '' : 'pklate';
  if (kind === 'ok' && e.st === 'no' && e.d?.k === 'ot' && clash(s, e.d, [e.n, e.base])) return 'pkclash'; // আপত্তির পর একই সময় অন্য লেখা বসে থাকলে পুরনোটি আর মানা যায় না
  if (kind === 'ok') return e.by !== x && !e.dead && (e.st === 'wait' || e.st === 'no' && !(base && (base.pend || base.dead))) ? '' : 'pklate';
  if (kind === 'no') return e.by !== x && open(e) ? '' : 'pklate';
  if (kind === 'hide') return e.by !== x && e.st === 'no' && !e.hid ? '' : 'pklate';
  if (kind === 'wipe_ask') return e.ask ? 'pklate' : '';
  if (kind === 'wipe_ok' || kind === 'wipe_no') return e.ask && e.ask !== x ? '' : 'pklate';
  return 'input';
}
export function apply(s, r, d) { // r: log-এর একটি সারি, d: তার লেখা (সরানো হলে নেই)
  s.n = r.n; s.last = r.at; const e = r.ref ? s.by.get(r.ref) : null, ev = x => s.ev.push({ n: r.n, at: r.at, by: r.by, kind: r.kind, ref: r.ref, ...x });
  if (r.by === 'b' && !['join', 'link', 'pub_on', 'pub_off'].includes(r.kind)) s.acted = true;
  switch (r.kind) {
    case 'open': s.title = d?.title || ''; s.names.a = d?.me || ''; s.names.b = s.first = d?.other || ''; if (d?.type === 'staff') { s.type = 'staff'; s.rates = [{ ot: d.ot, del: d.del, from: '' }]; } ev(); break;
    case 'join': s.joined = true; s.names.b = d?.me || s.first; ev({ name: s.names.b }); break;
    case 'unjoin': ev({ name: s.names.b }); s.joined = false; s.names.b = s.first; break;
    case 'new': case 'fix': {
      const y = { n: r.n, by: r.by, at: r.at, d: d || null, st: 'wait', base: 0, old: 0, ...(s.type === 'staff' && { r: rateOn(s, d?.day || '') }) };
      if (r.kind === 'fix') { y.old = e.n; if (e.st === 'ok') { y.base = e.n; e.pend = r.n; } else { e.dead = r.n; y.base = e.base; if (e.base) s.by.get(e.base).pend = r.n; } }
      s.list.push(y); s.by.set(r.n, y); break;
    }
    case 'ok': e.st = 'ok'; e.when = r.at; if (e.base) { const b = s.by.get(e.base); b.pend = 0; b.dead = e.n; } break;
    case 'no': e.st = 'no'; e.when = r.at; e.why = d?.why || ''; if (e.base) s.by.get(e.base).pend = 0; break;
    case 'hide': e.hid = r.at; break;
    case 'wipe_ask': e.ask = r.by; break;
    case 'wipe_no': e.ask = ''; ev(); break;
    case 'wipe_ok': e.wiped = r.at; e.d = null; e.ask = ''; if (e.base && s.by.get(e.base).pend === e.n) s.by.get(e.base).pend = 0; break;
    case 'close_ask': s.closeAsk = r.by; ev(); break;
    case 'close_no': s.closeAsk = ''; ev(); break;
    case 'close_ok': s.closed = r.at; s.closeAsk = ''; ev(); break;
    case 'rate': s.rates.push({ ot: d?.ot || 0, del: d?.del || 0, from: d?.from || '' }); ev({ rate: d }); break;
    case 'month_ask': s.monthAsk = { by: r.by, ...d }; ev({ m: d }); break;
    case 'month_no': ev({ m: s.monthAsk }); s.monthAsk = null; break;
    case 'month_ok': s.lock = s.monthAsk.m; s.months[s.lock] = { ...s.monthAsk, at: r.at }; ev({ m: s.monthAsk }); s.monthAsk = null; break;
    case 'link': case 'pub_on': case 'pub_off': ev(); break;
  }
  return s;
}
export const fold = (log, text) => log.reduce((s, r) => apply(s, r, text[r.n]?.d), start());
// শিকল: এই এক সারির কোনো অক্ষর বদলালে তার পরের সব ছাপ ভেঙে যায়
export const line = r => [r.book, r.n, r.kind, r.by, r.ref, r.at, r.dig, r.prev].join('|');
export async function verify(book, log, text, sha, seen) { // '' ঠিক, নইলে কোথায় ভাঙা
  let prev = ''; for (let i = 0; i < log.length; i++) { const r = log[i]; if (r.n !== i + 1 || r.prev !== prev || await sha(line({ ...r, book })) !== r.hash) return 'chain:' + (i + 1); const x = text[r.n]; if (x ? await sha(x.salt + '|' + x.raw) !== r.dig : r.dig && !log.some(y => y.kind === 'wipe_ok' && y.ref === r.n)) return 'text:' + r.n; prev = r.hash; }
  if (seen && log[seen.n - 1]?.hash !== seen.hash) return 'seen:' + seen.n; return '';
}
