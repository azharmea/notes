// "আয়াত বসাও" পর্দা: খুঁজে দেখায়, ব্যবহারকারী বাছলে তবেই নোটে বসে
import * as Q from './quran.js';
import { t, num, lang } from './i18n.js';
import { h, icon, sheet } from './ui.js';
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const title = (s, v, to) => { const r = to > v ? `${num(v + 1)}-${num(to + 1)}` : num(v + 1); return lang() === 'ar' ? `سورة ${Q.arName(s)}، الآية ${r}` : lang() === 'en' ? `Surah ${Q.enName(s)}, verse ${r}` : `সূরা ${Q.nameOf(s)}, আয়াত ${r}`; };
export function nodes(s, v, to, meaning) {
  const ar = [], bn = []; for (let i = v; i <= to; i++) { const x = Q.verse(s, i); ar.push(`${x.ar} ﴿${AR(i + 1)}﴾`); bn.push(to > v ? `(${num(i + 1)}) ${x.bn}` : x.bn); }
  const cite = { type: 'cite', attrs: { book: t('quranBook'), author: '', vol: '', page: '', pub: meaning ? t('quranBy') : '', note: title(s, v, to) } };
  return [{ type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: ar.join(' ') }, cite] }] }, ...(meaning ? [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'অর্থ: ' }, { type: 'text', text: bn.join(' ') }] }] : []), { type: 'paragraph' }];
}
let withBn = null;
export function open(insert, start = '') {
  withBn ??= lang() === 'bn'; const box = h('div', { class: 'ayahs', role: 'listbox', 'aria-label': t('ayah') }), q = h('input', { id: 'ayq', type: 'search', dir: 'auto', autocomplete: 'off', placeholder: t('ayahHint'), 'aria-label': t('ayahHint'), value: start });
  const bn = h('input', { type: 'checkbox', id: 'aybn', checked: withBn, onchange: () => { withBn = bn.checked; draw(); } });
  const pick = r => { d.close(); insert(nodes(r.s, r.v, r.to ?? r.v, withBn)); };
  const card = r => { const to = r.to ?? r.v, last = Q.count(r.s) - 1, xs = Array.from({ length: to - r.v + 1 }, (_, i) => Q.verse(r.s, r.v + i));
    return h('div', { class: 'ay', role: 'option' }, h('button', { type: 'button', class: 'aytap', onclick: () => pick(r) }, h('span', { class: 'ayt' }, title(r.s, r.v, to), r.why === 'near' ? h('i', {}, t('ayahNear')) : null), h('span', { class: 'aya', dir: 'rtl', lang: 'ar' }, xs.map((x, i) => `${x.ar} ﴿${AR(r.v + i + 1)}﴾`).join(' ')), withBn ? h('span', { class: 'ayb', lang: 'bn' }, xs.map(x => x.bn).join(' ')) : null),
      h('span', { class: 'ayx' }, to < last && to - r.v < 19 ? h('button', { type: 'button', class: 'plain', onclick: () => { r.to = to + 1; draw(); } }, t('ayahNext')) : null, h('button', { type: 'button', class: 'main', onclick: () => pick(r) }, t('ayahPut')))); };
  let res = [], timer; const draw = () => box.replaceChildren(...(res.length ? res.map(card) : [h('p', { class: 'none' }, q.value.trim() ? t('ayahNone') : t('ayahTry'))]));
  const go = async () => { try { await Q.load(); } catch { box.replaceChildren(h('p', { class: 'none' }, t('ayahNet'))); return; } res = Q.find(q.value).map(r => ({ ...r })); draw(); box.scrollTop = 0; };
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(go, 120); }); q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); clearTimeout(timer); go().then(() => { if (res.length === 1 || res[0]?.why === 'num') pick(res[0]); }); } });
  const d = sheet(t('ayah'), [h('label', { class: 'find' }, icon('search'), q), h('label', { class: 'aybn' }, bn, h('span', {}, t('ayahBn'))), box, h('p', { class: 'aysrc' }, t('ayahSrc'))], { class: 'big aybox' });
  go(); q.focus();
}
