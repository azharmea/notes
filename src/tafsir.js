// তাফসির: QuranEnc.com-এর আসল কপি (static/tf, বানায় data/make-tafsir.py)। লেখা হুবহু দেখানো হয়, শুধু অনুচ্ছেদে ভাগ ও মোটা অক্ষর; কিছু বাদ বা যোগ নয়।
import * as Q from './quran.js';
import { t, num } from './i18n.js';
import { h, sheet, btn } from './ui.js';
import { title } from './ayah.js';
const KIND = [['mk', 'tfMk', 'tfMkS'], ['zk', 'tfZk', 'tfZkS']], got = new Map(); let kind = 'mk'; try { if (localStorage.getItem('ilm-tf') === 'zk') kind = 'zk'; } catch {}
const load = (k, s) => { const u = `tf/${k}/${s + 1}.json`; if (!got.has(u)) got.set(u, fetch(u).then(r => { if (!r.ok) throw new Error('tf'); return r.json(); }).catch(e => { got.delete(u); throw e; })); return got.get(u); };
const rich = s => s.split(/(<b>[\s\S]*?<\/b>)/).map(x => x.startsWith('<b>') ? h('b', {}, x.slice(3, -4)) : x);
const paras = s => s.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => h('p', { class: /^\[[০-৯]+\]/.test(x) ? 'tfn' : null, dir: 'auto' }, rich(x)));
export function open(s, v) {
  let turn = 0; const body = h('div', { class: 'tbox tfb' });
  const step = n => { let a = s, b = v + n; if (b < 0) { a--; if (a < 0) return; b = Q.count(a) - 1; } else if (b >= Q.count(a)) { a++; if (a > 113) return; b = 0; } s = a; v = b; draw(true); };
  async function draw(top) {
    const me = ++turn, x = Q.verse(s, v), out = h('div', { class: 'tft', lang: 'bn' }, h('p', { class: 'dim' }, t('tiLoad')));
    d.querySelector('h2').textContent = title(s, v, v);
    body.replaceChildren(h('div', { class: 'seg tlang', role: 'group' }, KIND.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === kind), onclick: () => { kind = k; try { localStorage.setItem('ilm-tf', k); } catch {} draw(true); } }, t(l)))),
      h('p', { class: 'aya', dir: 'rtl', lang: 'ar' }, x.ar), out, h('p', { class: 'tfs' }, t(KIND.find(k => k[0] === kind)[2])), h('div', { class: 'tfnav' }, btn('back', t('tiPrev'), () => step(-1), { class: 'ib flip', disabled: !s && !v }), h('span', {}, `${num(v + 1)}/${num(Q.count(s))}`), btn('back', t('tiNext'), () => step(1), { class: 'ib tfx', disabled: s === 113 && v === Q.count(113) - 1 })));
    if (top) body.parentNode.scrollTop = 0;
    try { const r = (await load(kind, s))[v]; if (me !== turn) return; out.replaceChildren(...kind === 'mk' ? paras(r) : [h('div', { class: 'tftr' }, paras(r[0])), ...r[1].trim() ? paras(r[1]) : [h('p', { class: 'dim' }, t('tfNone'))]]); }
    catch { if (me !== turn) return; out.replaceChildren(h('p', {}, t('tfNet')), h('button', { type: 'button', class: 'main', onclick: () => draw() }, t('muRetry'))); }
  }
  const d = sheet(title(s, v, v), body, { class: 'full' }); draw();
}
