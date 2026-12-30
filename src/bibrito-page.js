// notes.ilmchat.com/statement?id=<লিঙ্ক>: যাঁর হিসাব তিনি লগইন ছাড়াই PDF নামান। শুধু এই ছোট পাতা, পুরো অ্যাপ নামে না
import { say } from './hisab-words.js';
import { dateBox } from './tarikh.js';
import * as R from './hisab-rules.js';
import { span, statement, fileName } from './bibrito.js';
const m = document.getElementById('m'), id = new URLSearchParams(location.search).get('id') || '';
const h = (tag, at, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(at || {})) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.filter(x => x != null)); return e; };
const GONE = { bn: 'হিসাবটি পাওয়া গেল না। লিঙ্ক বন্ধ বা বদলানো হয়ে থাকতে পারে।', en: 'This account was not found. The link may be off or changed.', ar: 'لم يُعثر على الحساب. ربما أُوقف الرابط أو تغيّر.' };
(async () => {
  let d = null; try { const r = await fetch('/api/hisab/open?id=' + encodeURIComponent(id)); if (r.ok) d = await r.json(); } catch {}
  if (!d) return m.replaceChildren(...Object.values(GONE).map(s => h('p', { dir: 'auto' }, s)));
  const l = d.lang, w = (k, a, b) => say(l, k, a, b), book = { lines: Object.fromEntries(d.lines.map((x, i) => [String(i).padStart(6, '0'), x])) }, end = R.balance(book); let per = 'all', url = '';
  document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = `${w('stT')}: ${d.who}`;
  const T = span('now')[1], a = h('input', { type: 'date', max: T, value: span('now')[0] }), z = h('input', { type: 'date', max: T, value: T }), own = h('div', { class: 'own', hidden: true }, h('label', {}, w('sFrom'), dateBox(a, l)), h('label', {}, w('sTo'), dateBox(z, l))), tell = h('p', { class: 'say', role: 'status' });
  const ch = h('div', { class: 'ch', role: 'group', 'aria-label': w('stPer') }, ...['all', 'now', 'last', 'own'].map(k => h('button', { type: 'button', 'data-v': k, 'aria-pressed': String(k === per), onclick: e => { per = k; own.hidden = k !== 'own'; tell.replaceChildren(); for (const b of ch.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, w('s_' + k))));
  const go = h('button', { type: 'button', class: 'go', onclick: async () => {
    const [from, to] = per === 'own' ? [a.value, z.value] : span(per); if (per === 'own' && !(R.okDay(from) && R.okDay(to) && from <= to)) return tell.replaceChildren(w('sBad')); go.disabled = true; tell.replaceChildren(w('sBusy'));
    try {
      const b = await statement({ ...d, book, from, to }), name = fileName(l, d.name).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ') + '.pdf', f = new File([b], name, { type: b.type }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
      const x = h('a', { href: url, download: name }); document.body.append(x); x.click(); x.remove(); tell.replaceChildren(...navigator.canShare?.({ files: [f] }) ? [h('button', { type: 'button', class: 'sh', onclick: () => navigator.share({ files: [f] }).catch(() => {}) }, w('sSend'))] : []);
    } catch (e) { console.error(e); tell.replaceChildren(w('sFail')); } finally { go.disabled = false; }
  } }, w('sDown'));
  m.replaceChildren(h('h1', { dir: 'auto' }, d.who), h('p', { class: 'who' }, `${w('stT')}: `, h('bdi', {}, d.name)), h('section', { class: 'sum' }, h('p', {}, end ? w('pubOwe', end > 0 ? d.who : d.name, end > 0 ? d.name : d.who) : w('even')), end ? h('strong', {}, R.money(l, end, d.cur)) : null), h('h2', {}, w('stPer')), ch, own, go, tell, h('a', { class: 'back', href: '/' + id }, w('sBack')));
})();
