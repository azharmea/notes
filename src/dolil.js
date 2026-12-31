// লেনদেনের কাগজ: ইনভয়েসের ছবি বা PDF। ফাইল থাকে 'assets' ঘরে (নোটের ছবির মতো), লেনদেনে শুধু পরিচয় (hisab-rules.js: f, fu)।
// লিঙ্কের পাতা ও PDF বিবরণীতে এগুলো যায় না: শুধু নিজের অ্যাকাউন্টে দেখা যায়
import * as db from './db.js';
import * as N from './native.js';
import * as Y from './sync.js';
import { say } from './hisab-words.js';
import { t, lang } from './i18n.js';
import { shrink } from './image.js';
import { download } from './export.js';
import { h, icon, sheet, toast } from './ui.js';
import { FMAX } from './hisab-rules.js';
const w = (k, a) => say(lang(), k, a), BIG = 10e6, urls = new Map(), url = (i, b) => { if (!urls.has(i)) urls.set(i, URL.createObjectURL(b)); return urls.get(i); };
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''), name = f => (f.name || '').normalize('NFC').slice(0, 120);
export const save = (list, note) => Promise.all(list.filter(x => x.blob).map(x => db.put('assets', { id: x.i, note, blob: x.blob, up: 0 })));
const get = async (f, note) => f.blob || (await db.get('assets', f.i))?.blob || (await Y.fetchBill(f.i, note))?.blob || null;
// ছবি ছোট হয় মোট আয়তন ধরে, লম্বা রসিদের লেখা যেন পড়া যায়
async function take(file) {
  if (isPdf(file)) { if (file.size > BIG) throw new Error('big'); const b = new Uint8Array(await file.slice(0, 1024).arrayBuffer()); if (!String.fromCharCode(...b).includes('%PDF-')) throw new Error('kind'); return { i: crypto.randomUUID(), t: 'application/pdf', n: name(file) || 'document.pdf', s: file.size, blob: new Blob([file], { type: 'application/pdf' }) }; }
  if (!file.type.startsWith('image/') && file.type) throw new Error('kind'); let b; try { b = await shrink(file, (x, y) => Math.min(1, 4000 / Math.max(x, y), Math.sqrt(4e6 / (x * y)))); } catch { throw new Error('kind'); }
  return { i: crypto.randomUUID(), t: b.type, n: name(file), s: b.size, blob: b };
}
const face = (f, note, go) => { const e = h('button', { type: 'button', class: 'dlf', 'data-i': f.i, 'aria-label': f.n || w('dSee'), onclick: go }); if (f.t === 'application/pdf') e.append(h('span', { class: 'dlp' }, icon('filetext'), h('b', {}, 'PDF'), h('small', { dir: 'auto' }, f.n))); else get(f, note).then(b => e.append(b ? h('img', { alt: '', src: url(f.i, b) }) : h('span', { class: 'dlp' }, icon('image'), h('small', {}, w('dGone'))))); return e; };
export const strip = (list, note) => h('div', { class: 'dls' }, list.map(f => face(f, note, () => see(f, note))));

// লেখার ঘরের অংশ: ক্যামেরা, ছবি বা PDF, পেস্ট
export function tray(had, note) {
  let list = [...had], busy = 0; const box = h('div', { class: 'dls' }), err = h('p', { class: 'dler', role: 'alert' }), zone = h('div', { class: 'dlz', contenteditable: 'true', hidden: true, role: 'textbox', 'aria-label': w('dZone'), 'data-t': w('dZone') });
  const draw = () => { box.replaceChildren(...list.map(f => h('div', { class: 'dlw' }, face(f, note, () => see(f, note)), h('button', { type: 'button', class: 'dlx', 'aria-label': w('dRm'), onclick: () => { list = list.filter(x => x !== f); err.textContent = ''; draw(); } }, icon('x')))), ...Array.from({ length: busy }, () => h('div', { class: 'dlw wait' }))); };
  const add = async files => { files = [...files]; if (!files.length) return false; err.textContent = ''; const room = FMAX - list.length - busy; if (files.length > room) err.textContent = w('dMax', FMAX); files = files.slice(0, Math.max(0, room)); busy += files.length; draw(); for (const f of files) { try { list.push(await take(f)); zone.hidden = true; } catch (e) { err.textContent = w(e.message === 'big' ? 'dBig' : 'dKind'); } busy--; draw(); } return true; };
  const inp = (id, x) => h('input', { type: 'file', id, hidden: true, onchange: e => { const f = [...e.target.files]; e.target.value = ''; add(f); }, ...x }), cam = inp('dl-cam', { accept: 'image/*', capture: 'environment' }), pick = inp('dl-file', { accept: 'image/*,application/pdf,.pdf', multiple: true });
  // কপি করা ছবি: বোতামে না পারলে (কিছু ফোন অনুমতি দেয় না) একটি ঘর খোলে, সেখানে চেপে ধরে Paste
  const paste = async () => { err.textContent = ''; try { const out = []; for (const it of await navigator.clipboard.read()) { const k = it.types.find(x => x === 'application/pdf' || x.startsWith('image/')); if (k) out.push(new File([await it.getType(k)], '', { type: k })); } if (out.length) return add(out); err.textContent = w('fNone'); } catch {} zone.hidden = false; zone.focus(); };
  const onPaste = e => { const f = [...e.clipboardData?.files || []]; if (!f.length) { if (e.target === zone || zone.contains(e.target)) e.preventDefault(); return; } e.preventDefault(); add(f); };
  zone.addEventListener('input', () => { const im = zone.querySelector('img[src^="data:image/"]'), m = im && /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(im.src); zone.replaceChildren(); if (m) add([new File([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], '', { type: m[1] })]); });
  const b = (id, ic, k, f) => h('button', { type: 'button', id, onclick: f }, icon(ic), h('span', {}, w(k))); draw();
  return { el: h('div', { class: 'full dl' }, h('span', { class: 'hsl' }, w('dT')), box, h('div', { class: 'dlb' }, matchMedia('(pointer:coarse)').matches ? b('dl-c', 'camera', 'dCam', () => cam.click()) : null, b('dl-f', 'image', 'dPick', () => pick.click()), b('dl-p', 'paste', 'dPaste', paste)), zone, err, cam, pick), onPaste, add, get busy() { return busy > 0; }, get list() { return list; }, get changed() { return list.length !== had.length || list.some((f, i) => f !== had[i]); } };
}
// বড় করে দেখা। PDF ফোনের ভেতরেই আঁকা হয়, কারণ Android অ্যাপের পর্দা নিজে PDF দেখাতে পারে না
async function see(f, note) {
  const pdf = f.t === 'application/pdf', body = h('div', { class: 'dlv' }, h('p', { class: 'none' }, w('dWait'))); let dead = false, task = null; const b0 = get(f, note), fn = f.n && /\.\w{2,4}$/.test(f.n) && pdf ? f.n : (f.n.replace(/\.\w{2,5}$/, '') || w('dT')) + (pdf ? '.pdf' : f.t === 'image/jpeg' ? '.jpg' : '.' + f.t.split('/')[1]);
  const send = async () => { const b = await b0; if (!b) return; const x = new File([b], fn, { type: f.t }); if (navigator.canShare?.({ files: [x] })) navigator.share({ files: [x] }).catch(() => {}); else download(b, fn); };
  sheet(f.n || w('dT'), [body, h('div', { class: 'acts dla' }, h('button', { type: 'button', class: 'plain', onclick: async () => { const b = await b0; if (b) { await download(b, fn); if (N.app) toast(t('saved_').replace('#', fn)); } } }, icon('download'), h('span', {}, w('dSave'))), h('button', { type: 'button', class: 'main', onclick: send }, icon('sharebox'), h('span', {}, t('share'))))], { class: 'full dlsee', onclose: () => { dead = true; task?.destroy().catch(() => {}); } });
  const b = await b0; if (dead) return; if (!b) { body.replaceChildren(h('p', { class: 'none' }, w(navigator.onLine ? 'dLost' : 'dOff'))); return; }
  if (!pdf) { const im = h('img', { src: url(f.i, b), alt: f.n, onclick: () => body.classList.toggle('zoom') }); body.replaceChildren(im); return; }
  try {
    const P = await import('pdfjs-dist/legacy/build/pdf.min.mjs'); P.GlobalWorkerOptions.workerSrc = new URL('ocr/pdf.worker.min.mjs', document.baseURI).href; task = P.getDocument({ data: new Uint8Array(await b.arrayBuffer()), wasmUrl: new URL('ocr/wasm/', document.baseURI).href, isEvalSupported: false }); const doc = await task.promise; if (dead) return; body.replaceChildren();
    for (let i = 1; i <= Math.min(40, doc.numPages) && !dead; i++) { const pg = await doc.getPage(i), v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(3, Math.min(900, body.clientWidth) * Math.min(2.5, devicePixelRatio || 1) / v.width) }), cv = h('canvas', { width: Math.round(vp.width), height: Math.round(vp.height) }); body.append(cv); await pg.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp, background: '#fff' }).promise; }
  } catch (e) { if (dead) return; console.warn(e); body.replaceChildren(h('p', { class: 'none' }, w('dNoPdf'))); }
}
