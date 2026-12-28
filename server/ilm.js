// ইলমের বাক্স: অ্যাডমিনের লেখা পূর্ণ পাঠ। পাঠানো মানে একটি সাধারণ খবর (khobor), যার লিঙ্ক /ilm-<নম্বর>;
// তাই নোটিফিকেশনের পুরনো সব পথ (Google-এর ডাক, ব্রাউজার, আধা ঘণ্টা পরপর দেখা) একবারই পাঠায়, দুবার নয়।
import { randomBytes } from 'node:crypto';
import { Bad, text, limit } from './util.js';
import { admin } from './pay.js';
import { logged } from './admins.js';
import { push } from './khobor.js';
import { dress } from './ayat.js';
import { plain } from './html.js';
export const LESSON = /^\/ilm-(\d{1,9})\/?$/;
const LONG = 1e5, BIG = 4e6, PAGE = 30, DAY = 864e5;
const num = v => { v = Number(v); if (!Number.isInteger(v) || v < 1) throw new Bad('input'); return v; };
const head = r => ({ id: r.id, t: r.title, x: r.excerpt, at: r.at, mins: r.mins, ...(r.edited && { edited: r.edited }) });
const one = (env, id) => env.DB.prepare('SELECT * FROM ilm WHERE id=? AND gone=0').bind(id).first();
const body = async (env, r) => { const o = await env.FILES.get(r.file); if (!o) throw new Bad('none', 404); return JSON.parse(await o.text()); };
// ছবি পাঠের ভেতরেই থাকতে হবে; কারও নিজের নোটের ছবির ঠিকানা এখানে চলে না
const clean = n => { if (n?.type === 'image' && !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(n.attrs?.src || '')) throw new Bad('input'); for (const x of Array.isArray(n?.content) ? n.content : []) clean(x); };
const words = (env, r) => [JSON.stringify({ t: { bn: r.title, en: '', ar: '' }, b: { bn: r.excerpt, en: '', ar: '' } }), `${env.APP_URL}/ilm-${r.id}`];
// সময় হলে বা "এখনই" চাপলে: খবর বসানো আর "পাঠানো হয়েছে" দাগ একসাথেই, তাই দুজন একসাথে চাপলেও একবারই যায়
async function fire(env, r) {
  const now = Date.now(), [w, l] = words(env, r);
  const [, u] = await env.DB.batch([
    env.DB.prepare("INSERT INTO khobor (words,link,created) SELECT ?1,?2,?3 WHERE EXISTS (SELECT 1 FROM ilm WHERE id=?4 AND st='wait' AND gone=0)").bind(w, l, now, r.id),
    env.DB.prepare("UPDATE ilm SET st='sent', at=?1, due=NULL, khobor=last_insert_rowid() WHERE id=?2 AND st='wait' AND gone=0").bind(now, r.id),
  ]);
  return u.meta.changes ? (await one(env, r.id)).khobor : null;
}
export const routes = {
  // সবার জন্য: পাঠের তালিকা (কোনো দিন মোছে না) আর একটি পাঠ
  async 'GET ilm'(env, req) {
    const b = Number(new URL(req.url).searchParams.get('before')) || 1e15, l = (await env.DB.prepare("SELECT * FROM ilm WHERE st='sent' AND gone=0 AND at<? ORDER BY at DESC LIMIT ?").bind(b, PAGE + 1).all()).results;
    return { list: l.slice(0, PAGE).map(head), more: l.length > PAGE };
  },
  async 'GET ilm/one'(env, req) {
    const r = await one(env, num(new URL(req.url).searchParams.get('id'))); if (!r || r.st !== 'sent') throw new Bad('none', 404);
    return { ...head(r), doc: (await body(env, r)).doc };
  },
  async 'GET admin/ilm'(env, req) {
    await admin(env, req); const l = (await env.DB.prepare("SELECT ilm.*, khobor.shown, khobor.sent, khobor.done FROM ilm LEFT JOIN khobor ON khobor.id=ilm.khobor WHERE ilm.gone=0 ORDER BY ilm.st='wait' DESC, COALESCE(ilm.due, -ilm.at) LIMIT 200").all()).results;
    return { list: l.map(r => ({ ...head(r), st: r.st, due: r.due, khobor: r.khobor, shown: r.shown || 0, sent: r.sent || 0, done: !!r.done })) };
  },
  async 'GET admin/ilm/one'(env, req) { await admin(env, req); const r = await one(env, num(new URL(req.url).searchParams.get('id'))); if (!r) throw new Bad('none', 404); return { ...head(r), st: r.st, due: r.due, doc: (await body(env, r)).doc }; },
  // id থাকলে সংশোধন (নতুন নোটিফিকেশন যায় না), না থাকলে নতুন পাঠ; due থাকলে সেই সময়ে, না থাকলে এখনই
  async 'POST admin/ilm'(env, req, b) {
    const a = await admin(env, req), title = text(b.title, 200, 1), excerpt = text(b.excerpt, 200, 1), mins = Math.min(999, Math.max(1, Math.trunc(+b.mins) || 1)), now = Date.now(); if (!title.trim() || !excerpt.trim() || b.doc?.type !== 'doc') throw new Bad('input');
    const due = b.due == null ? null : num(b.due); if (due && (due < now + 5 * 6e4 || due > now + 180 * DAY)) throw new Bad('due');
    clean(b.doc); if (plain(b.doc).length > LONG * 1.1) throw new Bad('long', 413); const snap = JSON.stringify({ title, doc: b.doc }); if (new TextEncoder().encode(snap).length > BIG) throw new Bad('big', 413);
    const old = b.id == null ? null : await one(env, num(b.id)); if (b.id != null && !old) throw new Bad('none', 404);
    if (!old) await limit(env, 'ilm', 10, 86400); // অ্যাকাউন্ট বেহাত হলেও দিনে দশটির বেশি নয়
    const file = `ilm/${randomBytes(12).toString('hex')}`; await env.FILES.put(file, snap); let id = old?.id;
    if (!old) id = (await env.DB.prepare('INSERT INTO ilm (title,excerpt,mins,file,due,who) VALUES (?,?,?,?,?,?) RETURNING id').bind(title, excerpt, mins, file, due, a.email || '').first()).id;
    else {
      await env.DB.prepare("UPDATE ilm SET title=?1, excerpt=?2, mins=?3, file=?4, edited=CASE WHEN st='sent' THEN ?5 ELSE NULL END, due=CASE WHEN st='wait' THEN ?6 ELSE NULL END WHERE id=?7").bind(title, excerpt, mins, file, now, due, id).run();
      if (old.khobor) await env.DB.prepare('UPDATE khobor SET words=? WHERE id=?').bind(words(env, { id, title, excerpt })[0], old.khobor).run(); await env.FILES.delete(old.file);
    }
    const r = await one(env, id), khobor = r.st === 'wait' && !due ? await fire(env, r) : null; await logged(env, a, old ? 'ilmedit' : 'ilm', title); return { id, khobor, st: khobor ? 'sent' : r.st, due };
  },
  async 'POST admin/ilm/del'(env, req, b) {
    const a = await admin(env, req), r = await one(env, num(b.id)); if (!r) throw new Bad('none', 404);
    await env.DB.batch([env.DB.prepare('UPDATE ilm SET gone=1 WHERE id=?').bind(r.id), env.DB.prepare('UPDATE khobor SET gone=1 WHERE id=?').bind(r.khobor || 0)]); await logged(env, a, 'ilmoff', r.title); return {}; // লেখাটি R2-তে থাকে, ভুলে তুললে ফেরানো যায়
  },
};
// ঘড়ি (প্রতি ১০ মিনিটে): সময় হওয়া পাঠ পাঠানো, আর মাঝপথে থেমে থাকা ডাক শেষ করা
export async function tick(env) {
  const now = Date.now(), r = await env.DB.prepare("SELECT * FROM ilm WHERE st='wait' AND gone=0 AND due<=? ORDER BY due LIMIT 1").bind(now).first(); if (r) await fire(env, r);
  const k = await env.DB.prepare('SELECT id FROM khobor WHERE done=0 AND gone=0 AND created>? AND (created<? OR id=(SELECT khobor FROM ilm WHERE id=?)) ORDER BY id LIMIT 1').bind(now - DAY, now - 3 * 6e4, r?.id || 0).first(); if (k) await push(env, k.id);
}
// WhatsApp-এ পাঠানো লিঙ্ক: অ্যাপই খোলে, মাথায় পাঠের নাম ও প্রথম কথা থাকে
export async function lesson(env, url) {
  const r = await one(env, +LESSON.exec(url.pathname)[1]); if (!r || r.st !== 'sent') return new Response(null, { status: 302, headers: { location: '/?ilm=0', 'cache-control': 'no-store' } });
  return dress(env, url, r.title, r.excerpt, `${url.origin}/ilm-${r.id}`);
}
