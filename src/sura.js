// কুরআনের সূচিপত্র: ১১৪ সূরা, ৩০ পারা ও খোঁজা। চাপ দিলে মদিনা মুসহাফের পাতা খোলে (tilawat.js)
import * as Q from './quran.js';
import * as M from './mushaf.js';
import * as Tila from './tilawat.js';
import * as Hf from './hifz.js';
import * as Safha from './safha.js';
import * as Jao from './jao.js';
import { t, num, lang } from './i18n.js';
import { h, icon } from './ui.js';
let tab = 'sura', ready = false, bad = false;
const name = s => lang() === 'ar' ? 'سورة ' + Q.arName(s) : lang() === 'en' ? Q.enName(s) : Q.nameOf(s);
const pg = p => t('onPage').replace('#', num(p)), AR = /[\u0621-\u064a]/;
// redraw: তালিকা নতুন করে আঁকা; top: তালিকার শুরুতে ফেরা
export function panel(q, redraw, top) {
  if (!ready) {
    if (bad) return [h('div', { class: 'none' }, h('p', {}, t('ayahNet')), h('button', { type: 'button', class: 'main', onclick: () => { bad = false; redraw(); } }, t('muRetry')))];
    M.load().then(() => { ready = true; }, () => { bad = true; }).then(redraw); return [h('div', { class: 'none' }, h('p', {}, t('tiLoad')))];
  }
  const now = Tila.lastPage(), go = x => Tila.mushaf(null, { s: x.s, v: x.v }), sura = s => Jao.suraRow(s, now, go);
  if (q) {
    const P = Jao.placeRows(q, go), wait = Jao.english(q, redraw), hits = P.only ? [] : Q.find(q, 40), out = [...P.rows]; let en = false;
    for (const x of hits) {
      if (x.why === 'whole') { out.push(sura(x.s)); continue; }
      en ||= !!x.en; const to = x.to ?? x.v, xs = Array.from({ length: to - x.v + 1 }, (_, i) => Q.verse(x.s, x.v + i)), one = xs[0];
      out.push(h('button', { type: 'button', class: 'sura vr', onclick: () => Tila.mushaf(xs, null, true) }, h('span', {}, h('small', {}, `${name(x.s)} ${num(x.v + 1)}${to > x.v ? '-' + num(to + 1) : ''}, ${pg(M.pageOf(x.s, x.v))}`), h('q', { lang: 'ar', dir: 'rtl', class: one.ar.length > 130 ? 'long' : null }, one.ar.replace(/^۞\s*/, '')), Jao.sense(one, x, q))));
    }
    if (en) out.push(h('p', { class: 'wbs' }, t('enSrc'))); return out.length ? out : [h('p', { class: 'none' }, t(wait ? 'tiLoad' : 'jaoNo'))];
  }
  const tabs = h('div', { class: 'seg qtab', role: 'group' }, [['sura', 'muSura'], ['juz', 'muJuz'], ['page', 'muPage'], ['mark', 'avMarks']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { tab = k; top(); } }, t(l))));
  const list = tab === 'mark' ? Hf.marks().map(x => { const y = Q.verse(x.s, x.v); return h('button', { type: 'button', class: 'sura vr', onclick: () => Tila.mushaf([y], null, true) }, h('span', {}, h('small', {}, `${name(x.s)} ${num(x.v + 1)}, ${pg(M.pageOf(x.s, x.v))}`), h('q', { lang: 'ar', dir: 'rtl', class: y.ar.length > 130 ? 'long' : null }, y.ar.replace(/^۞\s*/, '')), lang() === 'ar' ? null : h('span', { class: 'vb' }, y.bn))); }) : tab === 'sura' ? Array.from({ length: 114 }, (_, s) => sura(s)) : tab === 'page' ? [Jao.pageGrid(now, go)] : Array.from({ length: 30 }, (_, i) => Jao.juzRow(i + 1, now, go));
  return [h('div', { class: 'qgrid' }, Safha.card(), Tila.resume(), h('button', { type: 'button', class: 'hfc avc', onclick: () => Tila.byAyah() }, icon('rows'), h('span', {}, h('strong', {}, t('avT')), h('small', {}, t('avSub')))), Hf.cards()), tabs, h('div', { class: 'suras' }, list.length ? list : h('p', { class: 'none' }, t('avNoMark')))].filter(Boolean);
}
