// বাংলা তাফসির। মুখতাসার ও যাকারিয়া: QuranEnc.com-এর আসল কপি (static/tf, বানায় data/make-tafsir.py)। ইবনে কাসীর, আহসানুল বায়ান ও ফাতহুল মাজীদ: Quran Foundation থেকে সার্ভার হয়ে (server/tafsir.js)।
// লেখা হুবহু দেখানো হয়, শুধু অনুচ্ছেদে ভাগ ও মোটা অক্ষর; কিছু বাদ বা যোগ নয়।
import * as Q from './quran.js';
import { t, num } from './i18n.js';
import { h, sheet, btn } from './ui.js';
import { title } from './ayah.js';
const KIND = [['mk', 'tfMk', 'tfMkS'], ['ik', 'tfIk', 'tfIkS'], ['ab', 'tfAb', 'tfAbS'], ['zk', 'tfZk', 'tfZkS'], ['fm', 'tfFm', 'tfFmS']], NET = new Set(['ik', 'ab', 'fm']), WEEK = 6 * 864e5, got = new Map(); let kind = 'mk'; try { const k = localStorage.getItem('ilm-tf'); if (KIND.some(x => x[0] === k)) kind = k; } catch {}
const box = async () => { try { return await caches.open('ilm-tf'); } catch { return null; } };
// একবার নামা সূরা ডিভাইসে থাকে; সপ্তাহে একবার নিজে মিলিয়ে নেয়, উৎস তুলে নিলে এখান থেকেও যায়
async function pull(k, s) {
  const u = `/api/tafsir/${k}/${s + 1}`, c = await box(), m = await c?.match(u).catch(() => null); let D = null, at = 0; if (m) { at = +m.headers.get('x-at') || 0; D = await m.json().catch(() => null); }
  const put = x => c?.put(u, new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json', 'x-at': String(Date.now()) } })).catch(() => {});
  if (D && Date.now() - at < WEEK) return D.r;
  try { const r = await fetch(u + (D ? '?v=' + D.v : '')); if (!r.ok) throw new Error('tf'); const x = await r.json(); if (x.gone) { await c?.delete(u); D = null; throw new Error('gone'); } if (x.same && D) { await put(D); return D.r; } if (!Array.isArray(x.r)) throw new Error('tf'); await put(x); return x.r; }
  catch (e) { if (D) return D.r; throw e; }
}
const load = (k, s) => { const u = k + s; if (!got.has(u)) { if (got.size > 8) got.delete(got.keys().next().value); got.set(u, (NET.has(k) ? pull(k, s) : fetch(`tf/${k}/${s + 1}.json`).then(r => { if (!r.ok) throw new Error('tf'); return r.json(); })).catch(e => { got.delete(u); throw e; })); } return got.get(u); };
const rich = s => s.split(/(<b>[\s\S]*?<\/b>)/).map(x => x.startsWith('<b>') ? h('b', {}, x.slice(3, -4)) : x);
const paras = s => s.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => h('p', { class: /^\[[০-৯]+\]/.test(x) ? 'tfn' : null, dir: 'auto' }, rich(x)));
// উৎসের HTML কখনো সরাসরি বসানো হয় না: শুধু p, b, em, u, br নেওয়া হয়, বাকি ট্যাগ ও সব attribute বাদ, লেখা পুরোটাই থাকে
const OKAY = new Set(['B', 'EM', 'U', 'BR', 'STRONG', 'I']);
function safe(html) {
  const out = []; let p = null; const flush = () => { if (p && p.textContent.trim()) out.push(p); p = null; }, here = ar => p ??= h('p', ar ? { class: 'tfar', dir: 'rtl', lang: 'ar' } : { dir: 'auto' });
  const walk = (n, into, ar) => { for (const c of n.childNodes) { if (c.nodeType === 3) { if (into || c.data.trim()) (into || here(ar)).append(c.data); } else if (c.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(c.tagName)) continue; else if (OKAY.has(c.tagName)) { const e = document.createElement(c.tagName); (into || here(ar)).append(e); walk(c, e, ar); } else if (into) walk(c, into, ar); else { flush(); walk(c, null, ar || c.classList.contains('arabic')); flush(); } } };
  walk(new DOMParser().parseFromString(html, 'text/html').body, null, false); flush(); return out;
}
export function open(s, v) {
  let turn = 0; const body = h('div', { class: 'tbox tfb' });
  const step = n => { let a = s, b = v + n; if (b < 0) { a--; if (a < 0) return; b = Q.count(a) - 1; } else if (b >= Q.count(a)) { a++; if (a > 113) return; b = 0; } s = a; v = b; draw(true); };
  const tabs = h('div', { class: 'tfk', role: 'group', 'aria-label': t('tfT') }, KIND.map(([k, l]) => h('button', { type: 'button', 'data-k': k, onclick: () => { kind = k; try { localStorage.setItem('ilm-tf', k); } catch {} draw(true); } }, t(l))));
  async function draw(top) {
    const me = ++turn, x = Q.verse(s, v), out = h('div', { class: 'tft tf-' + kind, lang: 'bn' }, h('p', { class: 'dim' }, t('tiLoad'))), many = h('p', { class: 'tfm', hidden: true });
    d.querySelector('h2').textContent = title(s, v, v); for (const b of tabs.children) { const on = b.dataset.k === kind; b.setAttribute('aria-pressed', String(on)); if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2 }); }
    const nav = h('div', { class: 'tfnav' }, btn('back', t('tiPrev'), () => step(-1), { class: 'ib flip', disabled: !s && !v }), h('span', {}, `${num(v + 1)}/${num(Q.count(s))}`), btn('back', t('tiNext'), () => step(1), { class: 'ib tfx', disabled: s === 113 && v === Q.count(113) - 1 }));
    const rest = [h('p', { class: 'aya', dir: 'rtl', lang: 'ar' }, x.ar), many, out, h('p', { class: 'tfs' }, t(KIND.find(k => k[0] === kind)[2])), nav]; if (!tabs.parentNode) body.append(tabs); while (tabs.nextSibling) tabs.nextSibling.remove(); tabs.after(...rest);
    if (top) body.parentNode.scrollTop = 0;
    try {
      const r = await load(kind, s); if (me !== turn) return;
      if (NET.has(kind)) { const a = r.filter(k => k[0] <= v + 1 && v + 1 <= k[1]); if (a.length && a[0][0] !== a[0][1]) { many.hidden = false; many.textContent = t('tfMany').replace('#', num(a[0][0])).replace('@', num(a[0][1])); } out.replaceChildren(...a.length ? a.flatMap(k => safe(k[2])) : [h('p', { class: 'dim' }, t('tfNone'))]); }
      else out.replaceChildren(...kind === 'mk' ? paras(r[v]) : [h('div', { class: 'tftr' }, paras(r[v][0])), ...r[v][1].trim() ? paras(r[v][1]) : [h('p', { class: 'dim' }, t('tfNone'))]]);
    } catch { if (me !== turn) return; out.replaceChildren(h('p', {}, t('tfNet')), h('button', { type: 'button', class: 'main', onclick: () => draw() }, t('muRetry'))); }
  }
  const d = sheet(title(s, v, v), body, { class: 'full' }); draw();
}
