// পড়ার পর্দা: পুরো ডিসপ্লে জুড়ে শুধু লেখা। নামাতে, শেয়ার করতে ও অক্ষর বড়-ছোট করতে উপরে কয়েকটি বোতাম; নিচে নামলে সেগুলো সরে যায়
import { render, dirOf, digest } from './editor.js';
import { citeText } from './export.js';
import * as Tila from './tilawat.js';
import { t, num, lang } from './i18n.js';
import { h, btn } from './ui.js';
const KEY = 'ilm-reader', P = { fs: 19, tone: 'white' }; let box = null, own = false;
try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); if (x.fs >= 15 && x.fs <= 34) P.fs = x.fs; if (['white', 'cream', 'dark'].includes(x.tone)) P.tone = x.tone; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch {} };
export const isOpen = () => !!box;
export function close() { if (!box) return; const f = over; over = null; if (box.querySelector('#tilabox')) Tila.close(); if (f) setTimeout(f); box.remove(); box = null; document.body.classList.remove('rdon'); removeEventListener('keydown', esc, true); if (own && document.fullscreenElement) document.exitFullscreen().catch(() => {}); own = false; }
let over = null;
const shut = () => history.state?.rd ? history.back() : close();
const esc = e => { if (e.key === 'Escape' && box && !Tila.isOpen() && !document.querySelector('dialog')) { e.preventDefault(); e.stopPropagation(); shut(); } };
export async function open({ title, doc, sub, tags }, { onSave, onShare, onKeep, onEnd, lesson, label, foot, ...o }) {
  over = null; const back = !!box; close(); const body = await render(doc), cites = digest(doc).cites; body.querySelectorAll('.cite').forEach((c, i) => { c.textContent = num(i + 1); });
  const face = () => { box.dataset.tone = P.tone; box.style.setProperty('--fs', P.fs + 'px'); dots.forEach(d => d.setAttribute('aria-pressed', String(d.dataset.t === P.tone))); };
  const size = d => { const y = scr.scrollTop / scr.scrollHeight; P.fs = Math.min(34, Math.max(15, P.fs + d)); keep(); face(); scr.scrollTop = y * scr.scrollHeight; };
  const dots = ['white', 'cream', 'dark'].map(k => h('button', { type: 'button', class: 'rdt', 'data-t': k, 'aria-label': t('rd_' + k), title: t('rd_' + k), onclick: () => { P.tone = k; keep(); face(); } }));
  const line = h('i', { class: 'rdp' }), top = h('header', { class: 'rdh' }, btn('x', t('close'), shut), h('span', { class: 'gap' }), h('button', { type: 'button', class: 'ib rda', 'aria-label': t('smaller'), onclick: () => size(-1.5) }, h('span', {}, 'অ−')), h('button', { type: 'button', class: 'ib rda big', 'aria-label': t('bigger'), onclick: () => size(1.5) }, h('span', {}, 'অ+')), h('span', { class: 'rdts', role: 'group', 'aria-label': t('rdTone') }, dots), h('span', { class: 'gap' }), onSave ? btn('download', t('save_'), onSave) : null, onKeep ? btn('notebook', t('ilKeep'), onKeep) : null, onShare ? btn('share', t('share'), onShare) : null);
  const page = h('article', { class: 'rdpage', lang: lang() }, lesson ? h('header', { class: 'ilhead' }, h('b', {}, label), h('h1', { dir: dirOf(title) || 'ltr' }, title), h('p', {}, (o.sub || []).filter(Boolean).map(x => h('span', {}, x)))) : [title ? h('h1', { dir: dirOf(title) || 'ltr' }, title) : null, h('p', { class: 'rds' }, h('span', {}, sub), (tags || []).map(x => h('span', { dir: 'auto' }, '#' + x)))], body, cites.length ? h('section', { class: 'rdc' }, h('h2', {}, t('refs')), cites.map((c, i) => h('p', { dir: dirOf(citeText(c)) || 'ltr' }, h('b', {}, num(i + 1)), h('span', {}, citeText(c))))) : null, h('div', { class: 'rde', 'aria-hidden': 'true' }), foot || null);
  let last = 0; const scr = h('div', { class: 'rdscr', tabindex: '-1', onscroll: () => { const y = scr.scrollTop, max = scr.scrollHeight - scr.clientHeight; line.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 1})`; if (y > last + 8 && y > 90) box.classList.add('hid'); else if (y < last - 8 || y < 40) box.classList.remove('hid'); last = y; } }, page);
  over = onEnd || null; box = h('section', { id: 'reader', class: lesson ? 'lesson' : '', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('read') }, top, line, scr); face(); document.body.append(box); document.body.classList.add('rdon');
  Tila.listenPage(body); scr.addEventListener('click', e => { if (!e.target.closest('a,.ayq,button,#tilabox')) box.classList.toggle('hid'); }); addEventListener('keydown', esc, true); scr.focus({ preventScroll: true });
  try { if (!back || !history.state?.rd) history.pushState({ rd: 1 }, ''); } catch {}
  if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { own = true; if (!box) document.exitFullscreen().catch(() => {}); }, () => {});
}
