// অ্যাকাউন্ট: ইউজারনেম+পাসওয়ার্ড, Google, ইমেইল কোড, ডিভাইসের তালিকা
import { Bad, token, sha, sixDigits, hashPassword, checkPassword, limit, text, settings, quota } from './util.js';
import { roleOf } from './admins.js';
import { sendCode } from './mail.js';
import { forget } from './paka.js';

const COOKIE = '__Host-s', YEAR = 365 * 86400;
const cookieOf = (req, name) => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(name + '='))?.slice(name.length + 1);
const setCookie = (v, age, name = COOKIE) => `${name}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const ipOf = req => req.headers.get('cf-connecting-ip') || 'local';
function deviceOf(req) {
  const u = req.headers.get('user-agent') || '', os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone / iPad' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : '?';
  const br = /IlmDaftarApp\//.test(u) ? 'ইলম দফতর অ্যাপ' : /Edg\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox/.test(u) ? 'Firefox' : /Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : '';
  return [os, br].filter(Boolean).join(', ');
}
async function startSession(env, req, user) {
  const s = token(), now = Date.now();
  await env.DB.prepare('INSERT INTO sessions (id,user,pub,device,created,seen) VALUES (?,?,?,?,?,?)').bind(sha(s), user, token(9), deviceOf(req), now, now).run();
  return setCookie(s, YEAR);
}
// প্রতিটি অনুরোধে কে, তা বের করা
export async function who(env, req, optional) {
  const s = cookieOf(req, COOKIE);
  if (!s) { if (optional) return null; throw new Bad('login', 401); }
  const r = await env.DB.prepare('SELECT u.*, s.id AS sid, s.pub AS spub, s.seen AS sseen, s.revoked FROM sessions s JOIN users u ON u.id = s.user WHERE s.id = ?').bind(sha(s)).first();
  if (!r || r.blocked) { if (optional) return null; throw new Bad('login', 401); }
  if (r.revoked) { if (optional) return null; throw new Bad(r.revoked === 1 ? 'wiped' : 'login', 401); }
  if (Date.now() - r.sseen > 36e5) await env.DB.batch([env.DB.prepare('UPDATE sessions SET seen=? WHERE id=?').bind(Date.now(), r.sid), env.DB.prepare('UPDATE users SET seen=? WHERE id=?').bind(Date.now(), r.id)]);
  return r;
}
export async function profile(env, u) {
  const s = await settings(env);
  return { id: u.id, username: u.username, name: u.name, email: u.email, emailOk: !!u.email_ok, google: !!u.google, hasPw: !!u.pw, used: u.used, quota: quota(u, s), paidUntil: u.paid_until, admin: await roleOf(env, u) || false };
}
const byId = (env, id) => env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
const KEPT = new Set(['admin', 'support', 'official', 'help', 'ilm', 'ilmdaftar', 'ilm-daftar', 'ilm.daftar', 'azgroup', 'az-group', 'az.group']); // কেউ যেন কর্তৃপক্ষ সেজে না বসে
export const cleanUser = v => { v = text(v, 30).toLowerCase(); if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(v)) throw new Bad('username'); if (KEPT.has(v)) throw new Bad('taken', 409); return v; };
const cleanMail = v => { v = text(v, 254).toLowerCase(); if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v)) throw new Bad('email'); return v; };
const cleanPw = v => { if (typeof v !== 'string' || v.length < 8 || v.length > 200) throw new Bad('short'); return v; };

async function issue(env, u, purpose, email, lang) {
  await limit(env, `code1:${u.id}:${purpose}`, 1, 60); await limit(env, `code:${u.id}`, 25, 86400);
  const code = sixDigits();
  await env.DB.prepare('INSERT OR REPLACE INTO codes (user,purpose,email,hash,expires,tries) VALUES (?,?,?,?,?,0)').bind(u.id, purpose, email, sha(u.id + code), Date.now() + 600e3).run();
  await sendCode(env, email, purpose, code, lang);
}
async function redeem(env, user, purpose, code) {
  // আগে চেষ্টা গোনা, পরে মেলানো: একসঙ্গে অনেক অনুরোধ পাঠিয়েও ৫ বারের বেশি আন্দাজ করা যায় না
  const r = await env.DB.prepare('UPDATE codes SET tries=tries+1 WHERE user=? AND purpose=? AND expires>? AND tries<5 RETURNING hash,email').bind(user, purpose, Date.now()).first();
  if (!r || r.hash !== sha(user + String(code).trim())) throw new Bad('code');
  await env.DB.prepare('DELETE FROM codes WHERE user=? AND purpose=?').bind(user, purpose).run();
  return r.email;
}

// Android অ্যাপে ফেরার পাতা: শুধু আমাদের প্যাকেজই এই ঠিকানা খুলতে পারে
function toApp(code) {
  const u = `intent://login?c=${code}#Intent;scheme=ilmdaftar;package=com.azharmea.ilmdaftar;end`, ok = code !== 'fail';
  return new Response(`<!DOCTYPE html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=${u}"><title>ইলম দফতর</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;text-align:center;font:18px/1.6 system-ui,sans-serif;background:#141e56;color:#fff}a{background:#d9b45f;color:#271c02;padding:14px 28px;border-radius:12px;font-weight:700;text-decoration:none}</style><p>${ok ? 'লগইন হয়েছে। নিজে না ফিরলে বোতামে চাপ দিন।<br>Signed in. Press the button if you are not taken back.' : 'লগইন হয়নি। অ্যাপে ফিরে আবার চেষ্টা করুন।<br>Not signed in. Go back and try again.'}</p><a href="${u}">ইলম দফতরে ফিরুন</a></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'", 'set-cookie': setCookie('', 0, '__Host-g') } });
}
export const routes = {
  async 'POST google/app'(env, req, b) {
    await limit(env, 'gapp:' + ipOf(req), 30, 3600); const ver = text(b.verifier, 64, 43);
    const r = await env.DB.prepare("DELETE FROM codes WHERE hash=? AND purpose='app' AND expires>? RETURNING user,email").bind(sha(text(b.code, 64, 20)), Date.now()).first();
    if (!r || r.email !== Buffer.from(sha(ver), 'hex').toString('base64url')) throw new Bad('code');
    const u = await byId(env, r.user); if (!u || u.blocked) throw new Bad('login', 401); return [{ me: await profile(env, u) }, await startSession(env, req, u.id)];
  },
  async 'POST signup'(env, req, b) {
    await limit(env, 'signup:' + ipOf(req), 10, 3600);
    const username = cleanUser(b.username), pw = cleanPw(b.password), email = b.email ? cleanMail(b.email) : null, id = crypto.randomUUID();
    const hash = await hashPassword(pw);
    const r = await env.DB.prepare('INSERT INTO users (id,username,email,pw,created,seen) VALUES (?,?,?,?,?,?) ON CONFLICT(username) DO NOTHING').bind(id, username, email, hash, Date.now(), Date.now()).run();
    if (!r.meta.changes) throw new Bad('taken', 409);
    const u = await byId(env, id); let mailed = false;
    if (email) try { await issue(env, u, 'verify', email, b.lang); mailed = true; } catch (e) { console.error('mail', e.code || e.message); }
    return [{ me: await profile(env, u), mailed }, await startSession(env, req, id)];
  },
  async 'POST login'(env, req, b) {
    const name = text(b.username, 254, 1).toLowerCase(), ip = ipOf(req);
    await limit(env, 'login:' + ip, 60, 900); await limit(env, `login:${name}:${ip}`, 10, 900); await limit(env, 'login:' + name, 100, 3600);
    const u = await env.DB.prepare(name.includes('@') ? 'SELECT * FROM users WHERE email=? AND email_ok=1' : 'SELECT * FROM users WHERE username=?').bind(name).first();
    if (!await checkPassword(b.password ?? '', u?.pw) || u.blocked) throw new Bad('wrong', 403);
    return [{ me: await profile(env, u) }, await startSession(env, req, u.id)];
  },
  async 'POST logout'(env, req) { const s = cookieOf(req, COOKIE); if (s) await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(sha(s)).run(); return [{}, setCookie('', 0)]; },
  async 'GET me'(env, req) { const u = await who(env, req, true); return { me: u && await profile(env, u), google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) }; },
  async 'POST email'(env, req, b) { // ইমেইল বসানো বা বদলানো
    const u = await who(env, req), email = cleanMail(b.email);
    if (u.pw) { await limit(env, 'pw:' + u.id, 10, 900); if (!await checkPassword(b.password ?? '', u.pw)) throw new Bad('wrong', 403); }
    if (!u.email_ok) await env.DB.prepare('UPDATE users SET email=? WHERE id=?').bind(email, u.id).run(); // যাচাই করা পুরনো ইমেইল নতুনটি যাচাই না হওয়া পর্যন্ত থাকে
    await issue(env, u, 'verify', email, b.lang); return {};
  },
  async 'POST verify/send'(env, req, b) { const u = await who(env, req); if (!u.email || u.email_ok) throw new Bad('email'); await issue(env, u, 'verify', u.email, b.lang); return {}; },
  async 'POST verify'(env, req, b) {
    const u = await who(env, req), email = await redeem(env, u.id, 'verify', b.code);
    try { await env.DB.prepare('UPDATE users SET email=?, email_ok=1 WHERE id=?').bind(email, u.id).run(); } catch { throw new Bad('mailused', 409); }
    return { me: await profile(env, await byId(env, u.id)) };
  },
  async 'POST forgot'(env, req, b, ctx) {
    await limit(env, 'forgot:' + ipOf(req), 10, 3600);
    const name = text(b.username, 254, 1).toLowerCase();
    // যাচাই না হওয়া ইমেইলেও কোড যায়: কোড বসানোই মালিকানার প্রমাণ। একই ইমেইলে একাধিক হলে যাচাই করাটি, নইলে যেটিতে নোট বেশি
    const u = await env.DB.prepare(name.includes('@') ? 'SELECT * FROM users WHERE email=? AND blocked=0 ORDER BY email_ok DESC, used DESC, created LIMIT 1' : 'SELECT * FROM users WHERE username=? AND email IS NOT NULL').bind(name).first();
    if (u && !u.blocked) ctx.waitUntil(issue(env, u, 'reset', u.email, b.lang).catch(e => console.error('mail', e.code || e.message)));
    return {}; // অ্যাকাউন্ট আছে কি না, কখনো বলা হয় না
  },
  async 'POST reset'(env, req, b) {
    await limit(env, 'reset:' + ipOf(req), 20, 3600);
    const name = text(b.username, 254, 1).toLowerCase(), pw = cleanPw(b.password);
    const u = await env.DB.prepare(`SELECT u.* FROM users u JOIN codes c ON c.user=u.id AND c.purpose='reset' WHERE ${name.includes('@') ? 'c.email' : 'u.username'}=? ORDER BY c.expires DESC LIMIT 1`).bind(name).first();
    if (!u || u.blocked) throw new Bad('code');
    const hash = await hashPassword(pw), email = await redeem(env, u.id, 'reset', b.code), fresh = !u.email_ok || u.email !== email;
    // প্রথমবার প্রমাণ হলে পুরনো Google সংযোগ ও অন্য কোডও বাতিল: অন্য কেউ আপনার ইমেইল লিখে অ্যাকাউন্ট খুলে রাখলেও তার আর ঢোকার পথ থাকে না
    try { await env.DB.batch([env.DB.prepare(`UPDATE users SET pw=?, email=?, email_ok=1${fresh ? ', google=NULL' : ''} WHERE id=?`).bind(hash, email, u.id), env.DB.prepare('UPDATE sessions SET revoked=2 WHERE user=? AND revoked=0').bind(u.id), env.DB.prepare('DELETE FROM codes WHERE user=?').bind(u.id)]); } catch (e) { if (/UNIQUE/.test(e.message)) throw new Bad('mailused', 409); throw e; }
    return [{ me: await profile(env, await byId(env, u.id)) }, await startSession(env, req, u.id)];
  },
  async 'POST password'(env, req, b) {
    const u = await who(env, req), pw = cleanPw(b.password); await limit(env, 'pw:' + u.id, 10, 900);
    if (!u.pw || !await checkPassword(b.old ?? '', u.pw)) throw new Bad('wrong', 403);
    await env.DB.batch([env.DB.prepare('UPDATE users SET pw=? WHERE id=?').bind(await hashPassword(pw), u.id), env.DB.prepare('UPDATE sessions SET revoked=2 WHERE user=? AND id!=? AND revoked=0').bind(u.id, u.sid)]);
    return {};
  },
  async 'GET devices'(env, req) { const u = await who(env, req); const r = await env.DB.prepare('SELECT pub,device,created,seen FROM sessions WHERE user=? AND revoked=0 ORDER BY seen DESC').bind(u.id).all(); return { list: r.results.map(d => ({ ...d, here: d.pub === u.spub })) }; },
  // revoked: 1 = দূর থেকে লগআউট (ওই ডিভাইসের নোটও মুছবে), 2 = পাসওয়ার্ড বদল (আবার লগইন লাগবে, নোট থাকবে)
  async 'POST devices/out'(env, req, b) { const u = await who(env, req); await env.DB.prepare('UPDATE sessions SET revoked=1 WHERE user=? AND pub=? AND id!=?').bind(u.id, text(b.pub, 40), u.sid).run(); return {}; },
  async 'POST delete-account'(env, req, b) {
    const u = await who(env, req);
    if (u.pw) { await limit(env, 'pw:' + u.id, 10, 900); if (!await checkPassword(b.password ?? '', u.pw)) throw new Bad('wrong', 403); }
    let cursor; do { const l = await env.FILES.list({ prefix: `u/${u.id}/`, cursor }); if (l.objects.length) await env.FILES.delete(l.objects.map(o => o.key)); cursor = l.truncated ? l.cursor : null; } while (cursor);
    await env.DB.batch(['shares', 'hlinks', 'items', 'assets', 'codes', 'phones', 'ping', 'sessions'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE user=?`).bind(u.id)).concat(env.DB.prepare('DELETE FROM users WHERE id=?').bind(u.id))); await forget(env, u.id);
    return [{}, setCookie('', 0)];
  },
  // Google: কোড-পদ্ধতি + PKCE; গোপন চাবি শুধু সার্ভারে
  async 'GET google'(env, req) {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw new Bad('off', 404);
    const app = new URL(req.url).searchParams.get('app') || ''; if (app && !/^[\w-]{43}$/.test(app)) throw new Bad('input');
    const state = token(16), ver = token(32), nonce = token(16), ch = Buffer.from(sha(ver), 'hex').toString('base64url');
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: new URL(req.url).origin + '/api/google/back', response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: ch, code_challenge_method: 'S256', prompt: 'select_account' });
    return new Response(null, { status: 302, headers: { location: 'https://accounts.google.com/o/oauth2/v2/auth?' + q, 'set-cookie': setCookie([state, ver, nonce, app].join('.'), 600, '__Host-g'), 'cache-control': 'no-store' } });
  },
  async 'GET google/back'(env, req) {
    const url = new URL(req.url), app = (cookieOf(req, '__Host-g') || '').split('.')[3], home = (q, ...c) => app ? toApp('fail') : web(q, ...c), web = (q, ...c) => { const h = new Headers({ location: '/?' + q, 'cache-control': 'no-store' }); h.append('set-cookie', setCookie('', 0, '__Host-g')); c.forEach(x => h.append('set-cookie', x)); return new Response(null, { status: 302, headers: h }); };
    try {
      const [state, ver, nonce] = (cookieOf(req, '__Host-g') || '').split('.');
      if (!state || state !== url.searchParams.get('state') || !url.searchParams.get('code')) return home('login=fail');
      const r = await fetch(env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code: url.searchParams.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + '/api/google/back', grant_type: 'authorization_code', code_verifier: ver }) });
      if (!r.ok) return home('login=fail');
      const p = JSON.parse(Buffer.from((await r.json()).id_token.split('.')[1], 'base64url').toString()); // সরাসরি Google থেকে TLS-এ আসা, তাই স্বাক্ষর আলাদা যাচাই লাগে না
      if (p.aud !== env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(p.iss) || p.exp * 1000 < Date.now() || p.nonce !== nonce || !p.sub) return home('login=fail');
      let u = await env.DB.prepare('SELECT * FROM users WHERE google=?').bind(p.sub).first(); const mail = p.email_verified ? String(p.email).toLowerCase() : null;
      if (!u && mail && (u = await env.DB.prepare('SELECT * FROM users WHERE email=? AND email_ok=1').bind(mail).first())) { if (u.google) return home('login=fail'); await env.DB.prepare('UPDATE users SET google=? WHERE id=?').bind(p.sub, u.id).run(); }
      if (!u) { const id = crypto.randomUUID(); await env.DB.prepare('INSERT INTO users (id,name,email,email_ok,google,created,seen) VALUES (?,?,?,?,?,?,?)').bind(id, String(p.name || '').slice(0, 80), mail, mail ? 1 : 0, p.sub, Date.now(), Date.now()).run(); u = await byId(env, id); }
      if (u.blocked) return home('login=fail');
      if (app) { const code = token(); await env.DB.prepare('INSERT OR REPLACE INTO codes (user,purpose,email,hash,expires,tries) VALUES (?,?,?,?,?,0)').bind(u.id, 'app', app, sha(code), Date.now() + 180e3).run(); return toApp(code); }
      return home('login=ok', await startSession(env, req, u.id));
    } catch (e) { console.error('google', e.message); return home('login=fail'); }
  },
};
