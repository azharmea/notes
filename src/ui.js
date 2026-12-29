// ছোট ছোট হাতিয়ার: এলিমেন্ট বানানো, আইকন, ডায়ালগ, বার্তা
import { t } from './i18n.js';
import icons from './icons.js';
import { bye, pull } from './motion.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(3).filter(x => x != null && x !== false));
  return e;
}
const parser = new DOMParser();
export const icon = name => document.importNode(parser.parseFromString(icons[name], 'image/svg+xml').documentElement, true);
export const btn = (ic, label, onclick, p = {}) => h('button', { type: 'button', class: 'ib', 'aria-label': label, title: label, onclick, ...p }, icon(ic));

// খোলা ডায়ালগের বাইরের কিছুতে চাপ লাগে না, তাই বার্তা সবচেয়ে উপরের ডায়ালগের ভেতরে বসে
const perch = () => { const b = document.getElementById('toasts'), host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body; if (b && b.parentNode !== host) host.append(b); };
export function toast(msg, action, fn, ms = 5000) {
  perch();
  const box = document.getElementById('toasts'), e = h('div', { class: 'toast', role: 'status' }, h('span', {}, msg));
  const x = setTimeout(() => e.remove(), ms);
  if (action) e.append(h('button', { type: 'button', onclick: () => { clearTimeout(x); e.remove(); fn(); } }, action));
  box.replaceChildren(e);
}
export function sheet(title, body, opts = {}) {
  const d = h('dialog', { class: 'dlg ' + (opts.class || ''), 'aria-label': title });
  d.append(h('header', {}, h('h2', {}, title), !opts.hard && btn('x', t('close'), () => d.close())), h('div', { class: 'dbody' }, body));
  if (opts.hard) d.addEventListener('cancel', e => e.preventDefault());
  else d.addEventListener('click', e => { if (e.target === d) d.close(); });
  // বন্ধের সব পথ (বোতাম, পেছনে, টান) d.close দিয়েই যায়; মাপটুকু তার আগেই নেওয়া হয়
  let r = null; const shut = d.close.bind(d); d.close = v => { if (d.open) r = d.getBoundingClientRect(); shut(v); };
  d.addEventListener('close', () => { if (d.querySelector('#toasts')) perch(); bye(d, r); d.remove(); opts.onclose?.(); });
  if (!opts.hard) { d.classList.add('pullme'); pull(d, d.firstChild, 'y', 1, () => d.close()); }
  document.body.append(d); d.showModal();
  return d;
}
export const ask = (title, text, yes, danger = true) => new Promise(ok => {
  let v = false;
  const d = sheet(title, [h('p', {}, text), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, t('cancel')), h('button', { type: 'button', class: danger ? 'danger' : 'main', onclick: () => { v = true; d.close(); } }, yes))], { onclose: () => ok(v) });
});
// fields: [{k,label,type,value,...}], check(values) ভুল থাকলে লেখা ফেরত দেয়
export const form = (title, { why, top, fields, yes = t('save'), check, extra, second, foot, hard }) => new Promise(ok => {
  let out = null;
  const err = h('p', { class: 'err', role: 'alert' }), inp = {};
  const go = h('button', { class: 'main' }, yes);
  const f = h('form', { onsubmit: async e => {
    e.preventDefault(); if (go.disabled) return;
    const v = Object.fromEntries(Object.entries(inp).map(([k, i]) => [k, i.value.trim()]));
    go.disabled = true; err.textContent = '';
    let bad; try { bad = check && await check(v); } catch (x) { bad = String(x.message || x); }
    go.disabled = false;
    if (bad) { err.textContent = bad; return; }
    out = v; d.close();
  } }, top, why && h('p', {}, why), h('div', { class: 'fields' }, fields.map(({ k, label, w, list, ...a }) => h('label', { class: w || '' }, h('span', {}, label), inp[k] = h('input', { dir: 'auto', autocomplete: 'off', ...a, list: undefined }), list && (() => { const id = 'dl-' + k; inp[k].setAttribute('list', id); return h('datalist', { id }, list.map(v => h('option', { value: v }))); })()))), err,
    h('div', { class: 'acts' }, extra && h('button', { type: 'button', class: 'plain', onclick: () => { extra[1](); d.close(); } }, extra[0]), !hard && h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, t('cancel')), go), second && h('button', { type: 'button', class: 'plain wide2', onclick: () => { second[1](); d.close(); } }, second[0]), foot);
  const d = sheet(title, f, { hard, onclose: () => ok(out) });
  Object.values(inp)[0]?.focus();
});
export function menu(anchor, items) {
  document.querySelector('.menu')?.remove();
  const m = h('div', { class: 'menu', role: 'menu' }, items.filter(Boolean).map(i => i === '-' ? h('hr') : i instanceof Node ? i : h('button', { type: 'button', role: 'menuitem', class: i.danger ? 'red' : '', onclick: () => { shut(); i.do(); } }, icon(i.icon), h('span', {}, i.label))));
  const host = anchor.closest?.('dialog') || document.body, o = host === document.body ? { left: 0, top: 0 } : host.getBoundingClientRect(); host.append(m); // ঘরের ভেতরের মেনু ঘরেই, নইলে ঘরের নিচে চাপা পড়ে
  const r = anchor.getBoundingClientRect(), w = m.offsetWidth, H = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, document.dir === 'rtl' ? r.left : r.right - w)) + 'px';
  m.style.top = Math.max(8, r.bottom + 6 + H > innerHeight ? Math.min(r.top - H - 6, innerHeight - H - 8) : r.bottom + 6) + 'px';
  if (o.left || o.top) { m.style.left = parseFloat(m.style.left) - o.left + 'px'; m.style.top = parseFloat(m.style.top) - o.top + 'px'; }
  const shut = () => { m.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', key, true); };
  const out = e => { if (!m.contains(e.target)) shut(); };
  const key = e => { if (e.key === 'Escape') { shut(); anchor.focus(); e.stopPropagation(); } const b = [...m.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') { b[(i + 1) % b.length].focus(); e.preventDefault(); } if (e.key === 'ArrowUp') { b[(i - 1 + b.length) % b.length].focus(); e.preventDefault(); } };
  setTimeout(() => { addEventListener('pointerdown', out, true); addEventListener('keydown', key, true); });
  m.querySelector('button')?.focus({ preventScroll: true });
  return shut;
}
