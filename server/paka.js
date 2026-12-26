// পাকা নোট: দুজনের লেনদেনের খাতা। এখানে শুধু যোগ করার পথ আছে, বদলানো বা মোছার কোনো পথ নেই (ডাটাবেসের trigger-ও আটকায়)।
// অ্যাডমিনের জন্য একটিই কাজ: গুরুতর বেআইনি হলে বাইরের লিঙ্ক বন্ধ করা। খাতার লেখা অ্যাডমিন পাতায় আসে না।
import { randomInt } from 'node:crypto';
import { Bad, text, limit, sha, token } from './util.js';
import { who } from './auth.js';
import { admin } from './pay.js';
import { shell, lost } from './share.js';
import { esc, dirOf } from './html.js';
import { zoneOf, landName, lands, keepZone } from './zone.js';
import * as R from '../src/paka-rules.js';
import { say } from '../src/paka-words.js';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', code = n => Array.from({ length: n }, () => ABC[randomInt(ABC.length)]).join('');
const CUR = /^[^\s\d<>"'&]{1,6}$/u, KEY = /^[\w-]{16,64}$/, BOOKS = 300, LINES = 5000, DAY = 864e5;
const key = v => { if (typeof v !== 'string' || !KEY.test(v)) throw new Bad('input'); return v; };
async function load(env, id) {
  const [p, l, x] = await env.DB.batch([env.DB.prepare('SELECT p.*, ua.username AS ua, ub.username AS ub, ua.id IS NOT NULL AS ha, ub.id IS NOT NULL AS hb FROM paka p LEFT JOIN users ua ON ua.id=p.a LEFT JOIN users ub ON ub.id=p.b WHERE p.id=?').bind(id), env.DB.prepare('SELECT n,kind,by,ref,at,dig,prev,hash,key FROM paka_log WHERE book=? ORDER BY n').bind(id), env.DB.prepare('SELECT n,salt,data FROM paka_text WHERE book=?').bind(id)]);
  const book = p.results[0]; if (!book) throw new Bad('none', 404); const words = Object.fromEntries(x.results.map(t => [t.n, { salt: t.salt, raw: t.data, d: JSON.parse(t.data) }]));
  return { book, log: l.results, words, st: R.fold(l.results, words) };
}
const side = (u, book) => { const x = book.a === u.id ? 'a' : book.b === u.id ? 'b' : ''; if (!x) throw new Bad('none', 404); return x; };
const sumOf = s => JSON.stringify({ t: s.title, a: s.names.a, b: s.names.b, j: s.joined, bal: R.balance(s), ta: R.todo(s, 'a'), tb: R.todo(s, 'b'), c: s.closed, at: s.last });
// খাতার শেষে এক সারি যোগ। একই মুহূর্তে অন্যজন লিখলে trigger ফিরিয়ে দেয়, তখন নতুন অবস্থা পড়ে নিয়ম আবার মিলিয়ে দেখা হয়
async function add(env, id, me, kind, ref, data, k, extra = () => []) {
  for (let i = 0; i < 6; i++) {
    const B = await load(env, id), x = typeof me === 'function' ? me(B) : me; if (B.log.some(r => r.key === k)) return B; // একই সেভ দুবার এলে দ্বিতীয়বার কিছু হয় না
    const bad = kind === 'join' ? '' : R.check(B.st, x, kind, ref); if (bad) throw new Bad(bad, 409); if (B.log.length >= LINES) throw new Bad('pkmany', 409);
    const n = B.book.n + 1, at = Math.max(Date.now(), B.st.last + 1), salt = data ? token(12) : '', raw = data ? JSON.stringify(data) : '', dig = data ? sha(salt + '|' + raw) : '', r = { book: id, n, kind, by: x, ref, at, dig, prev: B.book.head }; r.hash = sha(R.line(r)); R.apply(B.st, r, data);
    try {
      await env.DB.batch([env.DB.prepare('INSERT INTO paka_log (book,n,kind,by,ref,at,dig,prev,hash,key) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id, n, kind, x, ref, at, dig, r.prev, r.hash, k),
        ...(data ? [env.DB.prepare('INSERT INTO paka_text (book,n,salt,data) VALUES (?,?,?,?)').bind(id, n, salt, raw)] : []), ...(kind === 'wipe_ok' ? [env.DB.prepare('DELETE FROM paka_text WHERE book=? AND n=?').bind(id, ref)] : []),
        env.DB.prepare('UPDATE paka SET n=?, head=?, sum=? WHERE id=?').bind(n, r.hash, sumOf(B.st), id), ...extra(B)]);
    } catch (e) { if (/paka: chain|UNIQUE/.test(e.message)) continue; throw e; }
    return load(env, id);
  }
  throw new Bad('pklate', 409);
}
const give = ({ book, log, words }, x) => ({ book: { id: book.id, me: x, cur: book.cur, n: book.n, head: book.head, link: book.link, blocked: !!book.blocked, invite: x === 'a' && !book.b ? book.invite : null, un: { a: book.ua, b: book.ub }, gone: { a: !book.ha, b: !!book.b && !book.hb }, hid: !!book['hid_' + x] }, log: log.map(({ key, ...r }) => r), text: Object.fromEntries(Object.entries(words).map(([n, t]) => [n, { salt: t.salt, raw: t.raw }])) });
const line = d => { d = R.clean(d); if (!d) throw new Bad('input'); if (d.day && Date.parse(d.day) > Date.now() + DAY) throw new Bad('input'); return d; }; // পূর্বের দেশে তারিখ আগে বদলায়, তাই এক দিন ছাড়
const DATA = { new: line, fix: line, no: d => ({ why: text(d?.why ?? '', 200) }) }, KINDS = new Set(['new', 'fix', 'ok', 'no', 'hide', 'wipe_ask', 'wipe_ok', 'wipe_no', 'close_ask', 'close_ok', 'close_no', 'unjoin', 'link']);
const calls = (env, u) => limit(env, 'paka:' + u.id, 300, 3600);
const doc = v => { v = typeof v === 'string' ? v : ''; return KEY.test(v) ? v : ''; };

export const routes = {
  async 'GET paka'(env, req) {
    const u = await who(env, req), l = (await env.DB.prepare('SELECT id,a,cur,n,sum,hid_a,hid_b FROM paka WHERE a=?1 OR b=?1 ORDER BY created DESC LIMIT 700').bind(u.id).all()).results;
    return { host: env.SHARE_HOST || '', list: l.map(p => { const me = p.a === u.id ? 'a' : 'b'; return { id: p.id, me, cur: p.cur, n: p.n, hid: !!p['hid_' + me], ...JSON.parse(p.sum) }; }) };
  },
  async 'GET paka/one'(env, req) {
    const u = await who(env, req), q = new URL(req.url).searchParams, id = key(q.get('id')); if (q.get('n')) { const p = await env.DB.prepare('SELECT a,b,n,link,blocked FROM paka WHERE id=?').bind(id).first(); if (!p) throw new Bad('none', 404); side(u, p); if (String(p.n) === q.get('n')) return { same: true, blocked: !!p.blocked }; }
    const B = await load(env, id); return give(B, side(u, B.book));
  },
  async 'POST paka/open'(env, req, b) {
    const u = await who(env, req), id = key(b.key), d = { title: text(b.title ?? '', 80), me: text(b.me, 60, 1), other: text(b.other, 60, 1), terms: 1 }, cur = text(b.cur, 6, 1); if (b.terms !== true || !CUR.test(cur)) throw new Bad('input');
    const old = await env.DB.prepare('SELECT a FROM paka WHERE id=?').bind(id).first(); if (old && old.a !== u.id) throw new Bad('input');
    if (!old) { await limit(env, 'pakanew:' + u.id, 30, 86400); if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM paka WHERE a=?').bind(u.id).first()).n >= BOOKS) throw new Bad('pkmany', 409); await env.DB.prepare('INSERT OR IGNORE INTO paka (id,a,cur,lang,invite,link,created) VALUES (?,?,?,?,?,?,?)').bind(id, u.id, cur, ['en', 'ar'].includes(b.lang) ? b.lang : 'bn', code(24), code(16), Date.now()).run(); }
    const B = await load(env, id); if (B.log.length) return give(B, side(u, B.book)); return give(await add2(env, id, d), 'a');
  },
  async 'GET paka/invite'(env, req) {
    const u = await who(env, req); await limit(env, 'pakainv:' + u.id, 60, 3600); const p = await env.DB.prepare('SELECT id,a,sum,n FROM paka WHERE invite=? AND b IS NULL').bind(doc(new URL(req.url).searchParams.get('t'))).first(); if (!p) throw new Bad('none', 404);
    const s = JSON.parse(p.sum); return { id: p.id, mine: p.a === u.id, title: s.t, from: s.a, you: s.b, lines: Math.max(0, p.n - 1) };
  },
  async 'POST paka/join'(env, req, b) {
    const u = await who(env, req); await calls(env, u); const name = text(b.name, 60, 1), t = doc(b.t); if (b.terms !== true || !t) throw new Bad('input');
    const p = await env.DB.prepare('SELECT id,a FROM paka WHERE invite=? AND b IS NULL').bind(t).first();
    if (!p) { const had = await env.DB.prepare('SELECT p.id FROM paka_log l JOIN paka p ON p.id=l.book WHERE l.key=? AND p.b=?').bind('join-' + t, u.id).first(); if (had) return give(await load(env, had.id), 'b'); throw new Bad('none', 404); } // যোগ হয়ে গিয়েছিল, শুধু উত্তরটি পৌঁছায়নি
    if (p.a === u.id) throw new Bad('input');
    // ডাকটি একবারই চলে: দুজন একসাথে চাপলে শিকলের trigger একজনকে ফেরায়, তখন সে দেখে জায়গাটি আর খালি নেই
    return give(await add(env, p.id, S => { if (S.book.b || S.book.invite !== t) throw new Bad('none', 404); return 'b'; }, 'join', 0, { me: name, terms: 1 }, 'join-' + t, () => [env.DB.prepare('UPDATE paka SET b=?, hid_b=0, invite=NULL WHERE id=? AND invite=? AND b IS NULL').bind(u.id, p.id, t)]), 'b');
  },
  async 'POST paka/add'(env, req, b) {
    const u = await who(env, req); await calls(env, u); const id = key(b.id), kind = b.kind, ref = b.ref ?? 0; if (!KINDS.has(kind) || !Number.isInteger(ref) || ref < 0) throw new Bad('input');
    const data = Object.hasOwn(DATA, kind) ? DATA[kind](b.data) : null, link = code(16), inv = code(24); let x;
    const B = await add(env, id, S => { x = side(u, S.book); if (kind === 'link' && S.book.blocked) throw new Bad('blocked', 403); return x; }, kind, ref, data, key(b.key), () => kind === 'link' ? [env.DB.prepare('UPDATE paka SET link=? WHERE id=? AND blocked=0').bind(link, id)] : kind === 'unjoin' ? [env.DB.prepare('UPDATE paka SET b=NULL, invite=? WHERE id=?').bind(inv, id)] : []);
    return give(B, x);
  },
  async 'POST paka/hide'(env, req, b) { const u = await who(env, req), p = await env.DB.prepare('SELECT a,b FROM paka WHERE id=?').bind(key(b.id)).first(); if (!p) throw new Bad('none', 404); await env.DB.prepare(`UPDATE paka SET hid_${side(u, p)}=? WHERE id=?`).bind(b.on === true ? 1 : 0, b.id).run(); return {}; },
  async 'POST admin/paka'(env, req, b) { await admin(env, req); if (typeof b.block !== 'boolean') throw new Bad('input'); if (!(await env.DB.prepare('UPDATE paka SET blocked=? WHERE link=?').bind(b.block ? 1 : 0, text(b.link, 16, 16)).run()).meta.changes) throw new Bad('none', 404); return {}; },
};
// খাতা খোলার প্রথম সারি; মাঝপথে নেট গেলে আবার চাপলে এখান থেকেই শেষ হয়
async function add2(env, id, d) {
  const salt = token(12), raw = JSON.stringify(d), at = Date.now(), r = { book: id, n: 1, kind: 'open', by: 'a', ref: 0, at, dig: sha(salt + '|' + raw), prev: '' }; r.hash = sha(R.line(r)); const s = R.apply(R.start(), r, d);
  try { await env.DB.batch([env.DB.prepare('INSERT INTO paka_log (book,n,kind,by,ref,at,dig,prev,hash,key) VALUES (?,1,?,?,0,?,?,?,?,?)').bind(id, 'open', 'a', at, r.dig, '', r.hash, 'open'), env.DB.prepare('INSERT INTO paka_text (book,n,salt,data) VALUES (?,1,?,?)').bind(id, salt, raw), env.DB.prepare('UPDATE paka SET n=1, head=?, sum=? WHERE id=?').bind(r.hash, sumOf(s), id)]); } catch (e) { if (!/paka: chain|UNIQUE/.test(e.message)) throw e; }
  return load(env, id);
}
// অ্যাকাউন্ট মোছার পর: যে খাতায় আর কোনো মানুষ নেই শুধু সেগুলো মোছে। অন্যজন থাকলে খাতা থাকে
export async function forget(env, user) {
  const L = 'SELECT p.id FROM paka p WHERE (p.a=?1 OR p.b=?1) AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=p.a OR u.id=p.b)';
  await env.DB.batch(['paka_text WHERE book', 'paka_log WHERE book', 'paka WHERE id'].map(t => env.DB.prepare(`DELETE FROM ${t} IN (${L})`).bind(user)));
}

/* ---------- বাইরের পাতা: ilmdaftar.pages.dev/k/… শুধু পড়া যায়, কোনো জাভাস্ক্রিপ্ট নেই ---------- */
const LOC = { bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' }, dir = s => { const d = dirOf(s); return d ? ` dir="${d}"` : ''; };
export async function page(env, link, req) {
  const p = await env.DB.prepare('SELECT id FROM paka WHERE link=? AND blocked=0').bind(link).first(); if (!p) return lost(env);
  const Z = zoneOf(req), { book, st: s } = await load(env, p.id), l = book.lang, t = (k, a, b) => esc(say(l, k, a, b)), nm = x => s.names[x], when = (ts, short) => new Intl.DateTimeFormat(LOC[l], { day: 'numeric', month: 'long', year: 'numeric', ...(!short && { hour: 'numeric', minute: '2-digit' }), timeZone: short === 'day' ? 'UTC' : Z.tz }).format(ts), time = ts => `<time datetime="${new Date(ts).toISOString()}">${when(ts)}</time>`;
  const money = v => esc(book.cur + ' ' + new Intl.NumberFormat(LOC[l], { minimumFractionDigits: v % 100 ? 2 : 0 }).format(Math.abs(v) / 100)), bal = R.balance(s), wait = s.list.filter(R.open).length;
  const chip = (k, c) => `<span class="ch ${c}">${t(k)}</span>`, body = d => !d ? '' : `${d.dir ? `<strong class="am">${money(d.amt)}</strong><p class="wh">${d.dir === 'ab' ? t('sGave', nm('a'), nm('b')) : t('sGave', nm('b'), nm('a'))}</p>` : ''}${d.note ? `<p class="nt"${dir(d.note)}>${esc(d.note)}</p>` : ''}${d.day ? `<p class="dt">${t('happened')}: ${when(Date.parse(d.day), 'day')}</p>` : ''}`;
  const one = e => { const cov = e.hid && !e.wiped, top = e.wiped ? chip('wiped', 'g') : cov ? chip('hidden', 'r') : e.dead ? chip('stFixed', 'g') : e.st === 'ok' ? chip(e.pend ? 'stPend' : 'stOk', e.pend ? 'w' : 'o') : e.st === 'no' ? chip('stNo', 'r') : chip('stWait', 'w');
    return [e.n, `<li class="e${e.dead || e.wiped ? ' old' : ''}">${top}${e.old ? chip('stFix', 'g') : ''}${e.wiped || cov ? '' : `<div class="bd">${body(e.d)}</div>`}<p class="dt">${t('sWord', nm(e.by))}: ${time(e.at)}</p>${e.st === 'ok' ? `<p class="dt">${t('stOk')}: ${time(e.when)}</p>` : ''}${e.st === 'no' ? `<p class="dt">${t('no')}: ${time(e.when)}${e.why && !cov && !e.wiped ? `<br><span${dir(e.why)}>${esc(e.why)}</span>` : ''}</p>` : ''}${e.wiped ? `<p class="dt">${t('wiped')}: ${time(e.wiped)}</p>` : ''}</li>`]; };
  const evs = s.ev.map(v => [v.n, `<li class="v"><p>${t('ev' + v.kind[0].toUpperCase() + v.kind.slice(1), v.kind === 'join' || v.kind === 'open' ? (v.name || nm(v.by)) : nm(v.by))}</p>${time(v.at)}</li>`]), all = [...s.list.map(one), ...evs].sort((a, b) => b[0] - a[0]).map(x => x[1]).join('');
  const title = s.title || `${nm('a')}, ${nm('b')}`, res = bal ? t('from', bal > 0 ? nm('b') : nm('a'), bal > 0 ? nm('a') : nm('b')) : t('evenBoth');
  const out = shell(env, l, { title, desc: say(l, 'pubT'), path: '/k/' + link, cls: 'paka', body: `<main><header><p class="kd">${t('pubT')}</p><h1${dir(title)}>${esc(title)}</h1></header><section class="bal"><p>${res}</p>${bal ? `<strong>${money(bal)}</strong>` : ''}${wait ? `<small>${t('waitSum', new Intl.NumberFormat(LOC[l]).format(wait))}</small>` : ''}${s.closed ? `<small>${t('closed')}, ${when(s.closed)}</small>` : ''}</section><p class="pw">${t('pubW')}</p><details class="tz"><summary>${t('zone', landName(l, Z))} <b>${t('zoneGo')}</b></summary><nav>${lands(l).map(x => `<a href="?tz=${x.tz}"${x.tz === Z.tz ? ' aria-current="true"' : ''} rel="nofollow">${esc(x.name)}</a>`).join('')}</nav></details><h2>${t('history')}</h2><ol class="led">${all}</ol><section class="sl"><p>${t('sealCode')}</p><code dir="ltr">${sealOf(book.head)}</code><p>${t('terms')}</p><p>${t('legal')}</p></section></main>` }); if (Z.save) out.headers.append('set-cookie', keepZone(Z)); return out;
}
export const sealOf = h => h.slice(0, 16).toUpperCase().match(/.{4}/g).join(' ');
