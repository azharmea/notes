// শেয়ার: প্রকাশ করা নোটের কপি, লেখকের পাতা, রিপোর্ট। পাঠকের পাতা অ্যাপের ঠিকানাতেই, notes.ilmchat.com/<৮ অক্ষর>। তাতে কোনো জাভাস্ক্রিপ্ট নেই, CSP-ও (HEAD) চলতে দেয় না; এই নিয়ম কখনো ঢিলা করবেন না, কারণ একই ঠিকানায় লগইন করা অ্যাপ চলে।
import { Bad, text, limit, sha, newLink, LINK } from './util.js';
import { finder } from './awaz.js';
import { who, cleanUser } from './auth.js';
import { admin } from './pay.js';
import { logged, tell } from './admins.js';
import { load } from './sync.js';
import { page as paka } from './paka.js';
import { page as hisab } from './hisab.js';
import { esc, dirOf, plain, images, render, citeText } from './html.js';

const LANGS = ['bn', 'en', 'ar'], NEW_A_DAY = 20, MAX = 1000, BIG = 2e6;
const stampOf = d => sha(JSON.stringify([d.title, d.doc]));
const slugOf = v => { v = text(v, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); if (!v) throw new Bad('slug'); return v; };
const okNote = v => { v = text(v, 64, 1); if (!/^[\w-]+$/.test(v)) throw new Bad('input'); return v; };
const rowOf = (env, u, note) => env.DB.prepare('SELECT * FROM shares WHERE user=? AND note=?').bind(u.id, note).first();
async function current(env, u, note) { // সার্ভারে থাকা নোটের এখনকার লেখা
  const it = await env.DB.prepare("SELECT data,file,gone,rev FROM items WHERE user=? AND kind='note' AND id=?").bind(u.id, note).first(), s = it && !it.gone ? await load(env, it) : null;
  return s ? { ...JSON.parse(s), at: it.rev } : null;
}
const seen = s => s && ({ id: s.id, note: s.note, mode: s.mode, slug: s.slug, title: s.title, blocked: !!s.blocked, hidden: !!s.hidden, updated: s.updated });
const profile = u => ({ username: u.username, name: u.name, bio: u.bio });
export async function drop(env, user, note) { // প্রকাশ বন্ধ। মালিকের আটকানোটি মনে রাখা হয়, যাতে আবার প্রকাশ করে এড়ানো না যায়
  const s = await env.DB.prepare('SELECT id,file,blocked FROM shares WHERE user=? AND note=?').bind(user, note).first(); if (!s) return;
  if (s.blocked) await env.DB.prepare('UPDATE shares SET hidden=1 WHERE id=?').bind(s.id).run();
  else await env.DB.prepare('DELETE FROM shares WHERE id=? AND blocked=0').bind(s.id).run();
  await env.FILES.delete(s.file);
}

export const routes = {
  async 'GET shares'(env, req) {
    const u = await who(env, req), l = (await env.DB.prepare('SELECT * FROM shares WHERE user=? ORDER BY updated DESC LIMIT 1000').bind(u.id).all()).results;
    return { host: env.SHARE_HOST || '', me: profile(u), list: l.map(seen) };
  },
  async 'GET share'(env, req) {
    const u = await who(env, req), note = okNote(new URL(req.url).searchParams.get('note')), s = await rowOf(env, u, note), now = await current(env, u, note);
    return { host: env.SHARE_HOST || '', emailOk: !!u.email_ok, me: profile(u), share: seen(s), stale: !!(s && now && !now.enc && stampOf(now) !== s.stamp) };
  },
  async 'POST share'(env, req, b) {
    const u = await who(env, req), note = okNote(b.note); if (!env.SHARE_HOST) throw new Bad('shareoff', 503); if (!u.email_ok) throw new Bad('needmail', 403);
    if (b.mode !== 'link' && b.mode !== 'page') throw new Bad('input');
    const name = text(b.name, 60, 1), bio = text(b.bio ?? '', 200), slug = b.mode === 'page' ? slugOf(b.slug) : null, lang = LANGS.includes(b.lang) ? b.lang : 'bn';
    const user = u.username || (b.mode === 'page' ? cleanUser(b.username) : null);
    const d = await current(env, u, note); if (!d || d.deleted) throw new Bad('notyet', 409); if (d.enc) throw new Bad('secret', 409);
    if (b.rev !== d.at) throw new Bad('notyet', 409); // ডিভাইসে যা দেখছেন ঠিক সেটিই প্রকাশ হবে
    const body = plain(d.doc).replace(/\s+/g, ' ').trim(), title = String(d.title || '').trim().slice(0, 300), shots = [...new Set(images(d.doc))]; if (!title && !body && !shots.length) throw new Bad('blank');
    const snap = JSON.stringify({ title, doc: d.doc }); if (new TextEncoder().encode(snap).length > BIG) throw new Bad('sharebig', 413);
    const old = await rowOf(env, u, note); if (old?.blocked) throw new Bad('blocked', 403);
    const have = new Set((await env.DB.prepare('SELECT id FROM assets WHERE user=? AND note=?').bind(u.id, note).all()).results.map(x => x.id));
    if (shots.some(x => !have.has(x))) throw new Bad('notyet', 409);
    await limit(env, 'share:' + u.id, 200, 86400);
    if (!old) { if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM shares WHERE user=?').bind(u.id).first()).n >= MAX) throw new Bad('sharemax', 409); await limit(env, 'sharenew:' + u.id, NEW_A_DAY, 86400); }
    if (slug && await env.DB.prepare('SELECT 1 FROM shares WHERE user=? AND slug=? AND note!=?').bind(u.id, slug, note).first()) throw new Bad('slugused', 409);
    try { await env.DB.prepare('UPDATE users SET name=?, bio=?, username=COALESCE(username,?) WHERE id=?').bind(name, bio, user, u.id).run(); } catch { throw new Bad('taken', 409); }
    const book = String(cite(d.doc) || '').slice(0, 120), now = Date.now(), id = old?.id || await newLink(env), file = `u/${u.id}/s/${id}-${crypto.randomUUID().slice(0, 12)}`;
    await env.FILES.put(file, snap);
    try {
      const r = await env.DB.prepare('INSERT INTO shares (id,user,note,mode,slug,title,excerpt,book,shots,lang,file,stamp,created,updated) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?13) ON CONFLICT(user,note) DO UPDATE SET mode=?4,slug=?5,title=?6,excerpt=?7,book=?8,shots=?9,lang=?10,file=?11,stamp=?12,hidden=0,updated=CASE WHEN stamp=?12 THEN updated ELSE ?13 END WHERE blocked=0')
        .bind(id, u.id, note, b.mode, slug, title, body.slice(0, 260), book, JSON.stringify(shots), lang, file, stampOf(d), now).run();
      if (!r.meta.changes) throw new Bad('blocked', 403);
    } catch (e) { await env.FILES.delete(file); if (e instanceof Bad) throw e; throw new Bad('slugused', 409); }
    if (old) await env.FILES.delete(old.file);
    // প্রকাশের মাঝেই নোটটি গোপন বা মোছা হয়ে গেলে প্রকাশ টিকবে না
    const after = await current(env, u, note); if (!after || after.enc || after.deleted) { await drop(env, u.id, note); throw new Bad('notyet', 409); }
    return { share: seen(await rowOf(env, u, note)), me: { username: user, name, bio } };
  },
  async 'POST share/off'(env, req, b) { const u = await who(env, req); await drop(env, u.id, okNote(b.note)); return {}; },
  async 'POST author'(env, req, b) { const u = await who(env, req); await env.DB.prepare('UPDATE users SET name=?, bio=? WHERE id=?').bind(text(b.name, 60, 1), text(b.bio ?? '', 200), u.id).run(); return {}; },
  async 'GET admin/reports'(env, req) {
    await admin(env, req, 'help');
    return { host: env.SHARE_HOST || '', list: (await env.DB.prepare('SELECT r.share, MAX(r.created) AS created, COUNT(*) AS n, GROUP_CONCAT(DISTINCT r.reason) AS reasons, SUBSTR(GROUP_CONCAT(r.words, \' | \'),1,600) AS words, s.title, s.blocked, u.username, u.name, u.id AS user FROM reports r JOIN shares s ON s.id=r.share LEFT JOIN users u ON u.id=s.user WHERE r.done=0 GROUP BY r.share ORDER BY n DESC, created DESC LIMIT 100').all()).results };
  },
  // যেকোনো ছোট লিঙ্ক আটকানো বা ছাড়া: নোট, হিসাব না পাকা খাতা তা নিজেই বোঝে
  async 'POST admin/link'(env, req, b) {
    const a = await admin(env, req, 'help'), id = text(b.link, 8, 8), v = b.block ? 1 : 0; if (typeof b.block !== 'boolean') throw new Bad('input');
    const r = await env.DB.batch([env.DB.prepare('UPDATE shares SET blocked=? WHERE id=?').bind(v, id), env.DB.prepare('UPDATE hlinks SET blocked=? WHERE id=?').bind(v, id), env.DB.prepare('UPDATE paka SET blocked=? WHERE link=?').bind(v, id), env.DB.prepare('UPDATE reports SET done=1 WHERE share=?').bind(id)]), i = r.slice(0, 3).findIndex(x => x.meta.changes); if (i < 0) throw new Bad('none', 404);
    const kind = ['share', 'hisab', 'paka'][i]; await logged(env, a, (i ? 'paka' : 'share') + (v ? '' : 'ok'), id); return { kind };
  },
  async 'POST admin/share'(env, req, b) { // {id, block}: আটকাও বা ছেড়ে দাও; দুই ক্ষেত্রেই রিপোর্টগুলো মীমাংসিত
    const a = await admin(env, req, 'help'), id = text(b.id, 8, 8); if (typeof b.block !== 'boolean') throw new Bad('input');
    const r = await env.DB.batch([env.DB.prepare('UPDATE shares SET blocked=? WHERE id=?').bind(b.block ? 1 : 0, id), env.DB.prepare('UPDATE reports SET done=1 WHERE share=?').bind(id)]); if (!r[0].meta.changes) throw new Bad('none', 404); await logged(env, a, b.block ? 'share' : 'shareok', id); return {};
  },
};
const cite = (n, deep = 0) => { if (deep > 40) return ''; if (n?.type === 'cite') return n.attrs?.book; for (const x of Array.isArray(n?.content) ? n.content : []) { const r = cite(x, deep + 1); if (r) return r; } return ''; };

/* ---------- পাঠকের পাতা: কোনো জাভাস্ক্রিপ্ট নেই ---------- */
const T = {
  bn: { hear: 'আয়াতের তিলাওয়াত শুনুন', app: 'ইলম দফতর', tag: 'ইলমের নোটখাতা', src: 'উৎস', vol: 'খণ্ড', page: 'পৃ.', none: 'শিরোনাম ছাড়া', more: 'লেখকের আরও লেখা', own: 'নিজের খাতা খুলুন', ownWhy: 'বাংলা, আরবি ও ইংরেজি নোট, কিতাবের উৎসসহ।', rep: 'এই লেখা নিয়ে অভিযোগ', repT: 'কী সমস্যা?', repW: 'অল্প কথায় লিখুন (ঐচ্ছিক)', repGo: 'অভিযোগ পাঠাও', repOk: 'অভিযোগ পেয়েছি। দেখে ব্যবস্থা নেওয়া হবে, ইনশাআল্লাহ।', back: 'লেখাটিতে ফিরুন', slow: 'অনেক অভিযোগ এসেছে। এক ঘণ্টা পরে চেষ্টা করুন।', gone: 'পাতাটি পাওয়া যায়নি', goneWhy: 'লিংকটি ভুল, অথবা লেখক লেখাটি সরিয়ে নিয়েছেন।', empty: 'এখনো কোনো লেখা প্রকাশ করা হয়নি।', r: { fake: 'প্রতারণা বা ক্ষতিকর লিংক', false: 'জাল হাদিস বা ভুল উদ্ধৃতি', abuse: 'গালি, গীবত বা অশ্লীলতা', copy: 'অন্যের লেখা বা নাম ব্যবহার', other: 'অন্য কিছু' } },
  en: { hear: 'Listen to the verse', app: 'Ilm Daftar', tag: 'Notebook for learning', src: 'Sources', vol: 'vol.', page: 'p.', none: 'Untitled', more: 'More from this writer', own: 'Start your own notebook', ownWhy: 'Notes in Bangla, Arabic and English, with book sources.', rep: 'Report this page', repT: 'What is wrong?', repW: 'Tell us briefly (optional)', repGo: 'Send report', repOk: 'Report received. We will look into it.', back: 'Back to the page', slow: 'Too many reports. Try again in an hour.', gone: 'Page not found', goneWhy: 'The link is wrong, or the writer took the page down.', empty: 'Nothing published yet.', r: { fake: 'Scam or harmful link', false: 'Fabricated hadith or false quotation', abuse: 'Abuse, backbiting or indecency', copy: 'Uses someone else’s writing or name', other: 'Something else' } },
  ar: { hear: 'استمع إلى الآية', app: 'دفتر العلم', tag: 'دفتر ملاحظات العلم', src: 'المصادر', vol: 'ج', page: 'ص', none: 'بلا عنوان', more: 'المزيد من الكاتب', own: 'ابدأ دفترك', ownWhy: 'ملاحظات بالعربية والبنغالية والإنجليزية مع مصادر الكتب.', rep: 'الإبلاغ عن هذه الصفحة', repT: 'ما المشكلة؟', repW: 'اشرح باختصار (اختياري)', repGo: 'إرسال البلاغ', repOk: 'وصل البلاغ وسننظر فيه إن شاء الله.', back: 'العودة إلى الصفحة', slow: 'بلاغات كثيرة. حاول بعد ساعة.', gone: 'الصفحة غير موجودة', goneWhy: 'الرابط خاطئ أو أن الكاتب أزال الصفحة.', empty: 'لم يُنشر شيء بعد.', r: { fake: 'احتيال أو رابط ضار', false: 'حديث موضوع أو نقل غير صحيح', abuse: 'إساءة أو غيبة أو فحش', copy: 'استعمال كتابة غيره أو اسمه', other: 'أمر آخر' } },
};
const LOC = { bn: 'bn-BD', en: 'en-GB', ar: 'ar-EG' }, numOf = l => n => new Intl.NumberFormat(LOC[l]).format(n), dateOf = (l, ts) => new Intl.DateTimeFormat(LOC[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' }).format(ts);
const HEAD = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'content-security-policy': "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self' data:; media-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" };
const d_ = s => { const d = dirOf(s); return d ? ` dir="${d}"` : ''; };
const go = (to, status = 302) => new Response(null, { status, headers: { location: to, 'cache-control': 'no-cache', 'referrer-policy': 'no-referrer' } });
export function shell(env, l, { title, desc = '', path = '/', image = '/og.png', index = false, kind = 'website', author = '', status = 200, body, cls = '' }) {
  const o = 'https://' + env.SHARE_HOST, t = T[l], wide = image === '/og.png';
  return new Response(`<!DOCTYPE html><html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(desc)}">${index ? `<link rel="canonical" href="${esc(o + path)}">` : '<meta name="robots" content="noindex">'}${author ? `<meta name="author" content="${esc(author)}">` : ''}<meta property="og:type" content="${kind}"><meta property="og:site_name" content="${t.app}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(o + path)}"><meta property="og:image" content="${esc(o + image)}">${wide ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#141e56"><link rel="icon" href="/icon-192.png"><link rel="stylesheet" href="/share.css"></head><body class="${cls}">${body}<footer class="end"><a class="home" href="${esc(env.APP_URL)}"><img src="/icon-192.png" alt="" width="44" height="44"><span><strong>${t.own}</strong><small>${t.app}: ${t.ownWhy}</small></span></a></footer></body></html>`, { status, headers: { ...HEAD, ...(index ? {} : { 'x-robots-tag': 'noindex' }) } });
}
export const lost = (env, l = 'bn') => { const t = T[l]; return shell(env, l, { title: t.gone, status: 404, cls: 'lost', body: `<main><div class="nq"><i></i><i></i><i></i></div><h1>${t.gone}</h1><p>${t.goneWhy}</p></main>` }); };
const JOIN = 'SELECT s.*, u.username, u.name AS uname, u.bio FROM shares s JOIN users u ON u.id=s.user WHERE u.blocked=0 AND s.blocked=0 AND s.hidden=0 AND ';
const link = s => s.mode === 'page' && s.username ? `/@${s.username}/${s.slug}` : '/' + s.id;

async function noteView(env, s, origin) {
  const f = await env.FILES.get(s.file); if (!f) return lost(env, s.lang);
  const x = JSON.parse(await f.text()), l = s.lang, t = T[l], num = numOf(l), shots = new Set(JSON.parse(s.shots)), page = s.mode === 'page';
  const { html, cites, allSide } = render(x.doc, { t, num, voice: /﴿/.test(JSON.stringify(x.doc)) ? await finder(env, origin) : null, img: id => shots.has(id) ? `/i/${s.id}/${id}` : '' }), name = s.uname || s.username || '';
  const more = page ? (await env.DB.prepare("SELECT slug,title,excerpt FROM shares WHERE user=? AND mode='page' AND blocked=0 AND hidden=0 AND id!=? ORDER BY created DESC LIMIT 3").bind(s.user, s.id).all()).results : [];
  const by = page ? `<a href="/@${esc(s.username)}"${d_(name)}>${esc(name)}</a>` : `<span${d_(name)}>${esc(name)}</span>`;
  return shell(env, l, { title: x.title || s.excerpt.slice(0, 70) || t.none, desc: s.excerpt.slice(0, 200), path: link(s), index: page, kind: 'article', author: name, image: [...shots][0] ? `/i/${s.id}/${[...shots][0]}` : undefined, cls: cites.length ? 'has-src' + (allSide ? ' all-side' : '') : '',
    body: `<main><article><header>${x.title ? `<h1${d_(x.title)}>${esc(x.title)}</h1>` : ''}<p class="by">${by}<time datetime="${new Date(s.updated).toISOString()}">${dateOf(l, s.updated)}</time></p></header><div class="prose">${html}</div>${cites.length ? `<section class="refs"><h2>${t.src}</h2><ol>${cites.map((c, i) => { const v = citeText(c, t); return `<li id="c${i + 1}"${d_(v)}><b>${num(i + 1)}</b><span>${esc(v)}</span></li>`; }).join('')}</ol></section>` : ''}</article><div class="nq"><i></i><i></i><i></i></div>${more.length ? `<nav class="more"><h2>${t.more}</h2>${more.map(m => item(t, s.username, m)).join('')}</nav>` : ''}<p class="rep"><a href="/report/${s.id}" rel="nofollow">${t.rep}</a></p></main>` });
}
const item = (t, user, m, l) => { const h = m.title || m.excerpt.slice(0, 70) || t.none; return `<a class="it" href="/@${esc(user)}/${esc(m.slug)}"><strong${d_(h)}>${esc(h)}</strong>${m.title && m.excerpt ? `<span${d_(m.excerpt)}>${esc(m.excerpt)}</span>` : ''}${l ? `<small>${m.book ? `<b${d_(m.book)}>${esc(m.book)}</b>` : ''}<time>${dateOf(l, m.updated)}</time></small>` : ''}</a>`; };
async function authorView(env, name) {
  const u = await env.DB.prepare('SELECT id,username,name,bio FROM users WHERE username=? AND blocked=0').bind(name).first(); if (!u) return lost(env);
  const l = (await env.DB.prepare("SELECT slug,title,excerpt,book,lang,updated FROM shares WHERE user=? AND mode='page' AND blocked=0 AND hidden=0 ORDER BY created DESC LIMIT 300").bind(u.id).all()).results; if (!l.length) return lost(env); // লেখা না থাকলে ইউজারনেমটি আছে কি না, তাও বলা হয় না
  const g = l[0].lang, t = T[g], n = u.name || u.username;
  return shell(env, g, { title: n, desc: u.bio || `${n}, ${t.app}`, path: '/@' + u.username, index: true, kind: 'profile', cls: 'author', body: `<main><header class="unwan"><h1${d_(n)}>${esc(n)}</h1><p class="un" dir="ltr">@${esc(u.username)}</p>${u.bio ? `<p${d_(u.bio)}>${esc(u.bio)}</p>` : ''}</header><nav class="list">${l.map(m => item(t, u.username, m, g)).join('')}</nav></main>` });
}
async function report(env, req, ctx, s) {
  const t = T[s.lang], back = `<p class="rep"><a href="${esc(link(s))}">${t.back}</a></p>`, frame = (b, status) => shell(env, s.lang, { title: t.rep, status, cls: 'form', body: `<main><h1>${t.repT}</h1><p class="of"${d_(s.title)}>${esc(s.title || s.excerpt.slice(0, 70))}</p>${b}${back}</main>` });
  if (req.method !== 'POST') return frame(`<form method="post">${Object.entries(t.r).map(([k, v], i) => `<label><input type="radio" name="reason" value="${k}"${i ? '' : ' required'}><span>${v}</span></label>`).join('')}<label class="w"><span>${t.repW}</span><textarea name="words" maxlength="500" rows="3" dir="auto"></textarea></label><button>${t.repGo}</button></form>`);
  let f; try { if (+req.headers.get('content-length') > 2e4) throw 0; f = await req.formData(); } catch { throw new Bad('input'); }
  const reason = String(f.get('reason')), words = String(f.get('words') || '').replace(/\s+/g, ' ').trim().slice(0, 500); if (!Object.hasOwn(T.bn.r, reason)) throw new Bad('input');
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  try { await limit(env, 'rep:' + ip, 5, 3600); await limit(env, 'rep:' + s.id, 50, 86400); } catch { return frame(`<p>${t.slow}</p>`, 429); }
  await env.DB.prepare('INSERT INTO reports (id,share,reason,words,created) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), s.id, reason, words, Date.now()).run();
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE share=? AND done=0').bind(s.id).first()).n;
  if (n === 1 || n === 5) ctx.waitUntil(tell(env, `শেয়ার করা নোটে অভিযোগ: ${T.bn.r[reason]}`, `লেখা: ${s.title || s.excerpt.slice(0, 70)}\nলেখক: ${s.uname || s.username}\nলিংক: https://${env.SHARE_HOST}/${s.id}\nকথা: ${words || 'নেই'}\n\nঅ্যাপের অ্যাডমিন পাতা থেকে দেখে আটকান বা ছেড়ে দিন।`).catch(e => console.error('mail', e.code || e.message)));
  return frame(`<p class="ok">${t.repOk}</p>`);
}
// পাঠকের পাতার ঠিকানা কি না। বাকি সব অ্যাপের
export const READER = /^\/(?:(?:[hk]\/)?[A-Za-z][A-Za-z0-9]{7}|@[^/]{1,90}(?:\/[^/]{1,180})?|report\/[^/]{1,20}|i\/[^/]{1,20}\/[^/]{1,80})\/?$/;
const MANY = { bn: 'অনেকবার ভুল লিঙ্ক খোলা হয়েছে। ১০ মিনিট পরে আবার চেষ্টা করুন।', en: 'Too many wrong links. Try again in 10 minutes.', ar: 'روابط خاطئة كثيرة. حاول بعد 10 دقائق.' };
// আন্দাজে লিঙ্ক খোঁজা ঠেকানো: এক জায়গা থেকে ১০ মিনিটে ৪০টি ভুলের পর ঠিক লিঙ্কও সাময়িক খোলে না
export async function view(env, req, ctx, raw) {
  const net = (req.headers.get('cf-connecting-ip') || 'local').split(':').slice(0, 4).join(':'), key = 'miss:' + sha(net).slice(0, 20), x = await env.DB.prepare('SELECT n FROM limits WHERE k=? AND until>?').bind(key, Date.now()).first();
  if (x?.n >= 40) return shell(env, 'bn', { title: T.bn.app, status: 429, cls: 'lost', body: `<main><div class="nq"><i></i><i></i><i></i></div>${Object.values(MANY).map(v => `<p${d_(v)}>${v}</p>`).join('')}</main>` });
  const r = await page(env, req, ctx, raw); if (r.status === 404 && !raw.startsWith('/i/')) await limit(env, key, 1e6, 600); return r;
}
async function page(env, req, ctx, raw) {
  let path; try { path = decodeURIComponent(raw); } catch { return lost(env); } if (path.length > 1) path = path.replace(/\/+$/, '');
  if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && path.startsWith('/report/'))) return new Response(null, { status: 405 });
  if (/^\/[hk]\//.test(path)) return go(path.slice(2)); // যে ফোনে অ্যাপ এখনো নতুন হয়নি, সেটি /h/ বা /k/ সহ লিঙ্ক বানায়
  let m, s; if (LINK.test(path.slice(1))) {
    const id = path.slice(1); s = await env.DB.prepare(JOIN + 's.id=?').bind(id).first(); if (s) return link(s) !== path ? go(link(s)) : noteView(env, s, new URL(req.url).origin);
    return await env.DB.prepare('SELECT 1 FROM hlinks WHERE id=?').bind(id).first() ? hisab(env, id, req) : paka(env, id, req);
  }
  if (m = /^\/@([a-z0-9._-]{3,30})$/i.exec(path)) return authorView(env, m[1].toLowerCase());
  if (m = /^\/@([a-z0-9._-]{3,30})\/([a-z0-9-]{1,60})$/i.exec(path)) { s = await env.DB.prepare(JOIN + "u.username=? AND s.slug=? AND s.mode='page'").bind(m[1].toLowerCase(), m[2].toLowerCase()).first(); return s ? noteView(env, s, new URL(req.url).origin) : lost(env); }
  if (m = /^\/report\/([A-Za-z0-9]{8})$/.exec(path)) { s = await env.DB.prepare(JOIN + 's.id=?').bind(m[1]).first(); return s ? report(env, req, ctx, s) : lost(env); }
  if (m = /^\/i\/([A-Za-z0-9]{8})\/([\w-]{1,64})$/.exec(path)) {
    s = await env.DB.prepare(JOIN + 's.id=?').bind(m[1]).first(); if (!s || !JSON.parse(s.shots).includes(m[2])) return new Response(null, { status: 404 });
    const a = await env.DB.prepare('SELECT type FROM assets WHERE user=? AND id=?').bind(s.user, m[2]).first(), o = a && await env.FILES.get(`u/${s.user}/a/${m[2]}`); if (!o) return new Response(null, { status: 404 });
    return new Response(o.body, { headers: { 'content-type': a.type, 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
  }
  return lost(env);
}
