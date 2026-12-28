// খবর: অ্যাডমিন একবার লেখেন, সবার ফোনে নোটিফিকেশন যায়।
// ব্রাউজারে: Web Push, লেখা ছাড়া শুধু "খবর আছে" ডাক; লেখা অ্যাপ নিজে এসে নেয়। Android অ্যাপ নিজেই কিছুক্ষণ পরপর GET khobor দেখে।
import { Bad, text, limit, sha } from './util.js';
import { admin } from './pay.js';
import { logged } from './admins.js';
import { send } from './fcm.js';
const LANGS = ['bn', 'en', 'ar'], EVERY = 30, BATCH = 40, DAY = 864e5; // EVERY: Android কত মিনিট পরপর দেখবে; ব্যবহারকারী খুব বাড়লে এখানেই বাড়ানো যায়
const ip = req => req.headers.get('cf-connecting-ip') || 'x';
const b64 = b => Buffer.from(b).toString('base64url');
// ডাক শুধু ব্রাউজার-কোম্পানির নিজস্ব ঠিকানায় যায়; অন্য ঠিকানা দিয়ে আমাদের সার্ভারকে কেউ কাজে লাগাতে পারে না
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com|([\w-]+\.)*push\.apple\.com)$/;
export function box(env, v) { let u; try { u = new URL(v); } catch { throw new Bad('input'); } if (String(v).length > 1000 || !(env.PUSH_URL && u.origin === env.PUSH_URL) && (u.protocol !== 'https:' || u.port || !HOSTS.test(u.hostname))) throw new Bad('input'); return u.href; }
// নিজের পরিচয়ের চাবি (VAPID): প্রথমবার নিজে তৈরি হয়, ডাটাবেসেই থাকে, কোথাও দেখানো হয় না
async function keys(env) {
  const get = () => env.DB.prepare("SELECT v FROM settings WHERE k='vapid'").first(); let r = await get();
  if (!r) { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); await env.DB.prepare("INSERT OR IGNORE INTO settings (k,v) VALUES ('vapid',?)").bind(JSON.stringify({ jwk: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) })).run(); r = await get(); }
  return JSON.parse(r.v);
}
export async function signer(env) {
  const { jwk, pub } = await keys(env), k = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), had = new Map();
  return url => { const aud = new URL(url).origin; if (!had.has(aud)) had.set(aud, (async () => { const s = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'mailto:support@ilmchat.com' })); return `vapid t=${s}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(s)))}, k=${pub}`; })()); return had.get(aud); };
}
const open = r => { const w = JSON.parse(r.words); return { id: r.id, at: r.created, t: w.t, b: w.b, link: r.link }; };
export const routes = {
  async 'GET khobor'(env) {
    const l = (await env.DB.prepare('SELECT id,words,link,created FROM khobor WHERE gone=0 AND created>? ORDER BY id DESC LIMIT 10').bind(Date.now() - 45 * DAY).all()).results;
    return { every: EVERY, list: l.map(open) };
  },
  // ঘণ্টার তালিকা: এক বছরের ঘোষণা। ফোন আধা ঘণ্টা পরপর যেটি দেখে (উপরেরটি), সেটি ছোটই থাকে
  async 'GET khobor/all'(env) { return { list: (await env.DB.prepare('SELECT id,words,link,created FROM khobor WHERE gone=0 AND created>? ORDER BY id DESC LIMIT 60').bind(Date.now() - 365 * DAY).all()).results.map(open) }; },
  async 'GET khobor/key'(env) { return { key: (await keys(env)).pub }; },
  async 'POST khobor/on'(env, req, b) { await limit(env, 'kh:' + ip(req), 60, 3600); const u = box(env, b.url); await env.DB.prepare('INSERT INTO pushes (id,url,at) VALUES (?1,?2,?3) ON CONFLICT(id) DO UPDATE SET at=?3').bind(sha(u), u, Date.now()).run(); return {}; },
  async 'POST khobor/off'(env, req, b) { await limit(env, 'kh:' + ip(req), 60, 3600); await env.DB.prepare('DELETE FROM pushes WHERE id=?').bind(sha(box(env, b.url))).run(); return {}; },
  async 'POST khobor/shown'(env, req, b) { await limit(env, 'ks:' + ip(req), 60, 3600); if (!Number.isInteger(b.id)) throw new Bad('input'); await env.DB.prepare('UPDATE khobor SET shown=shown+1 WHERE id=? AND gone=0').bind(b.id).run(); return {}; },
  async 'GET admin/khobor'(env, req) {
    await admin(env, req); const [l, c] = await env.DB.batch([env.DB.prepare('SELECT * FROM khobor WHERE gone=0 ORDER BY id DESC LIMIT 20'), env.DB.prepare('SELECT COUNT(*) AS n FROM pushes')]);
    return { list: l.results.map(r => ({ ...open(r), done: !!r.done, sent: r.sent, shown: r.shown })), browsers: c.results[0].n };
  },
  async 'POST admin/khobor'(env, req, b) {
    const a = await admin(env, req), pick = (o, max) => Object.fromEntries(LANGS.map(l => [l, text(o?.[l] ?? '', max)])), w = { t: pick(b.t, 60), b: pick(b.b, 400) }; if (!w.t.bn || !w.b.bn) throw new Bad('input');
    const link = text(b.link ?? '', 300); if (link) { let u; try { u = new URL(link); } catch { throw new Bad('input'); } if (u.protocol !== 'https:' || u.username) throw new Bad('input'); }
    await limit(env, 'khobor', 6, 86400); // অ্যাকাউন্ট বেহাত হলেও দিনে ছয়টির বেশি নয়
    const { id } = await env.DB.prepare('INSERT INTO khobor (words,link,created) VALUES (?,?,?) RETURNING id').bind(JSON.stringify(w), link, Date.now()).first(); await logged(env, a, 'news', w.t.bn); return { id };
  },
  // এক ডাকে ৪০টি ব্রাউজার; অ্যাডমিন পাতা শেষ না হওয়া পর্যন্ত বারবার ডাকে, মাঝে থামলে পরে সেখান থেকেই চলে
  async 'POST admin/khobor/push'(env, req, b) {
    await admin(env, req); if (!Number.isInteger(b.id)) throw new Bad('none', 404); return push(env, b.id);
  },
  async 'POST admin/khobor/del'(env, req, b) { const a = await admin(env, req); if (!Number.isInteger(b.id)) throw new Bad('input'); await env.DB.prepare('UPDATE khobor SET gone=1 WHERE id=?').bind(b.id).run(); await logged(env, a, 'newsoff', b.id); return {}; },
};
// এক ধাপ পাঠানো: অ্যাডমিনের পাতা বারবার ডাকে, আর ঘড়ি (ilm.js tick) থেমে থাকাগুলো এগিয়ে নেয়
export async function push(env, id) {
  const k = await env.DB.prepare('SELECT * FROM khobor WHERE id=? AND gone=0').bind(id).first(); if (!k) throw new Bad('none', 404); if (k.done) return { done: true, sent: k.sent };
  const l = (await env.DB.prepare('SELECT n,url FROM pushes WHERE n>? ORDER BY n LIMIT ?').bind(k.pos, BATCH).all()).results, done = l.length < BATCH ? 1 : 0;
  // আগে জায়গাটুকু দাগ দিয়ে তারপর পাঠানো, যাতে দুবার চাপলেও কেউ দুবার না পান
  if (!(await env.DB.prepare('UPDATE khobor SET pos=?, done=? WHERE id=? AND pos=? AND done=0').bind(l.at(-1)?.n ?? k.pos, done, k.id, k.pos).run()).meta.changes) return { done: false, sent: k.sent };
  // Android অ্যাপ: ভাষা ধরে একটিই ডাক, সবার ফোনে একসাথে পৌঁছায়। না গেলে অ্যাপ আগের মতো নিজেই এসে দেখে
  let app = false; if (!k.pos) { const x = open(k); app = (await Promise.all(LANGS.map(g => send(env, { topic: 'khobor-' + g }, { k: 'khobor', x: JSON.stringify({ id: x.id, at: x.at, t: { bn: x.t[g] || x.t.bn }, b: { bn: x.b[g] || x.b.bn }, link: x.link }) }).catch(e => (console.error(e.message), 'no'))))).includes('ok'); }
  const sign = l.length && await signer(env), dead = []; let sent = 0;
  await Promise.all(l.map(async p => { try { const r = await fetch(p.url, { method: 'POST', headers: { authorization: await sign(p.url), ttl: '259200', urgency: 'high' }, signal: AbortSignal.timeout(15000) }); if (r.ok) sent++; else if (r.status === 404 || r.status === 410) dead.push(p.n); else console.error('push', new URL(p.url).host, r.status); await r.body?.cancel(); } catch (e) { console.error('push', e.message); } }));
  await env.DB.batch([env.DB.prepare('UPDATE khobor SET sent=sent+? WHERE id=?').bind(sent, k.id), ...dead.map(n => env.DB.prepare('DELETE FROM pushes WHERE n=?').bind(n))]);
  return { done: !!done, sent: k.sent + sent, app };
}
