// পাকা নোট: দুজনের লেনদেনের খাতা। এখানে শুধু যোগ করার পথ আছে, বদলানো বা মোছার কোনো পথ নেই (ডাটাবেসের trigger-ও আটকায়)।
// অ্যাডমিনের জন্য একটিই কাজ: গুরুতর বেআইনি হলে বাইরের লিঙ্ক বন্ধ করা। খাতার লেখা অ্যাডমিন পাতায় আসে না।
import { randomInt } from 'node:crypto';
import { Bad, text, limit, sha, token, newLink } from './util.js';
import { who } from './auth.js';
import { admin } from './pay.js';
import { logged } from './admins.js';
import { shell, lost } from './share.js';
import { esc, dirOf } from './html.js';
import { zoneOf, landName, lands, keepZone } from './zone.js';
import { told } from './dak.js';
import * as R from '../src/paka-rules.js';
import { say, dur } from '../src/paka-words.js';
import { dmy } from '../src/tarikh.js';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', code = n => Array.from({ length: n }, () => ABC[randomInt(ABC.length)]).join('');
const CUR = /^[^\s\d<>"'&]{1,6}$/u, KEY = /^[\w-]{16,64}$/, BOOKS = 300, LINES = 5000, DAY = 864e5;
const key = v => { if (typeof v !== 'string' || !KEY.test(v)) throw new Bad('input'); return v; };
async function load(env, id) {
  const [p, l, x] = await env.DB.batch([env.DB.prepare('SELECT p.*, ua.username AS ua, ub.username AS ub, ua.id IS NOT NULL AS ha, ub.id IS NOT NULL AS hb FROM paka p LEFT JOIN users ua ON ua.id=p.a LEFT JOIN users ub ON ub.id=p.b WHERE p.id=?').bind(id), env.DB.prepare('SELECT n,kind,by,ref,at,dig,prev,hash,key FROM paka_log WHERE book=? ORDER BY n').bind(id), env.DB.prepare('SELECT n,salt,data FROM paka_text WHERE book=?').bind(id)]);
  const book = p.results[0]; if (!book) throw new Bad('none', 404); const words = Object.fromEntries(x.results.map(t => [t.n, { salt: t.salt, raw: t.data, d: JSON.parse(t.data) }]));
  return { book, log: l.results, words, st: R.fold(l.results, words) };
}
// v2.34-এর আগের অ্যাপ 'অন্যান্য' চেনে না। ভুল পাওনা দেখানোর চেয়ে খাতা না খোলা ভালো
const fit = (S, v) => { if (!(Number(v) >= 2) && R.news(S.st)) throw new Bad('pkold', 426); return S; };
const OLD = { bn: 'অ্যাপ বন্ধ করে আবার খুলুন, নতুন সংস্করণ লাগবে', en: 'Close and reopen the app to update', ar: 'أغلق التطبيق وافتحه من جديد للتحديث' };
const side = (u, book) => { const x = book.a === u.id ? 'a' : book.b === u.id ? 'b' : ''; if (!x) throw new Bad('none', 404); return x; };
const sumOf = s => JSON.stringify({ t: s.title, a: s.names.a, b: s.names.b, j: s.joined, bal: R.balance(s), ta: R.todo(s, 'a'), tb: R.todo(s, 'b'), c: s.closed, at: s.last, ...(s.type === 'staff' && { y: 'staff', ...(R.news(s) && { x: 1 }), ms: Object.fromEntries([...new Set(s.list.filter(e => e.d?.day && e.d.k !== 'pay' && e.d.k !== 'word').map(e => e.d.day.slice(0, 7)))].sort().slice(-3).map(m => [m, R.month(s, m)])) }) });
// খাতার শেষে এক সারি যোগ। একই মুহূর্তে অন্যজন লিখলে trigger ফিরিয়ে দেয়, তখন নতুন অবস্থা পড়ে নিয়ম আবার মিলিয়ে দেখা হয়
const add = (env, id, me, kind, ref, data, k, extra) => adds(env, id, me, [{ kind, ref, data, k }], extra);
async function adds(env, id, me, ops, extra = () => []) { // কয়েকটি কাজ একসাথে হলে হয় সব বসে, নয় একটিও না
  for (let i = 0; i < 6; i++) {
    const B = await load(env, id), x = typeof me === 'function' ? me(B) : me, had = new Set(B.log.map(r => r.key)), left = ops.filter(o => !had.has(o.k)); if (!left.length) return B; // একই সেভ দুবার এলে দ্বিতীয়বার কিছু হয় না
    if (B.log.length + left.length > LINES) throw new Bad('pkmany', 409); const Q = []; let n = B.book.n, head = B.book.head;
    for (const { kind, ref, data: d0, k } of left) {
      const bad = kind === 'join' ? '' : R.check(B.st, x, kind, ref, d0); if (bad) throw new Bad(bad, 409); const data = kind === 'month_ask' ? { m: d0.m, ...R.month(B.st, d0.m) } : d0; n++;
      const at = Math.max(Date.now(), B.st.last + 1), salt = data ? token(12) : '', raw = data ? JSON.stringify(data) : '', dig = data ? sha(salt + '|' + raw) : '', r = { book: id, n, kind, by: x, ref, at, dig, prev: head }; r.hash = head = sha(R.line(r)); R.apply(B.st, r, data);
      Q.push(env.DB.prepare('INSERT INTO paka_log (book,n,kind,by,ref,at,dig,prev,hash,key) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id, n, kind, x, ref, at, dig, r.prev, r.hash, k));
      if (data) Q.push(env.DB.prepare('INSERT INTO paka_text (book,n,salt,data) VALUES (?,?,?,?)').bind(id, n, salt, raw)); if (kind === 'wipe_ok') Q.push(env.DB.prepare('DELETE FROM paka_text WHERE book=? AND n=?').bind(id, ref));
      Q.push(env.DB.prepare('UPDATE paka SET n=?, head=?, sum=? WHERE id=?').bind(n, r.hash, sumOf(B.st), id));
    }
    try { await env.DB.batch([...Q, ...extra(B)]); } catch (e) { if (/paka: chain|UNIQUE/.test(e.message)) continue; throw e; }
    return { ...await load(env, id), fresh: left.length }; // fresh: এবার সত্যিই নতুন কয়টি বসল, শুধু তখনই ডাক যায়
  }
  throw new Bad('pklate', 409);
}
const give = ({ book, log, words }, x) => ({ book: { id: book.id, me: x, cur: book.cur, n: book.n, head: book.head, link: book.link, type: book.type, pub: !!book.pub, blocked: !!book.blocked, invite: x === 'a' && !book.b ? book.invite : null, un: { a: book.ua, b: book.ub }, gone: { a: !book.ha, b: !!book.b && !book.hb }, hid: !!book['hid_' + x], mute: !!book['mute_' + x] }, log: log.map(({ key, ...r }) => r), text: Object.fromEntries(Object.entries(words).map(([n, t]) => [n, { salt: t.salt, raw: t.raw }])) });
const line = d => { d = R.clean(d); if (!d) throw new Bad('input'); if (d.day && Date.parse(d.day) > Date.now() + DAY) throw new Bad('input'); return d; }; // পূর্বের দেশে তারিখ আগে বদলায়, তাই এক দিন ছাড়
const DATA = { new: line, fix: line, no: d => ({ why: text(d?.why ?? '', 200) }), month_ask: d => { const m = d?.m; if (typeof m !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) throw new Bad('input'); const [y, k] = m.split('-').map(Number); if (Date.UTC(y, k) - 14 * 36e5 > Date.now()) throw new Bad('pkearly', 409); return { m }; },
  rate: d => { const r = R.rates(d), f = d?.from; if (!r || typeof f !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(f) || !(Date.parse(f) > Date.now() - 14 * 36e5 && Date.parse(f) < Date.now() + 62 * DAY)) throw new Bad('input'); return { ...r, from: f }; } }, KINDS = new Set(['new', 'fix', 'ok', 'no', 'hide', 'wipe_ask', 'wipe_ok', 'wipe_no', 'close_ask', 'close_ok', 'close_no', 'unjoin', 'link', 'rate', 'month_ask', 'month_ok', 'month_no', 'pub_on', 'pub_off']);
const calls = (env, u) => limit(env, 'paka:' + u.id, 300, 3600);
const doc = v => { v = typeof v === 'string' ? v : ''; return KEY.test(v) ? v : ''; };

export const routes = {
  async 'GET paka'(env, req) {
    const u = await who(env, req), l = (await env.DB.prepare('SELECT id,a,cur,n,sum,lang,hid_a,hid_b FROM paka WHERE a=?1 OR b=?1 ORDER BY created DESC LIMIT 700').bind(u.id).all()).results, now = Number(new URL(req.url).searchParams.get('v')) >= 2;
    return { host: env.SHARE_HOST || '', list: l.map(p => { const me = p.a === u.id ? 'a' : 'b'; const s = JSON.parse(p.sum); if (s.x && !now) Object.assign(s, { t: OLD[p.lang] || OLD.bn, ms: {}, ta: 0, tb: 0 }); return { id: p.id, me, cur: p.cur, n: p.n, hid: !!p['hid_' + me], ...s }; }) };
  },
  async 'GET paka/one'(env, req) {
    const u = await who(env, req), q = new URL(req.url).searchParams, id = key(q.get('id')); if (q.get('n')) { const p = await env.DB.prepare('SELECT a,b,n,link,blocked FROM paka WHERE id=?').bind(id).first(); if (!p) throw new Bad('none', 404); side(u, p); if (String(p.n) === q.get('n')) return { same: true, blocked: !!p.blocked }; }
    const B = await load(env, id), x = side(u, B.book); return give(fit(B, q.get('v')), x);
  },
  async 'POST paka/open'(env, req, b) {
    const u = await who(env, req), id = key(b.key), d = { title: text(b.title ?? '', 80), me: text(b.me, 60, 1), other: text(b.other, 60, 1), terms: 1, ...(b.type === 'staff' && { type: 'staff', ...(R.rates(b) || (() => { throw new Bad('input'); })()) }) }, cur = text(b.cur, 6, 1); if (b.terms !== true || !CUR.test(cur)) throw new Bad('input');
    const old = await env.DB.prepare('SELECT a FROM paka WHERE id=?').bind(id).first(); if (old && old.a !== u.id) throw new Bad('input');
    if (!old) { await limit(env, 'pakanew:' + u.id, 30, 86400); if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM paka WHERE a=?').bind(u.id).first()).n >= BOOKS) throw new Bad('pkmany', 409); await env.DB.prepare('INSERT OR IGNORE INTO paka (id,a,cur,lang,invite,link,created,type,pub) VALUES (?,?,?,?,?,?,?,?,?)').bind(id, u.id, cur, ['en', 'ar'].includes(b.lang) ? b.lang : 'bn', code(24), await newLink(env), Date.now(), d.type || 'duo', d.type ? 0 : 1).run(); }
    const B = await load(env, id); if (B.log.length) return give(B, side(u, B.book)); return give(await add2(env, id, d), 'a');
  },
  async 'GET paka/invite'(env, req) {
    const u = await who(env, req); await limit(env, 'pakainv:' + u.id, 60, 3600); const p = await env.DB.prepare('SELECT id,a,sum,n FROM paka WHERE invite=? AND b IS NULL').bind(doc(new URL(req.url).searchParams.get('t'))).first(); if (!p) throw new Bad('none', 404);
    const s = JSON.parse(p.sum); return { id: p.id, staff: s.y === 'staff', mine: p.a === u.id, title: s.t, from: s.a, you: s.b, lines: Math.max(0, p.n - 1) };
  },
  async 'POST paka/join'(env, req, b, ctx) {
    const u = await who(env, req); await calls(env, u); const name = text(b.name, 60, 1), t = doc(b.t); if (b.terms !== true || !t) throw new Bad('input');
    const p = await env.DB.prepare('SELECT id,a FROM paka WHERE invite=? AND b IS NULL').bind(t).first();
    if (!p) { const had = await env.DB.prepare('SELECT p.id FROM paka_log l JOIN paka p ON p.id=l.book WHERE l.key=? AND p.b=?').bind('join-' + t, u.id).first(); if (had) return give(await load(env, had.id), 'b'); throw new Bad('none', 404); } // যোগ হয়ে গিয়েছিল, শুধু উত্তরটি পৌঁছায়নি
    if (p.a === u.id) throw new Bad('input');
    // ডাকটি একবারই চলে: দুজন একসাথে চাপলে শিকলের trigger একজনকে ফেরায়, তখন সে দেখে জায়গাটি আর খালি নেই
    const B = await add(env, p.id, S => { if (S.book.b || S.book.invite !== t) throw new Bad('none', 404); fit(S, b.v); return 'b'; }, 'join', 0, { me: name, terms: 1 }, 'join-' + t, () => [env.DB.prepare('UPDATE paka SET b=?, hid_b=0, invite=NULL WHERE id=? AND invite=? AND b IS NULL').bind(u.id, p.id, t)]); if (B.fresh) ctx.waitUntil(told(env, B, 'b', 'join')); return give(B, 'b');
  },
  async 'POST paka/add'(env, req, b, ctx) {
    const u = await who(env, req); await calls(env, u); const id = key(b.id), kind = b.kind, ref = b.ref ?? 0; if (!KINDS.has(kind) || !Number.isInteger(ref) || ref < 0) throw new Bad('input');
    const data = Object.hasOwn(DATA, kind) ? DATA[kind](b.data) : null, link = await newLink(env), inv = code(24); let x;
    const B = await add(env, id, S => { x = side(u, S.book); if (kind === 'link' && S.book.blocked) throw new Bad('blocked', 403); fit(S, b.v); return x; }, kind, ref, data, key(b.key), () => kind === 'link' ? [env.DB.prepare('UPDATE paka SET link=? WHERE id=? AND blocked=0').bind(link, id)] : kind === 'unjoin' ? [env.DB.prepare('UPDATE paka SET b=NULL, invite=? WHERE id=?').bind(inv, id)] : /^pub_/.test(kind) ? [env.DB.prepare('UPDATE paka SET pub=? WHERE id=?').bind(kind === 'pub_on' ? 1 : 0, id)] : []);
    if (B.fresh) ctx.waitUntil(told(env, B, x, kind, data)); return give(B, x);
  },
  async 'POST paka/okall'(env, req, b, ctx) { // মালিক একসাথে অনেকগুলো মেনে নেন; যা দেখেছেন ঠিক সেগুলোই, পরে আসা কিছু নয়
    const u = await who(env, req); await calls(env, u); const id = key(b.id), k = text(b.key, 40, 16); if (!KEY.test(k) || !Array.isArray(b.refs) || !b.refs.length || b.refs.length > 15 || new Set(b.refs).size !== b.refs.length || !b.refs.every(n => Number.isInteger(n) && n > 0)) throw new Bad('input'); let x;
    const B = await adds(env, id, S => { x = side(u, S.book); fit(S, b.v); return x; }, b.refs.map(ref => ({ kind: 'ok', ref, data: null, k: `${k}-${ref}` }))); if (B.fresh) ctx.waitUntil(told(env, B, x, 'ok', null, b.refs.length)); return give(B, x);
  },
  async 'POST paka/hide'(env, req, b) { const u = await who(env, req), p = await env.DB.prepare('SELECT a,b FROM paka WHERE id=?').bind(key(b.id)).first(); if (!p) throw new Bad('none', 404); await env.DB.prepare(`UPDATE paka SET hid_${side(u, p)}=? WHERE id=?`).bind(b.on === true ? 1 : 0, b.id).run(); return {}; },
  async 'POST admin/paka'(env, req, b) { const a = await admin(env, req, 'help'); if (typeof b.block !== 'boolean') throw new Bad('input'); if (!(await env.DB.prepare('UPDATE paka SET blocked=? WHERE link=?').bind(b.block ? 1 : 0, text(b.link, 8, 8)).run()).meta.changes) throw new Bad('none', 404); await logged(env, a, b.block ? 'paka' : 'pakaok', b.link); return {}; },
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

/* ---------- বাইরের পাতা: notes.ilmchat.com/<নম্বর>, শুধু পড়া যায়, কোনো জাভাস্ক্রিপ্ট নেই ---------- */
const LOC = { bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' }, dir = s => { const d = dirOf(s); return d ? ` dir="${d}"` : ''; };
export async function page(env, link, req) {
  const p = await env.DB.prepare('SELECT id FROM paka WHERE link=? AND blocked=0 AND pub=1').bind(link).first(); if (!p) return lost(env);
  const Z = zoneOf(req), { book, st: s } = await load(env, p.id), l = book.lang, t = (k, a, b) => esc(say(l, k, a, b)), nm = x => s.names[x], when = (ts, short) => dmy(l, ts, { tz: short === 'day' ? 'UTC' : Z.tz }) + (short ? '' : ', ' + new Intl.DateTimeFormat(LOC[l], { hour: 'numeric', minute: '2-digit', timeZone: Z.tz }).format(ts)), time = ts => `<time datetime="${new Date(ts).toISOString()}">${when(ts)}</time>`;
  const money = v => esc(book.cur + ' ' + new Intl.NumberFormat(LOC[l], { minimumFractionDigits: v % 100 ? 2 : 0 }).format(Math.abs(v) / 100)), bal = R.balance(s), wait = s.list.filter(R.open).length;
  const chip = (k, c) => `<span class="ch ${c}">${t(k)}</span>`, body = (d, e) => !d ? '' : d.k ? work(d, e) : `${d.dir ? `<strong class="am">${money(d.amt)}</strong><p class="wh">${d.dir === 'ab' ? t('sGave', nm('a'), nm('b')) : t('sGave', nm('b'), nm('a'))}</p>` : ''}${d.note ? `<p class="nt"${dir(d.note)}>${esc(d.note)}</p>` : ''}${d.day ? `<p class="dt">${t('happened')}: ${when(Date.parse(d.day), 'day')}</p>` : ''}`;
  const nf = v => new Intl.NumberFormat(LOC[l]).format(v), clock = v => new Intl.DateTimeFormat(LOC[l], { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(Date.parse('2026-01-01T' + v + ':00Z')), mon = m => new Intl.DateTimeFormat(LOC[l], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(m + '-01')), tk = v => new Intl.NumberFormat(LOC[l], { minimumFractionDigits: v % 100 ? 2 : 0 }).format(v / 100), staff = s.type === 'staff';
  function work(d, e) { const v = R.worth(e); return `<strong class="am">${d.k === 'ot' ? esc(dur(l, d.min, nf)) : d.k === 'del' ? t('nDel', nf(d.cnt)) : d.k === 'pay' || d.k === 'oth' ? (d.sg === 'cut' ? '− ' : '') + money(d.amt) : ''}</strong><p class="wh">${d.k === 'ot' ? `${t('ot')}, ${clock(d.from)} – ${clock(d.to)}` : d.k === 'pay' ? t('paid', nm('a')) : d.k === 'oth' ? `<bdi>${esc(d.what)}</bdi>, ${t(d.sg === 'add' ? 'othAdd' : 'othCut', nm('b'))}` : ''}${v && d.k !== 'oth' ? `${d.k === 'ot' ? ', ' : ''}${money(v)}` : ''}</p>${d.note ? `<p class="nt"${dir(d.note)}>${esc(d.note)}</p>` : ''}${d.day ? `<p class="dt">${t(d.k === 'pay' ? 'pDay' : d.k === 'word' || d.k === 'oth' ? 'day' : 'kDay')}: ${when(Date.parse(d.day), 'day')}</p>` : ''}`; }
  const evText = v => v.kind === 'rate' ? `${t('evRate', nm(v.by), when(Date.parse(v.rate.from), 'day'))}: ${t('ot')} ${tk(v.rate.ot)}, ${t('del')} ${tk(v.rate.del)}` : v.m ? `${t('ev' + v.kind[0].toUpperCase() + v.kind.slice(1), nm(v.by), mon(v.m.m))}${v.kind === 'month_ok' ? `: ${esc(dur(l, v.m.min, nf))}, ${t('nDel', nf(v.m.cnt))}${v.m.sum ? ', ' + money(v.m.sum) : ''}${v.m.more ? `, ${t('oth')} ${v.m.more < 0 ? '−' : '+'} ${money(v.m.more)}` : ''}` : ''}` : '';
  const one = e => { const cov = e.hid && !e.wiped, top = e.wiped ? chip('wiped', 'g') : cov ? chip('hidden', 'r') : e.dead ? chip('stFixed', 'g') : e.st === 'ok' ? chip(e.pend ? 'stPend' : 'stOk', e.pend ? 'w' : 'o') : e.st === 'no' ? chip('stNo', 'r') : chip('stWait', 'w');
    return [e.n, `<li class="e${e.dead || e.wiped ? ' old' : ''}">${top}${e.old ? chip('stFix', 'g') : ''}${e.wiped || cov ? '' : `<div class="bd">${body(e.d, e)}</div>`}<p class="dt">${t('sWord', nm(e.by))}: ${time(e.at)}</p>${e.st === 'ok' ? `<p class="dt">${t('stOk')}: ${time(e.when)}</p>` : ''}${e.st === 'no' ? `<p class="dt">${t('no')}: ${time(e.when)}${e.why && !cov && !e.wiped ? `<br><span${dir(e.why)}>${esc(e.why)}</span>` : ''}</p>` : ''}${e.wiped ? `<p class="dt">${t('wiped')}: ${time(e.wiped)}</p>` : ''}</li>`]; };
  const evs = s.ev.map(v => [v.n, `<li class="v"><p>${evText(v) || t('ev' + v.kind[0].toUpperCase() + v.kind.slice(1), v.kind === 'join' || v.kind === 'open' ? (v.name || nm(v.by)) : nm(v.by))}</p>${time(v.at)}</li>`]), all = [...s.list.map(one), ...evs].sort((a, b) => b[0] - a[0]).map(x => x[1]).join('');
  const title = s.title && staff ? `${nm('b')}, ${s.title}` : s.title || `${nm('a')}, ${nm('b')}`, res = staff ? t(bal < 0 ? 'due' : bal ? 'over' : 'clear') : bal ? t('from', bal > 0 ? nm('b') : nm('a'), bal > 0 ? nm('a') : nm('b')) : t('evenBoth');
  const out = shell(env, l, { title, desc: say(l, staff ? 'pubK' : 'pubT'), path: '/' + link, cls: 'paka', body: `<main><header><p class="kd">${t(staff ? 'pubK' : 'pubT')}</p><h1${dir(title)}>${esc(title)}</h1></header><section class="bal"><p>${res}</p>${bal ? `<strong>${money(bal)}</strong>` : ''}${wait ? `<small>${t('waitSum', new Intl.NumberFormat(LOC[l]).format(wait))}</small>` : ''}${s.closed ? `<small>${t('closed')}, ${when(s.closed)}</small>` : ''}</section><p class="pw">${t('pubW')}</p><details class="tz"><summary>${t('zone', landName(l, Z))} <b>${t('zoneGo')}</b></summary><nav>${lands(l).map(x => `<a href="?tz=${x.tz}"${x.tz === Z.tz ? ' aria-current="true"' : ''} rel="nofollow">${esc(x.name)}</a>`).join('')}</nav></details><h2>${t('history')}</h2><ol class="led">${all}</ol><section class="sl"><p>${t('sealCode')}</p><code dir="ltr">${sealOf(book.head)}</code><p>${t('terms')}</p><p>${t('legal')}</p></section></main>` }); if (Z.save) out.headers.append('set-cookie', keepZone(Z)); return out;
}
export const sealOf = h => h.slice(0, 16).toUpperCase().match(/.{4}/g).join(' ');
