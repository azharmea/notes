// আয়াতের নিজের লিঙ্ক (notes.ilmchat.com/2.255) আর শেয়ারের কার্ড। কার্ড ফোনেই আঁকা হয়, কোথাও পাঠানো হয় না।
// আয়াত কখনো কাটা পড়ে না: লম্বা আয়াতে হরফ একটু ছোট হয়, তাতেও না ধরলে কার্ডটাই লম্বা হয়।
import * as Q from './quran.js';
import * as N from './native.js';
import { t, lang } from './i18n.js';
import { h, icon, sheet, toast } from './ui.js';
import { title } from './ayah.js';
import { plate } from './tazhib.js';
import { download } from './export.js';
import icons from './icons.js';
export const HOST = 'notes.ilmchat.com';
export const linkOf = x => `https://${HOST}/${x.s + 1}.${x.v + 1}`;
const AN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const textOf = x => `${x.ar} ﴿${AN(x.v + 1)}﴾\n\n${x.bn}\n(${title(x.s, x.v, x.v)})\n${linkOf(x)}`;
// ঠিকানা থেকে আয়াত: 2.255, 2:255, 2.255-257
export function parse(path) {
  const m = /^\/?(\d{1,3})[.:](\d{1,3})(?:-(\d{1,3}))?\/?$/.exec(path); if (!m) return null; const s = m[1] - 1, a = m[2] - 1, b = m[3] ? m[3] - 1 : a;
  if (s < 0 || s > 113 || a < 0 || b < a || a >= Q.count(s)) return null; return Array.from({ length: Math.min(b, Q.count(s) - 1) - a + 1 }, (_, i) => Q.verse(s, a + i));
}
// জমিন, কালি, অনুবাদ, হালকা লেখা, নম্বর, রেখা
const LOOK = [
  { id: 'kali', bg: ['#0b0b0c', '#17171a'], ink: '#fbf6e8', bn: '#dcd6c6', dim: '#a39c8a', no: '#e6c67f', rule: '#8f7134', plate: '#0b0b0c' },
  { id: 'sada', bg: ['#ffffff', '#f4f6fb'], ink: '#14161f', bn: '#33384a', dim: '#6a6f7e', no: '#8a6314', rule: '#d8c08a', plate: '#0b0b0c' },
  { id: 'sobuj', bg: ['#0d5a45', '#073528'], ink: '#fffdf5', bn: '#d8eae2', dim: '#9cc4b5', no: '#f0d798', rule: '#5d9a83', plate: '#06291f' },
  { id: 'nil', bg: ['#22329a', '#10184c'], ink: '#ffffff', bn: '#dbe0fb', dim: '#a5aee0', no: '#f0d798', rule: '#6673c9', plate: '#0c1240' },
];
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const W = 1080, PAD = 92;
function wrap(c, words, w) { const L = []; let cur = []; for (const x of words) { if (cur.length && c.measureText([...cur, x].join(' ')).width > w) { L.push(cur); cur = []; } cur.push(x); } if (cur.length) L.push(cur); return L; }
export async function paint(x, look, bn) {
  const K = LOOK.find(l => l.id === look) || LOOK[0], cv = document.createElement('canvas'), c = cv.getContext('2d'), ar = s => `${s}px "Q Hafs"`, tx = s => `400 ${s}px "Q Text"`;
  await Promise.all([document.fonts.load(ar(60), x.ar), document.fonts.load(tx(40), x.bn), document.fonts.load('400 40px "Q Head"', 'সূরা ' + Q.nameOf(x.s)), document.fonts.load('400 40px "Q Head"', 'سورة'), document.fonts.load('600 30px "Q UI"', 'ইলম 123')]); if (!document.fonts.check(ar(60), x.ar)) throw new Error('font');
  const words = [...x.ar.trim().split(/\s+/), AN(x.v + 1)], inner = W - PAD * 2; let s = 132, A, B = [], bs = 0, need = 0; const top = 288, foot = 236;
  for (;; s -= 4) { // মাপ বাছা: চৌকো-লম্বা (৪:৫) কার্ডে যত বড় হরফ ধরে
    c.font = ar(s); c.direction = 'rtl'; A = wrap(c, words, inner); if (A.length > 1 && A.at(-1).length === 1) { A.at(-1).unshift(A.at(-2).pop()); } // নম্বরটি একা নিচের সারিতে পড়ে না
    bs = Math.round(Math.max(31, Math.min(54, s * .46))); c.font = tx(bs); c.direction = 'ltr'; B = bn ? wrap(c, x.bn.split(/\s+/), inner) : []; need = A.length * s * 1.92 + (bn ? 74 + B.length * bs * 1.62 : 0); if (top + need + foot <= 1350 || s <= 52) break;
  }
  const H = Math.max(1350, Math.ceil(top + need + foot)); cv.width = W; cv.height = H;
  const g = c.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, K.bg[0]); g.addColorStop(1, K.bg[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const pl = await img(plate(W - 128, 128, { field: K.plate }).slice(5, -2)); c.drawImage(pl, 64, 72, W - 128, 128); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#f0d798'; const nm = 'سُورَةُ ' + Q.arName(x.s); let nz = 54; do c.font = `400 ${nz}px "Q Head"`; while (c.measureText(nm).width > 300 && nz-- > 30); c.fillText(nm, W / 2, 138);
  let y = top + Math.max(0, (H - top - foot - need) / 2); c.textBaseline = 'alphabetic';
  for (const l of A) { const last = l === A.at(-1), T = (last ? l.slice(0, -1) : l).join(' '), no = last ? l.at(-1) : ''; c.font = ar(s); c.direction = 'rtl'; c.textAlign = 'right'; const w = c.measureText(T).width, gap = s * .32, nw = no ? c.measureText(no).width + gap : 0, r = (W + w + nw) / 2, base = y + s * 1.25; c.fillStyle = K.ink; c.fillText(T, r, base); if (no) { c.fillStyle = K.no; c.fillText(no, r - w - gap, base); } y += s * 1.92; }
  if (bn) { y += 40; c.fillStyle = K.rule; c.fillRect(W / 2 - 60, y, 120, 3); y += 34; c.font = tx(bs); c.direction = 'ltr'; c.textAlign = 'center'; c.fillStyle = K.bn; for (const l of B) { c.fillText(l.join(' '), W / 2, y + bs * 1.05); y += bs * 1.62; } }
  const fy = H - 96; c.fillStyle = K.rule; c.globalAlpha = .55; c.fillRect(PAD, H - 176, inner, 2); c.globalAlpha = 1; c.direction = 'ltr'; c.textBaseline = 'middle';
  const lg = await img('data:image/svg+xml,' + encodeURIComponent(icons.logo.replace('<svg ', '<svg width="128" height="128" '))); c.fillStyle = '#141e56'; c.beginPath(); c.roundRect(PAD, fy - 36, 72, 72, 18); c.fill(); c.drawImage(lg, PAD + 9, fy - 27, 54, 54);
  const fit = (s, z, f, w) => { do c.font = f(z); while (c.measureText(s).width > w && z-- > 18); }; const url = linkOf(x).slice(8), sub = title(x.s, x.v, x.v);
  c.textAlign = 'right'; c.fillStyle = K.ink; fit(url, 31, z => `600 ${z}px "Q UI"`, 460); const uw = c.measureText(url).width; c.fillText(url, W - PAD, fy - 17); c.fillStyle = K.dim; c.font = '500 24px "Q UI"'; if (bn) c.fillText('অনুবাদ: ড. আবু বকর মুহাম্মাদ যাকারিয়া', W - PAD, fy + 24); else c.fillText(t('app'), W - PAD, fy + 24);
  c.textAlign = 'left'; c.fillStyle = K.ink; fit(sub, 33, z => `600 ${z}px "Q UI"`, inner - 92 - uw - 30); c.fillText(sub, PAD + 92, bn ? fy - 17 : fy); if (bn) { c.fillStyle = K.dim; c.font = '500 24px "Q UI"'; c.fillText(t('app'), PAD + 92, fy + 24); }
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
}
const pref = { look: 'kali', bn: true }; try { Object.assign(pref, JSON.parse(localStorage.getItem('ilm-card') || '{}')); } catch {}
const put = async s => { try { await navigator.clipboard.writeText(s); toast(t('copied')); } catch (e) { toast(String(e.message)); } };
const quiet = e => { if (e.name !== 'AbortError') toast(String(e.message || e)); };
// "শেয়ার" চাপলে: উপরে কার্ড, নিচে লিঙ্ক, তারপর তিন কাজ
export function open(x) {
  let blob = null, turn = 0, url = ''; const link = linkOf(x), name = `quran-${x.s + 1}.${x.v + 1}.png`, im = h('img', { alt: title(x.s, x.v, x.v) }), pic = h('div', { class: 'cpic', 'aria-busy': 'true' }, im);
  const go = h('button', { type: 'button', class: 'main csend', disabled: true, onclick: async () => {
    const f = new File([blob], name, { type: 'image/png' }), text = `${title(x.s, x.v, x.v)}\n${link}`;
    try { if (N.app) { if (typeof N.app.fileNote === 'function') N.call('fileNote', text); await N.send(f, name, 'share'); } else if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text }); else { download(blob, name); await put(link); toast(t('cdSaved')); } } catch (e) { quiet(e); }
  } }, icon('sharebox'), t('cdSend'));
  const draw = async () => { const n = ++turn; pic.setAttribute('aria-busy', 'true'); go.disabled = true; try { const b = await paint(x, pref.look, pref.bn); if (n !== turn) return; blob = b; const old = url; im.src = url = URL.createObjectURL(b); await im.decode().catch(() => {}); if (old) URL.revokeObjectURL(old); if (n !== turn) return; go.disabled = false; } catch (e) { console.error(e); if (n === turn) toast(t('cdFail')); } finally { if (n === turn) pic.removeAttribute('aria-busy'); } };
  const set = (k, v) => { pref[k] = v; try { localStorage.setItem('ilm-card', JSON.stringify(pref)); } catch {} for (const e of bar.querySelectorAll('[data-l]')) e.setAttribute('aria-pressed', String(e.dataset.l === pref.look)); tog.setAttribute('aria-pressed', String(pref.bn)); draw(); };
  const tog = h('button', { type: 'button', class: 'ctog', 'aria-pressed': String(pref.bn), onclick: () => set('bn', !pref.bn) }, t('cdBn'));
  const bar = h('div', { class: 'cbar' }, h('div', { role: 'group', 'aria-label': t('cdLook') }, LOOK.map((l, i) => h('button', { type: 'button', class: 'cdot', 'data-l': l.id, 'aria-label': `${t('cdLook')} ${i + 1}`, 'aria-pressed': String(l.id === pref.look), style: `background:linear-gradient(150deg,${l.bg[0]},${l.bg[1]})`, onclick: () => set('look', l.id) }))), tog);
  const small = (ic, k, f) => h('button', { type: 'button', class: 'csm', onclick: f }, icon(ic), h('span', {}, t(k)));
  sheet(title(x.s, x.v, x.v), [pic, bar, h('button', { type: 'button', class: 'clink', dir: 'ltr', 'aria-label': t('cdLink') + ' ' + link, onclick: () => put(link) }, h('span', {}, link.slice(8)), icon('copy')), go,
    h('div', { class: 'cmore' }, small('link', 'cdText', async () => { const s = textOf(x); try { if (navigator.share) await navigator.share({ title: title(x.s, x.v, x.v), text: s }); else await put(s); } catch (e) { quiet(e); } }), small('copy', 'cdCopy', () => put(textOf(x))), small('download', 'save_', () => { if (blob) { download(blob, name); toast(t('cdSaved')); } }))], { class: 'csheet', onclose: () => { turn++; if (url) URL.revokeObjectURL(url); } });
  draw();
}
