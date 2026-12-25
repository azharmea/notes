// কুরআনের সূচিপত্র: ১১৪ সূরা, ৩০ পারা ও খোঁজা। চাপ দিলে মদিনা মুসহাফের পাতা খোলে (tilawat.js)
import * as Q from './quran.js';
import * as M from './mushaf.js';
import * as Tila from './tilawat.js';
import * as Hf from './hifz.js';
import * as Safha from './safha.js';
import { t, num, lang } from './i18n.js';
import { h, icon } from './ui.js';
let tab = 'sura', ready = false, bad = false;
const name = s => lang() === 'ar' ? 'سورة ' + Q.arName(s) : lang() === 'en' ? Q.enName(s) : Q.nameOf(s);
const pg = p => t('onPage').replace('#', num(p)), AR = /[\u0621-\u064a]/;
// redraw: তালিকা নতুন করে আঁকা; top: তালিকার শুরুতে ফেরা
export function panel(q, redraw, top) {
  if (M.edition() !== Tila.nowEd() && !bad) ready = false;
  if (!ready) {
    if (bad) return [h('div', { class: 'none' }, h('p', {}, t('ayahNet')), h('button', { type: 'button', class: 'main', onclick: () => { bad = false; redraw(); } }, t('muRetry')))];
    M.pickEd(Tila.nowEd()).then(() => { ready = true; }, () => { bad = true; }).then(redraw); return [h('div', { class: 'none' }, h('p', {}, t('tiLoad')))];
  }
  const now = Tila.lastPage(), row = (n, a, b, ar, from, on) => h('button', { type: 'button', class: 'sura', 'aria-current': on ? 'true' : null, onclick: () => Tila.mushaf(null, from) }, h('i', { class: 'sno' }, h('b', {}, num(n))), h('span', {}, h('strong', {}, a), h('small', {}, b)), ar && h('em', { lang: 'ar', dir: 'rtl' }, ar));
  const sura = s => { const p = M.pageOf(s, 0), end = s < 113 ? M.pageOf(s, Q.count(s) - 1) : M.PAGES; return row(s + 1, name(s), t('ayahs').replace('#', num(Q.count(s))) + ', ' + pg(p), lang() === 'ar' ? null : Q.arName(s), { s, v: 0 }, now > 1 && now >= p && now <= end); };
  if (q) {
    const hits = Q.find(q, 40), out = [];
    for (const x of hits) {
      if (x.why === 'whole') { out.push(sura(x.s)); continue; }
      const to = x.to ?? x.v, xs = Array.from({ length: to - x.v + 1 }, (_, i) => Q.verse(x.s, x.v + i)), one = xs[0];
      out.push(h('button', { type: 'button', class: 'sura vr', onclick: () => Tila.mushaf(xs, null, true) }, h('span', {}, h('small', {}, `${name(x.s)} ${num(x.v + 1)}${to > x.v ? '-' + num(to + 1) : ''}, ${pg(M.pageOf(x.s, x.v))}`), h('q', { lang: 'ar', dir: 'rtl', class: one.ar.length > 130 ? 'long' : null }, one.ar.replace(/^۞\s*/, '')), lang() === 'ar' ? null : h('span', { class: 'vb' }, one.bn))));
    }
    return out.length ? out : [h('p', { class: 'none' }, t('noSura'))];
  }
  const tabs = h('div', { class: 'seg qtab', role: 'group' }, [['sura', 'muSura'], ['juz', 'muJuz']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { tab = k; top(); } }, t(l))));
  const list = tab === 'sura' ? Array.from({ length: 114 }, (_, s) => sura(s)) : Array.from({ length: 30 }, (_, i) => { const [s, v] = M.juzAt(i + 1), p = M.juzPage(i + 1); return row(i + 1, `${t('muJuz')} ${num(i + 1)}`, `${name(s)} ${num(v + 1)}, ${pg(p)}`, null, { s, v }, now > 1 && M.juzOf(now) === i + 1); });
  const eds = Tila.editions(), pick = eds.length > 1 ? h('div', { class: 'eds', role: 'group', 'aria-label': t('edT') }, eds.map(([k, l]) => h('button', { type: 'button', class: 'ed ed-' + k, 'aria-pressed': String(k === Tila.nowEd()), onclick: async e => { e.currentTarget.classList.add('busy'); await Tila.chooseEd(k); redraw(); } }, h('i', { 'aria-hidden': 'true', lang: 'ar', dir: 'rtl' }, 'بِسۡمِ'), h('span', {}, h('strong', {}, t(l)), h('small', {}, t(l + '2')))))) : null;
  return [Safha.card(), Tila.resume(), pick, Hf.cards(), tabs, h('div', { class: 'suras' }, list)].filter(Boolean);
}
