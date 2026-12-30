// দরজা: /api/* এখানে আসে, বাকি সব অ্যাপের ফাইল
import { Bad, json } from './util.js';
import { routes as auth } from './auth.js';
import { routes as sync, asset, sweep } from './sync.js';
import { routes as pay } from './pay.js';
import { routes as share, view, READER, lost } from './share.js';
import { routes as paka } from './paka.js';
import { routes as hisab } from './hisab.js';
import { invited, INVITE } from './ayat.js';
import { routes as khobor } from './khobor.js';
import { routes as dak, remind } from './dak.js';
import { routes as ilm, lesson, LESSON, tick } from './ilm.js';
import { routes as team } from './admins.js';
import { admin } from './pay.js';
import { ayat, AYAH } from './ayat.js';
import { nightly } from './backup.js';
import { tilawat, shobdo } from './tilawat.js';
import { jor, JOR, zikrAwaz } from './awaz.js';
import { mushaf } from './mushaf.js';
import { wbw, weekly } from './qf.js';
import { tafsir, nightly as tafsirs } from './tafsir.js';
const routes = { ...auth, ...sync, ...pay, ...share, ...khobor, ...paka, ...hisab, ...dak, ...ilm, ...team(admin) };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (READER.test(url.pathname) && /^(GET|HEAD|POST)$/.test(req.method)) { // পাঠকের পাতা: ছোট লিঙ্ক, লেখকের পাতা, অভিযোগ, ছবি
      const h = new Headers(req.headers); if (!h.has('x-tz') && req.cf) { h.set('x-tz', req.cf.timezone || ''); h.set('x-land', req.cf.country || ''); } // পাঠকের দেশের ঘড়ির জন্য; কোথাও জমা থাকে না
      try { return await view(env, new Request(req, { headers: h }), ctx, url.pathname); } catch (e) { if (e instanceof Bad) return new Response(null, { status: e.status }); console.error(url.pathname.split('/')[1].slice(0, 2), e.stack || e.message); return new Response(null, { status: 500 }); }
    }
    if (url.pathname.startsWith('/_s/')) return lost(env); // পুরনো ঠিকানা (ilmdaftar.pages.dev) এখানেই আসে; ওটি আর ব্যবহার হয় না
    if (/^\/admin\/?$/.test(url.pathname)) return new Response(null, { status: 302, headers: { location: '/?admin=1', 'cache-control': 'no-store' } }); // সহজ ঠিকানা; ঢোকার অনুমতি দেখে /api/admin
    if (AYAH.test(url.pathname) && /^(GET|HEAD)$/.test(req.method)) return ayat(env, req, url);
    if (INVITE.test(url.pathname) && /^(GET|HEAD)$/.test(req.method)) return invited(env, url);
    if (LESSON.test(url.pathname) && /^(GET|HEAD)$/.test(req.method)) return lesson(env, url);
    if (!url.pathname.startsWith('/api/')) { const f = await env.ASSETS.fetch(req); return f.status === 404 && (req.headers.get('accept') || '').includes('text/html') ? lost(env) : f; } // কাটা পড়া লিঙ্ক খুললে সাদা পাতা নয়
    try {
      const path = url.pathname.slice(5);
      if (req.method !== 'GET') { // অন্য সাইট থেকে আসা অনুরোধ আটকানো
        const o = req.headers.get('origin'); if (o && o !== url.origin || req.headers.get('x-app') !== '1') throw new Bad('origin', 403);
      }
      let r;
      if (path.startsWith('mushaf/') && req.method === 'GET') return await mushaf(env, req, ctx, path.slice(7));
      if (path === 'wbw' && req.method === 'GET') return await wbw(env, req);
      if (path.startsWith('tafsir/') && req.method === 'GET') return await tafsir(env, req, path.slice(7));
      if (path.startsWith('shobdo/') && req.method === 'GET') return await shobdo(env, req, ctx, path.slice(7));
      if (path.startsWith('zikr/') && req.method === 'GET') return await zikrAwaz(env, req, path.slice(5));
      if (path.startsWith('tilawat/') && req.method === 'GET') return await (JOR.test(path.slice(8)) ? jor : tilawat)(env, req, ctx, path.slice(8));
      if (path.startsWith('asset/') && /^(GET|POST)$/.test(req.method)) r = await asset(env, req, path.slice(6));
      else {
        const f = Object.hasOwn(routes, `${req.method} ${path}`) && routes[`${req.method} ${path}`]; if (!f) throw new Bad('none', 404);
        let body = {}; if (req.method !== 'GET') { if (+req.headers.get('content-length') > 30e6) throw new Bad('big', 413); try { body = await req.json(); } catch { throw new Bad('input'); } if (!body || typeof body !== 'object') throw new Bad('input'); }
        r = await f(env, req, body, ctx);
      }
      if (r instanceof Response) return r;
      return Array.isArray(r) ? json(r[0], 200, { 'set-cookie': r[1] }) : json(r);
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.code, ...e.more }, e.status);
      console.error(url.pathname, e.stack || e.message); return json({ error: 'server' }, 500);
    }
  },
  async scheduled(e, env) { // প্রতি ১০ মিনিটে ইলমের বাক্সের ঘড়ি; রাত ১:১৭-তে (UTC) রোজকার পরিষ্কার ও ব্যাকআপ। একটিই ঘড়ি, কারণ ফ্রি প্ল্যানে ঘড়ির সংখ্যা সীমিত
    const now = Date.now(), at = new Date(e.scheduledTime || now); await tick(env).catch(x => console.error('ilm', x.stack || x.message)); if (e.cron !== '17 1 * * *' && !(at.getUTCHours() === 1 && at.getUTCMinutes() === 17)) return;
    await env.DB.batch([env.DB.prepare('DELETE FROM limits WHERE until<?').bind(now), env.DB.prepare('DELETE FROM codes WHERE expires<?').bind(now), env.DB.prepare('DELETE FROM sessions WHERE seen<?').bind(now - 400 * 864e5)]);
    await nightly(env); await sweep(env).catch(e => console.error('sweep', e.message)); await remind(env).catch(e => console.error('remind', e.message)); await weekly(env); await tafsirs(env);
  },
};
