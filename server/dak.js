// ডাক: পাকা নোটে একজন কিছু করলে অন্যজনের ফোনে নোটিফিকেশন। টাকার অঙ্ক বা লেখার কথা ডাকে যায় না, শুধু কে কী ধরনের কাজ করেছেন; বাকিটা খুলে দেখতে হয়
import { Bad, text, limit, sha } from './util.js';
import { who } from './auth.js';
import { admin } from './pay.js';
import { logged } from './admins.js';
import { box, signer } from './khobor.js';
import { send, account } from './fcm.js';
const LANGS = ['bn', 'en', 'ar'], DAY = 864e5, num = (l, n) => new Intl.NumberFormat({ bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-nu-arab' }[l]).format(n);
const W = {
  ot: ['ওভারটাইম লিখেছেন, দেখে অনুমোদন করুন', 'wrote overtime. Please review it', 'سجّل عملًا إضافيًا، راجعه من فضلك'], del: ['ডেলিভারি লিখেছেন, দেখে অনুমোদন করুন', 'wrote deliveries. Please review them', 'سجّل توصيلات، راجعها من فضلك'],
  oth: ['খাতায় একটি হিসাব লিখেছেন, দেখে অনুমোদন করুন', 'wrote an entry. Please review it', 'سجّل بندًا، راجعه من فضلك'],
  pay: ['টাকা দেওয়ার কথা লিখেছেন। বুঝে পেলে মেনে নিন', 'recorded a payment. Accept it if you received it', 'سجّل دفعة. اقبلها إن استلمتها'], word: ['আপনাকে বার্তা পাঠিয়েছেন', 'sent you a message', 'أرسل لك رسالة'], money: ['একটি লেনদেন লিখেছেন, দেখে উত্তর দিন', 'recorded a transaction. Please answer', 'سجّل معاملة، يرجى الرد'],
  fix: ['একটি লেখা সংশোধন করেছেন, দেখে উত্তর দিন', 'corrected a line. Please answer', 'صحّح قيدًا، يرجى الرد'], ok: ['অনুমোদিত হয়েছে, আপনার লেখা মেনে নিয়েছেন', 'approved your line', 'وافق على قيدك'], oks: ['অনুমোদিত হয়েছে, আপনার #টি লেখা মেনে নিয়েছেন', 'approved # of your lines', 'وافق على # من قيودك'], no: ['আপনার একটি লেখায় আপত্তি করেছেন', 'objected to one of your lines', 'اعترض على أحد قيودك'],
  join: ['খাতায় যোগ দিয়েছেন', 'joined the ledger', 'انضم إلى الدفتر'], wipe_ask: ['একটি লেখা সরাতে চান, আপনার উত্তর লাগবে', 'wants to remove a line. Your answer is needed', 'يريد إزالة قيد، يلزم ردك'], wipe_ok: ['লেখা সরাতে রাজি হয়েছেন', 'agreed to remove the line', 'وافق على إزالة القيد'], wipe_no: ['লেখা সরাতে রাজি হননি', 'did not agree to remove the line', 'لم يوافق على إزالة القيد'],
  close_ask: ['খাতা বন্ধ করতে চান, আপনার উত্তর লাগবে', 'wants to close the ledger. Your answer is needed', 'يريد إغلاق الدفتر، يلزم ردك'], close_ok: ['খাতা বন্ধ করতে রাজি হয়েছেন', 'agreed to close the ledger', 'وافق على إغلاق الدفتر'], close_no: ['খাতা এখনই বন্ধ করতে চাননি', 'did not close the ledger yet', 'لم يغلق الدفتر بعد'],
  month_ask: ['মাসের হিসাব বন্ধ করতে চান, মিলিয়ে উত্তর দিন', 'wants to close the month. Please check and answer', 'يريد إغلاق الشهر، راجع ثم أجب'], month_ok: ['মাসের হিসাব মেনে নিয়েছেন', 'agreed to the month’s total', 'وافق على حساب الشهر'], month_no: ['মাসের হিসাব এখনো মানেননি', 'has not agreed to the month yet', 'لم يوافق على حساب الشهر بعد'],
  msg: ['', '', ''], rate: ['নতুন দর দিয়েছেন', 'set new rates', 'وضع أسعارًا جديدة'], todo: ['-এর সঙ্গে খাতায় আপনার #টি উত্তর বাকি', ': # lines are waiting for your answer', ': # قيود بانتظار ردك'], test: ['নোটিফিকেশন ঠিকমতো কাজ করছে, আলহামদুলিল্লাহ', 'Notifications are working', 'الإشعارات تعمل، الحمد لله'],
};
const QUIET = new Set(['todo']); // রাতের মনে করানো শব্দ ছাড়া
const words = (p, l) => { if (p.kind === 'msg') return { t: { bn: 'ইলম দফতর থেকে', en: 'From Ilm Daftar', ar: 'من دفتر العلم' }[l] || 'ইলম দফতর থেকে', b: p.txt }; const i = Math.max(0, LANGS.indexOf(l)), s = W[p.kind][i].replace('#', num(LANGS[i], p.cnt)); return { t: p.who, b: p.kind === 'todo' ? p.who + s : s }; };
const letter = (p, l) => ({ k: 'paka', n: p.n, book: p.book, ...words(p, l), at: p.at, quiet: QUIET.has(p.kind) ? 1 : 0 });
const tongue = v => LANGS.includes(v) ? v : 'bn';

// একজনের সব যন্ত্রে পাঠানো। ব্যর্থ হলে লেখা আটকায় না, শুধু ডাক যায় না
export async function post(env, user, { book, who: name, kind, cnt = 1, txt = null }, only) {
  if (!W[kind]) return 0; const at = Date.now();
  const [ins, ph] = await env.DB.batch([env.DB.prepare('INSERT INTO ping (user,book,who,kind,cnt,at,txt) VALUES (?,?,?,?,?,?,?) RETURNING n').bind(user, book, name, kind, cnt, at, txt), env.DB.prepare(`SELECT p.id,p.kind,p.addr,p.lang FROM phones p JOIN sessions s ON s.id=p.sess AND s.user=p.user AND s.revoked=0 WHERE p.user=?1 ${only ? 'AND p.sess=?2' : ''} ORDER BY p.at DESC LIMIT 8`).bind(...only ? [user, only] : [user])]);
  const p = { n: ins.results[0].n, book, who: name, kind, cnt, at, txt }, dead = []; let sent = 0, sign;
  if (ph.results.some(x => x.kind === 'web')) sign = await signer(env);
  await Promise.all(ph.results.map(async x => { try {
    if (x.kind === 'app') { const r = await send(env, { token: x.addr }, letter(p, x.lang), { quiet: QUIET.has(kind) }); if (r === 'ok') sent++; else if (r === 'dead') dead.push(x.id); return; }
    const r = await fetch(x.addr, { method: 'POST', headers: { authorization: await sign(x.addr), ttl: '259200', urgency: 'high' }, signal: AbortSignal.timeout(15000) }); await r.body?.cancel(); if (r.ok) sent++; else if (r.status === 404 || r.status === 410) dead.push(x.id);
  } catch (e) { console.error('dak', e.message); } }));
  if (dead.length) await env.DB.batch(dead.map(id => env.DB.prepare('DELETE FROM phones WHERE id=?').bind(id))); return sent;
}
// B: কাজের পরের খাতা; x: কে করেছেন। অন্যজন এই খাতার ডাক বন্ধ রাখলে বা খাতা লুকালে যায় না
export async function told(env, B, x, kind, data, cnt = 1) {
  try {
    const y = x === 'a' ? 'b' : 'a', to = B.book[y]; if (!to || B.book['mute_' + y] || B.book['hid_' + y]) return; const k = kind === 'new' ? data?.k || (data?.dir ? 'money' : 'word') : kind === 'ok' && cnt > 1 ? 'oks' : kind; if (!W[k]) return;
    await limit(env, `dak:${B.book.id}:${y}`, 60, 3600); await post(env, to, { book: B.book.id, who: B.st.names[x], kind: k, cnt });
  } catch (e) { if (!(e instanceof Bad)) console.error('dak', e.stack || e.message); }
}
export const routes = {
  async 'POST dak/on'(env, req, b) {
    const u = await who(env, req); await limit(env, 'dakon:' + u.id, 60, 3600); const web = b.url !== undefined, addr = web ? box(env, b.url) : text(b.token, 1000, 20); if (!web && !/^[\w:.-]+$/.test(addr)) throw new Bad('input');
    // একই ফোনে অন্য কেউ লগইন করলে ঠিকানাটি নতুনজনের হয়, আগেরজনের খবর আর এই ফোনে আসে না
    await env.DB.batch([env.DB.prepare('INSERT INTO phones (id,kind,addr,user,sess,lang,at) VALUES (?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(id) DO UPDATE SET user=?4, sess=?5, lang=?6, at=?7').bind(sha(addr), web ? 'web' : 'app', addr, u.id, u.sid, tongue(b.lang), Date.now()), env.DB.prepare("DELETE FROM phones WHERE sess=? AND kind=? AND id!=?").bind(u.sid, web ? 'web' : 'app', sha(addr))]);
    return { live: web || !!account(env) };
  },
  async 'POST dak/off'(env, req) { const u = await who(env, req); await env.DB.prepare('DELETE FROM phones WHERE sess=?').bind(u.sid).run(); return {}; },
  async 'POST dak/test'(env, req) { const u = await who(env, req); await limit(env, 'dakt:' + u.id, 12, 3600); return { sent: await post(env, u.id, { book: '', who: 'ইলম দফতর · Ilm Daftar', kind: 'test' }, u.sid) }; },
  // ব্রাউজারের জন্য: শেষ দেখা নম্বরের পরের খবর
  async 'GET dak'(env, req) {
    const u = await who(env, req), q = new URL(req.url).searchParams, after = Math.max(0, parseInt(q.get('after')) || 0), l = tongue(q.get('lang'));
    const r = (await env.DB.prepare('SELECT * FROM ping WHERE user=? AND n>? AND at>? ORDER BY n DESC LIMIT 6').bind(u.id, after, Date.now() - 3 * DAY).all()).results; return { list: r.map(p => letter(p, l)) };
  },
  // ঘণ্টার তালিকা: নিজের খবরের ইতিহাস। মনে করানো ও পরীক্ষার ডাক এতে থাকে না
  async 'GET dak/box'(env, req) {
    const u = await who(env, req), l = tongue(new URL(req.url).searchParams.get('lang')), r = (await env.DB.prepare("SELECT * FROM ping WHERE user=? AND at>? AND kind NOT IN ('test','todo') ORDER BY n DESC LIMIT 100").bind(u.id, Date.now() - 90 * DAY).all()).results;
    return { rung: u.rung, list: r.map(p => ({ n: p.n, book: p.book, kind: p.kind, at: p.at, ...words(p, l) })) };
  },
  async 'POST dak/seen'(env, req, b) { const u = await who(env, req); if (!Number.isInteger(b.n) || b.n < 0) throw new Bad('input'); await env.DB.prepare('UPDATE users SET rung=MAX(rung,MIN(?1,(SELECT COALESCE(MAX(n),0) FROM ping WHERE user=?2))) WHERE id=?2').bind(b.n, u.id).run(); return {}; },
  // অ্যাডমিন একজনকে লেখেন: ফোনে নোটিফিকেশন, আর ঘণ্টার তালিকায় থাকে
  async 'POST admin/msg'(env, req, b) {
    const a = await admin(env, req), id = text(b.id, 40), t = text(b.text, 300, 1), u = await env.DB.prepare('SELECT COALESCE(username,email,name) AS n FROM users WHERE id=?').bind(id).first(); if (!u) throw new Bad('none', 404);
    await limit(env, 'admsg:' + a.id, 100, 86400); const sent = await post(env, id, { book: '', who: '', kind: 'msg', txt: t }); await logged(env, a, 'msg', `${u.n}: ${t.slice(0, 80)}`); return { sent };
  },
  async 'POST paka/mute'(env, req, b) { const u = await who(env, req), id = text(b.id, 64, 16), p = await env.DB.prepare('SELECT a,b FROM paka WHERE id=?').bind(id).first(), y = p?.a === u.id ? 'a' : p?.b === u.id ? 'b' : ''; if (!y) throw new Bad('none', 404); await env.DB.prepare(`UPDATE paka SET mute_${y}=? WHERE id=?`).bind(b.on === true ? 1 : 0, id).run(); return {}; },
};
// রোজ একবার: দুই দিনের বেশি উত্তরহীন খাতা, দুই সপ্তাহ পর্যন্ত
export async function remind(env) {
  const now = Date.now(); await env.DB.batch([env.DB.prepare('DELETE FROM ping WHERE at<?').bind(now - 90 * DAY), env.DB.prepare('DELETE FROM phones WHERE at<? OR sess NOT IN (SELECT id FROM sessions WHERE revoked=0)').bind(now - 270 * DAY)]);
  const l = (await env.DB.prepare("SELECT id,a,b,hid_a,hid_b,mute_a,mute_b,sum FROM paka WHERE json_extract(sum,'$.at') BETWEEN ?1 AND ?2 AND (json_extract(sum,'$.ta')>0 OR json_extract(sum,'$.tb')>0) ORDER BY json_extract(sum,'$.at') DESC LIMIT 15").bind(now - 14 * DAY, now - 2 * DAY).all()).results; let n = 0;
  for (const p of l) { const s = JSON.parse(p.sum); for (const [x, y] of [['a', 'b'], ['b', 'a']]) if (s['t' + x] > 0 && p[x] && !p['mute_' + x] && !p['hid_' + x]) { await post(env, p[x], { book: p.id, who: s[y], kind: 'todo', cnt: s['t' + x] }); n++; } }
  return n;
}
