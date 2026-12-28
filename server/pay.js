// পেইড প্ল্যান: ব্যবহারকারী বিকাশ/নগদ/ব্যাংকে পাঠিয়ে TrxID দেন, অ্যাডমিন মিলিয়ে অনুমোদন করেন
import { Bad, settings, text, limit, quota, PLANS, FOREVER } from './util.js';
import { who } from './auth.js';
import { notice } from './mail.js';
import { gate, logged, tell, shield } from './admins.js';

export const admin = async (env, req, need) => gate(env, await who(env, req), need);
const METHODS = ['bkash', 'nagad', 'bank'];
export function addMonths(ts, n) { const d = new Date(ts), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d.getTime(); }
// মেয়াদ বাড়ানো: বাকি মেয়াদের সাথে যোগ হয়, আজীবন হলে আর বদলায় না
export const extend = (till, id) => { const p = PLANS.find(x => x[0] === id); if (!p) throw new Bad('input'); return till >= FOREVER || !p[1] ? FOREVER : addMonths(Math.max(Date.now(), till), p[1]); };

const moon = x => Object.fromEntries(['BD', 'SA', 'IN', 'PK'].map(k => { const v = x?.[k]; if (!Number.isInteger(v) || v < -3 || v > 3) throw new Bad('input'); return [k, v]; }));
export const routes = {
  async 'GET plan'(env, req) {
    const u = await who(env, req), s = await settings(env), mine = (await env.DB.prepare('SELECT plan,months,price,method,trx,status,note,created FROM payments WHERE user=? ORDER BY created DESC LIMIT 10').bind(u.id).all()).results;
    return { freeMB: s.freeMB, paidMB: s.paidMB, plans: s.plans.filter(p => p.price), methods: METHODS.filter(m => s[m]).map(m => ({ id: m, to: s[m] })), mine, used: u.used, quota: quota(u, s), paidUntil: u.paid_until };
  },
  async 'POST pay'(env, req, b, ctx) {
    const u = await who(env, req), s = await settings(env), p = s.plans.find(x => x.id === b.plan && x.price); if (!p || !METHODS.includes(b.method) || !s[b.method]) throw new Bad('input');
    await limit(env, 'pay:' + u.id, 10, 86400);
    const trx = text(b.trx, 60, 4).toUpperCase().replace(/\s+/g, ''), sender = text(b.sender, 60, 3); if (!/^[A-Z0-9/_-]{4,60}$/.test(trx)) throw new Bad('trx');
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE user=? AND status='pending'").bind(u.id).first(); if (n.n >= 3) throw new Bad('pending', 409);
    try { await env.DB.prepare('INSERT INTO payments (id,user,plan,months,price,method,trx,sender,created) VALUES (?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), u.id, p.id, p.months, p.price, b.method, trx, sender, Date.now()).run(); } catch { throw new Bad('trxused', 409); }
    ctx.waitUntil(tell(env, `নতুন পেমেন্ট: ${p.price} (${b.method})`, `ব্যবহারকারী: ${u.username || u.name || u.email}\nTrxID: ${trx}\nপ্রেরক: ${sender}\n\nঅ্যাপের অ্যাডমিন পাতা থেকে মিলিয়ে অনুমোদন করুন।`));
    return {};
  },
  async 'GET admin'(env, req) {
    const a = await admin(env, req, 'help'), [p, c] = await env.DB.batch([env.DB.prepare("SELECT p.*, u.username, u.name, u.email FROM payments p LEFT JOIN users u ON u.id=p.user ORDER BY p.status='pending' DESC, p.created DESC LIMIT 100"), env.DB.prepare('SELECT COUNT(*) AS users, COALESCE(SUM(used),0) AS used, COALESCE(SUM(paid_until>?1),0) AS paid, COALESCE(SUM(seen>?1-604800000),0) AS week FROM users').bind(Date.now())]);
    if (a.role === 'help') return { role: 'help', payments: p.results }; // সহকারী শুধু পেমেন্টই পান
    const b = await env.DB.prepare("SELECT v FROM settings WHERE k='backup'").first();
    return { role: a.role, payments: p.results, stats: c.results[0], settings: await settings(env), backup: b ? JSON.parse(b.v) : null };
  },
  // মেটানো পেমেন্ট: TrxID, প্রেরকের নম্বর বা ইউজারনেমের শুরু দিয়ে খোঁজা যায়
  async 'GET admin/pays'(env, req) {
    await admin(env, req, 'help'); const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 60).replace(/[\\%_]/g, '\\$&') + '%';
    return { list: (await env.DB.prepare("SELECT p.id,p.plan,p.price,p.method,p.trx,p.sender,p.status,p.note,p.created,p.decided,u.username,u.name,u.email FROM payments p LEFT JOIN users u ON u.id=p.user WHERE p.status!='pending' AND (p.trx LIKE ?1 ESCAPE '\\' OR p.sender LIKE ?1 ESCAPE '\\' OR u.username LIKE ?1 ESCAPE '\\') ORDER BY p.decided DESC LIMIT 60").bind(q).all()).results };
  },
  async 'GET admin/users'(env, req) { // শুধু অ্যাকাউন্টের তথ্য; নোটের লেখা অ্যাডমিনও দেখতে পান না
    await admin(env, req); const q = (new URL(req.url).searchParams.get('q') || '').toLowerCase().slice(0, 100).replace(/[\\%_]/g, '\\$&') + '%';
    return { list: (await env.DB.prepare("SELECT id,username,name,email,email_ok,used,paid_until,room,blocked,created,seen FROM users WHERE username LIKE ?1 ESCAPE '\\' OR email LIKE ?1 ESCAPE '\\' ORDER BY created DESC LIMIT 50").bind(q).all()).results };
  },
  async 'POST admin/decide'(env, req, b, ctx) {
    const a = await admin(env, req, 'help'), ok = b.ok === true, now = Date.now();
    if (a.role === 'help' && (await env.DB.prepare('SELECT user FROM payments WHERE id=?').bind(text(b.id, 40)).first())?.user === a.id) throw new Bad('own', 403); // নিজের পেমেন্ট নিজে অনুমোদন নয়
    const p = await env.DB.prepare("UPDATE payments SET status=?, note=?, decided=? WHERE id=? AND status='pending' RETURNING *").bind(ok ? 'approved' : 'rejected', text(b.note || '', 200), now, text(b.id, 40)).first(); if (!p) throw new Bad('none', 404);
    const u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(p.user).first();
    if (ok && u) await env.DB.prepare('UPDATE users SET paid_until=? WHERE id=?').bind(extend(u.paid_until, p.plan), u.id).run();
    await logged(env, a, ok ? 'payok' : 'payno', `${u?.username || u?.email || '?'}, ${p.plan}, ${p.price}, TrxID ${p.trx}`);
    if (u?.email_ok) ctx.waitUntil(notice(env, u.email, ok ? 'পেইড প্ল্যান চালু হয়েছে' : 'পেমেন্টটি মেলেনি', ok ? `আপনার পেমেন্ট (${p.trx}) পাওয়া গেছে। প্ল্যান এখন চালু।` : `TrxID ${p.trx} মেলানো যায়নি। ${p.note}`).catch(e => console.error('mail', e.code || e.message)));
    return {};
  },
  async 'POST admin/user'(env, req, b) {
    const a = await admin(env, req), id = text(b.id, 40), name = await env.DB.prepare('SELECT COALESCE(username,email,name) AS n FROM users WHERE id=?').bind(id).first(); await shield(env, a, id);
    if (b.plan != null) { const u = await env.DB.prepare('SELECT paid_until FROM users WHERE id=?').bind(id).first(); if (!u) throw new Bad('none', 404); await env.DB.prepare('UPDATE users SET paid_until=? WHERE id=?').bind(b.plan === 'off' ? 0 : extend(u.paid_until, b.plan), id).run(); await logged(env, a, 'plan', `${name?.n}, ${b.plan}`); }
    if (b.room !== undefined) { if (b.room !== null && (!Number.isInteger(b.room) || b.room < 1 || b.room > 1e6)) throw new Bad('input'); if (!(await env.DB.prepare('UPDATE users SET room=? WHERE id=?').bind(b.room, id).run()).meta.changes) throw new Bad('none', 404); await logged(env, a, 'room', `${name?.n}, ${b.room ?? '-'} MB`); }
    if (typeof b.blocked === 'boolean') { if (id === a.id) throw new Bad('input'); await env.DB.prepare('UPDATE users SET blocked=? WHERE id=?').bind(b.blocked ? 1 : 0, id).run(); await logged(env, a, b.blocked ? 'block' : 'unblock', name?.n); }
    return {};
  },
  async 'GET hijri'(env) { return new Response(JSON.stringify({ hijri: (await settings(env)).hijri }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } }); },
  async 'POST admin/settings'(env, req, b) {
    const a = await admin(env, req), mb = v => { if (!Number.isInteger(v) || v < 1 || v > 1e6) throw new Bad('input'); return v; };
    const s = { freeMB: mb(b.freeMB), paidMB: mb(b.paidMB), bkash: text(b.bkash, 60), nagad: text(b.nagad, 60), bank: text(b.bank, 400), hijri: b.hijri ? moon(b.hijri) : (await settings(env)).hijri, plans: PLANS.map(([id]) => ({ id, price: text(b[id] ?? '', 40) })) };
    await env.DB.prepare("INSERT OR REPLACE INTO settings (k,v) VALUES ('main',?)").bind(JSON.stringify(s)).run(); await logged(env, a, 'settings', [s.bkash, s.nagad].filter(Boolean).join(', ')); return {};
  },
};
