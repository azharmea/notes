// "হাদিস বসাও": আরবি, অনুবাদ ও উৎস আলাদা ঘরে। কিতাবের নাম ছাড়া বসে না।
import { t, num, lang } from './i18n.js';
import { h, sheet } from './ui.js';
const BOOKS = { bn: ['সহীহ বুখারী', 'সহীহ মুসলিম', 'সুনান আবু দাউদ', 'জামে তিরমিযী', 'সুনান নাসাঈ', 'সুনান ইবনে মাজাহ', 'মুওয়াত্তা মালিক', 'মুসনাদ আহমাদ', 'রিয়াদুস সালিহীন', 'মিশকাতুল মাসাবীহ'], ar: ['صحيح البخاري', 'صحيح مسلم', 'سنن أبي داود', 'جامع الترمذي', 'سنن النسائي', 'سنن ابن ماجه', 'موطأ مالك', 'مسند أحمد', 'رياض الصالحين', 'مشكاة المصابيح'], en: ['Sahih al-Bukhari', 'Sahih Muslim', 'Sunan Abi Dawud', 'Jami at-Tirmidhi', 'Sunan an-Nasai', 'Sunan Ibn Majah', 'Muwatta Malik', 'Musnad Ahmad', 'Riyad as-Salihin', 'Mishkat al-Masabih'] };
const GRADE = { bn: ['সহীহ', 'হাসান', 'যঈফ'], ar: ['صحيح', 'حسن', 'ضعيف'], en: ['Sahih', 'Hasan', 'Daif'] }, WORD = { bn: 'হাদিস', ar: 'حديث', en: 'Hadith' };
const para = s => s.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => ({ type: 'paragraph', content: [{ type: 'text', text: x }] }));
export function nodes({ ar, tr, who, book, no, grade }) {
  const ps = [...para(ar), ...para(tr)], first = para(ar).length; if (who && ps[first]) ps[first].content.unshift({ type: 'text', marks: [{ type: 'bold' }], text: who.replace(/[\s,،:]+$/, '') + (lang() === 'ar' ? '، ' : ', ') }); else if (who) ps.push({ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: who }] });
  ps.at(-1).content.push({ type: 'cite', attrs: { book, author: '', vol: '', page: '', pub: '', note: [WORD[lang()] + (no ? ' ' + no.replace(/\d/g, d => num(+d)) : ''), grade].filter(Boolean).join(', ') } });
  return [{ type: 'blockquote', content: ps }, { type: 'paragraph' }];
}
export function open(insert) {
  const L = lang(), F = {}, err = h('p', { class: 'err', role: 'alert' }); let grade = '';
  const one = (k, label, tag, p = {}) => h('label', { class: 'full' }, h('span', {}, label), F[k] = h(tag, { id: 'hd-' + k, autocomplete: 'off', dir: 'auto', oninput: () => { err.textContent = ''; }, ...p }));
  const list = h('datalist', { id: 'hd-books' }, BOOKS[L].map(v => h('option', { value: v }))), marks = h('div', { class: 'seg', role: 'group', 'aria-label': t('hdGrade') }, ['', ...GRADE[L]].map(g => h('button', { type: 'button', 'aria-pressed': String(!g), onclick: e => { grade = g; for (const b of marks.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, g || t('hdNoGrade'))));
  const d = sheet(t('hadis'), h('form', { class: 'hdform', onsubmit: e => {
    e.preventDefault(); const v = Object.fromEntries(Object.entries(F).map(([k, i]) => [k, i.value.trim()])); err.textContent = !v.ar && !v.tr ? t('hdNeedText') : !v.book ? t('hdNeedBook') : ''; if (err.textContent) return (v.ar || v.tr ? F.book : F.ar).focus(); d.close(); insert(nodes({ ...v, grade }));
  } }, h('div', { class: 'fields' }, one('ar', t('hdAr'), 'textarea', { rows: '4', dir: 'rtl', lang: 'ar', class: 'hdar' }), one('who', t('hdWho'), 'input', { placeholder: t('hdWho2') }), one('tr', t('hdTr'), 'textarea', { rows: '4' }), one('book', t('hdBook'), 'input'), one('no', t('hdNo'), 'input', { inputmode: 'numeric' }), h('div', { class: 'full' }, h('span', { class: 'hdl' }, t('hdGrade')), marks)), list, err, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, t('cancel')), h('button', { class: 'main' }, t('hdPut')))), { class: 'big' });
  F.book.setAttribute('list', 'hd-books'); F.ar.focus();
}
