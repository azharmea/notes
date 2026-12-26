// পাকা নোটের নিয়ম। সার্ভার, অ্যাপ আর বাইরের পাতা তিনজনই এই একটি ফাইল ধরে হিসাব করে, তাই অঙ্ক কখনো আলাদা হয় না।
// টাকা সবসময় পয়সায় (পূর্ণ সংখ্যা)। bal > 0 মানে b-এর কাছে a পাবেন।
export const MAX = 1e13, OTHER = { a: 'b', b: 'a' };
export const start = () => ({ n: 0, list: [], ev: [], by: new Map(), names: { a: '', b: '' }, title: '', joined: false, acted: false, closed: 0, closeAsk: '', last: 0 });
const counts = e => e.st === 'ok' && !e.dead && !e.wiped;
export const balance = s => s.list.reduce((t, e) => t + (counts(e) && e.d ? (e.d.dir === 'ab' ? e.d.amt : e.d.dir === 'ba' ? -e.d.amt : 0) : 0), 0);
export const open = e => !e.dead && !e.wiped && e.st === 'wait';
// x-এর কাছে কী কী উত্তর চাওয়া আছে
export const todo = (s, x) => s.closed ? 0 : s.list.filter(e => open(e) && e.by !== x || e.ask && e.ask !== x && !e.wiped).length + (s.closeAsk && s.closeAsk !== x ? 1 : 0);

export function clean(d) { // একটি লেখার যাচাই; ভুল হলে null
  if (!d || typeof d !== 'object') return null; const dir = d.dir === 'ab' || d.dir === 'ba' ? d.dir : '', note = typeof d.note === 'string' ? d.note.normalize('NFC').trim() : '', day = d.day || '';
  if (note.length > 500 || day && !(/^\d{4}-\d\d-\d\d$/.test(day) && !isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day && day >= '1950-01-01')) return null;
  if (dir ? !(Number.isSafeInteger(d.amt) && d.amt > 0 && d.amt <= MAX) : !note) return null; return { dir, amt: dir ? d.amt : 0, note, day };
}
// কাজটি এই অবস্থায় করা যায় কি না; '' মানে যায়
export function check(s, x, kind, ref) {
  const e = ref ? s.by.get(ref) : null; if (kind === 'link') return '';
  if (s.closed) return 'pkclosed';
  if (kind === 'new') return '';
  if (kind === 'unjoin') return x === 'a' && s.joined && !s.acted ? '' : 'pklate';
  if (!s.joined && kind !== 'fix') return 'pkalone';
  if (kind === 'close_ask') return s.closeAsk ? 'pklate' : '';
  if (kind === 'close_ok' || kind === 'close_no') return s.closeAsk && s.closeAsk !== x ? '' : 'pklate';
  if (!e || e.wiped) return 'pklate'; const base = e.base && s.by.get(e.base);
  if (kind === 'fix') return e.by === x && !e.dead && !e.pend && !(base && e.st === 'no' && base.pend) && !(base && base.dead && e.st !== 'ok') ? '' : 'pklate';
  if (kind === 'ok') return e.by !== x && !e.dead && (e.st === 'wait' || e.st === 'no' && !(base && (base.pend || base.dead))) ? '' : 'pklate';
  if (kind === 'no') return e.by !== x && open(e) ? '' : 'pklate';
  if (kind === 'hide') return e.by !== x && e.st === 'no' && !e.hid ? '' : 'pklate';
  if (kind === 'wipe_ask') return e.ask ? 'pklate' : '';
  if (kind === 'wipe_ok' || kind === 'wipe_no') return e.ask && e.ask !== x ? '' : 'pklate';
  return 'input';
}
export function apply(s, r, d) { // r: log-এর একটি সারি, d: তার লেখা (সরানো হলে নেই)
  s.n = r.n; s.last = r.at; const e = r.ref ? s.by.get(r.ref) : null, ev = x => s.ev.push({ n: r.n, at: r.at, by: r.by, kind: r.kind, ref: r.ref, ...x });
  if (r.by === 'b' && r.kind !== 'join' && r.kind !== 'link') s.acted = true;
  switch (r.kind) {
    case 'open': s.title = d?.title || ''; s.names.a = d?.me || ''; s.names.b = s.first = d?.other || ''; ev(); break;
    case 'join': s.joined = true; s.names.b = d?.me || s.first; ev({ name: s.names.b }); break;
    case 'unjoin': ev({ name: s.names.b }); s.joined = false; s.names.b = s.first; break;
    case 'new': case 'fix': {
      const y = { n: r.n, by: r.by, at: r.at, d: d || null, st: 'wait', base: 0, old: 0 };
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
    case 'link': ev(); break;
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
