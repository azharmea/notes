// হিসাবের লিঙ্ক: একজন মানুষ লগইন ছাড়াই নিজের হিসাব দেখেন। খাতা থাকে নোটের মতো items-এ; পাতা খোলার মুহূর্তে সেখান থেকেই পড়া, তাই সবসময় শেষ অবস্থা
import { randomInt } from 'node:crypto';
import { Bad, text, limit } from './util.js';
import { who } from './auth.js';
import { admin } from './pay.js';
import { logged } from './admins.js';
import { load } from './sync.js';
import { shell, lost } from './share.js';
import { esc, dirOf } from './html.js';
import { zoneOf } from './zone.js';
import { say } from '../src/hisab-words.js';
import * as R from '../src/hisab-rules.js';
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', code = n => Array.from({ length: n }, () => AB[randomInt(AB.length)]).join(''), PAGE = 200;
const bookId = v => { if (!R.okId(v)) throw new Bad('input'); return v; };
async function read(env, user, book) { const r = await env.DB.prepare("SELECT data,file FROM items WHERE user=? AND kind='hisab' AND id=? AND gone=0").bind(user, book).first(), d = r && await load(env, r), b = d && R.clean(JSON.parse(d).hisab); return b && b.k === 'p' && !b.del ? b : null; } // দিনের খাতার কোনো লিঙ্ক হয় না
export const routes = {
  async 'GET hisab/links'(env, req) { const u = await who(env, req); return { host: env.SHARE_HOST, list: Object.fromEntries((await env.DB.prepare('SELECT id,book,who,blocked FROM hlinks WHERE user=?').bind(u.id).all()).results.map(x => [x.book, { id: x.id, who: x.who, ...(x.blocked && { no: 1 }) }])) }; },
  async 'POST hisab/link'(env, req, b) {
    const u = await who(env, req), book = bookId(b.book), name = text(b.who, 60, 1), lang = ['bn', 'en', 'ar'].includes(b.lang) ? b.lang : 'bn'; await limit(env, 'hl:' + u.id, 200, 3600); if (!await read(env, u.id, book)) throw new Bad('none', 404);
    const x = await env.DB.prepare('INSERT INTO hlinks (id,user,book,who,lang,at) VALUES (?1,?2,?3,?4,?5,?6) ON CONFLICT(user,book) DO UPDATE SET who=excluded.who, lang=excluded.lang RETURNING id,who,blocked').bind(code(16), u.id, book, name, lang, Date.now()).first();
    return { host: env.SHARE_HOST, link: { id: x.id, who: x.who, ...(x.blocked && { no: 1 }) } };
  },
  // অ্যাডমিনের আটকানো লিঙ্ক মুছে নতুন বানিয়ে পাশ কাটানো যায় না
  async 'POST hisab/unlink'(env, req, b) { const u = await who(env, req); await env.DB.prepare('DELETE FROM hlinks WHERE user=? AND book=? AND blocked=0').bind(u.id, bookId(b.book)).run(); return {}; },
  async 'POST admin/hisab'(env, req, b) { const a = await admin(env, req, 'help'); if (typeof b.block !== 'boolean') throw new Bad('input'); if (!(await env.DB.prepare('UPDATE hlinks SET blocked=? WHERE id=?').bind(b.block ? 1 : 0, text(b.link, 16, 16)).run()).meta.changes) throw new Bad('none', 404); await logged(env, a, b.block ? 'paka' : 'pakaok', b.link); return {}; },
};
/* ---------- বাইরের পাতা: ilmdaftar.pages.dev/h/… শুধু পড়া যায়, জাভাস্ক্রিপ্ট নেই ---------- */
const d_ = s => { const d = dirOf(s); return d ? ` dir="${d}"` : ''; };
export async function page(env, id, req) {
  const x = await env.DB.prepare('SELECT h.* FROM hlinks h JOIN users u ON u.id=h.user WHERE h.id=? AND h.blocked=0 AND u.blocked=0').bind(id).first(), b = x && await read(env, x.user, x.book); if (!b) return lost(env, x?.lang);
  const l = x.lang, t = (k, a, c) => esc(say(l, k, a, c)), m = v => esc(R.money(l, v, b.cur)), all = R.running(b).reverse(), bal = R.balance(b), pages = Math.max(1, Math.ceil(all.length / PAGE)), p = Math.min(pages, Math.max(1, parseInt(new URL(req.url).searchParams.get('p')) || 1)), Z = zoneOf(req);
  const today = new Intl.DateTimeFormat({ bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' }[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: Z.tz }).format(Date.now()), side = v => v ? t('pubOwe', v > 0 ? x.who : b.name, v > 0 ? b.name : x.who) : t('even');
  let day = ''; const rows = all.slice((p - 1) * PAGE, p * PAGE).map(e => { const h = e.day !== day ? `<li class="hd">${esc(R.dayText(l, day = e.day))}</li>` : ''; return `${h}<li class="hl"><div><p class="wh">${t('pubGave', e.d > 0 ? x.who : b.name)}${e.e ? ` <span class="ch g">${t('edited')}</span>` : ''}</p>${e.n ? `<p class="nt"${d_(e.n)}>${esc(e.n)}</p>` : ''}<p class="dt">${e.run ? `${side(e.run)}: ${m(e.run)}` : t('even')}</p></div><strong class="${e.d > 0 ? 'u' : 'd'}">${m(e.a)}</strong></li>`; }).join('');
  const nav = pages > 1 ? `<nav class="hn">${p > 1 ? `<a href="?p=${p - 1}">${t('pubNew')}</a>` : '<span></span>'}${p < pages ? `<a href="?p=${p + 1}">${t('pubOld')}</a>` : ''}</nav>` : '', title = say(l, 'pubB', x.who, b.name);
  return shell(env, l, { title, desc: say(l, 'pubT'), path: '/h/' + id, cls: 'paka hisab', body: `<main><header><p class="kd">${t('pubT')}</p><h1${d_(title)}>${esc(title)}</h1></header><section class="bal"><p>${side(bal)}</p>${bal ? `<strong>${m(bal)}</strong>` : ''}<small>${t('pubAt', today)}</small>${bal && b.due ? `<small>${t('dueT')}: ${esc(R.dayText(l, b.due))}</small>` : ''}</section><p class="pw">${t('pubW', x.who)}</p><h2>${t('pubAll')}</h2>${rows ? `<ol class="hls">${rows}</ol>` : `<p>${t('pubNone')}</p>`}${nav}</main>` });
}
