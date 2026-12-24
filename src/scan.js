// ছবি ও PDF থেকে লেখা। সব কাজ এই ডিভাইসেই হয়, ফাইল কোথাও পাঠানো হয় না।
import { t, num, lang } from './i18n.js';
import { h, icon, sheet, toast } from './ui.js';
import { clean, skew } from './prep.js';
import { dirOf } from './editor.js';

const PAGES = 30, SIDE = 2600, LANG = { bn: ['ben', 'eng'], ar: ['ara'], en: ['eng'] };
// যন্ত্র একটাই। বানানো ও বন্ধ করা সারি ধরে হয়, নইলে মাঝপথে ভাষা বদলালে দুটো কাজ একে অন্যেরটা বন্ধ করে দেয়
let eng = null, gate = Promise.resolve(); const line = f => { const p = gate.then(f); gate = p.catch(() => {}); return p; }, STALE = new Error('stale'), fresh = say => { if (!say.live()) throw STALE; };
async function kill() { const e = eng; eng = null; if (e) { e.halt(STALE); await e.sent; try { await e.w.terminate(); } catch {} } }
const stop = () => line(kill);
const engine = (key, say) => line(async () => {
  fresh(say); if (eng?.key === key && !eng.busy) { eng.say = say; return eng; } await kill();
  const m0 = await import('tesseract.js'), createWorker = m0.createWorker || m0.default.createWorker, at = new URL('ocr/', document.baseURI).href, dir = at.replace(/\/$/, ''), e = { key, say };
  e.off = new Promise((_, no) => { e.halt = no; }); e.off.catch(() => {}); e.w = await createWorker(LANG[key], 1, { workerPath: at + 'worker.min.js', corePath: dir, langPath: dir, workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') e.go?.(); e.say(m); } }); return eng = e;
});

const canvas = (w, h_) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h_); return c; };
function tidy(src, w, h_) { // সোজা ও পরিষ্কার করা ছবি
  const k = Math.min(SIDE / Math.max(w, h_), Math.max(1, Math.min(2.2, 1900 / w))), cv = canvas(w * k, h_ * k), g = cv.getContext('2d', { willReadFrequently: true });
  const draw = deg => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, cv.width, cv.height); g.translate(cv.width / 2, cv.height / 2); g.rotate(-deg * Math.PI / 180); g.drawImage(src, -cv.width / 2, -cv.height / 2, cv.width, cv.height); const d = g.getImageData(0, 0, cv.width, cv.height).data, y = new Uint8Array(cv.width * cv.height); for (let i = 0; i < y.length; i++) y[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; let sum = 0; for (let i = 0; i < y.length; i += 97) sum += y[i]; if (sum / Math.ceil(y.length / 97) < 105) for (let i = 0; i < y.length; i++) y[i] = 255 - y[i]; return clean(y, cv.width, cv.height); }; // গাঢ় জমিনে সাদা লেখা হলে উল্টে নেওয়া
  let b = draw(0); const a = skew(b, cv.width, cv.height); if (Math.abs(a) >= .3) b = draw(a);
  const o = new ImageData(cv.width, cv.height); for (let i = 0; i < b.length; i++) { o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = b[i]; o.data[i * 4 + 3] = 255; } g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(o, 0, 0); return cv;
}
async function read(src, w, h_, key, say) { const cv = tidy(src, w, h_), e = await engine(key, say); fresh(say); if (eng !== e) throw STALE; e.busy = true; let go; e.sent = new Promise(r => { go = r; }); e.go = go; // ছবি যন্ত্রে পৌঁছানোর আগে বন্ধ করলে tesseract হোঁচট খায়, তাই sent
  const job = e.w.recognize(cv); job.then(go, go).then(() => { e.busy = false; }); const { data } = await Promise.race([job, e.off]); return { text: flow(data.text).replace(/([\u0980-\u09ff]) ?\|(?=\s|$)/gm, '$1।'), sure: data.confidence }; }
// ছাপার সারি ভেঙে অনুচ্ছেদ: ফাঁকা সারি মানে নতুন অনুচ্ছেদ
export const flow = s => s.replace(/\r/g, '').split(/\n\s*\n/).map(p => p.split('\n').map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x)).reduce((a, x) => !a ? x : /[-\u00ad]$/.test(a) && /^[a-z]/.test(x) ? a.slice(0, -1) + x : /^([-•*●▪]|[০-৯\d]{1,3}[.)।])\s/.test(x) ? a + '\n' + x : a + ' ' + x, '')).filter(Boolean).join('\n\n').normalize('NFC');
// PDF-এর ভেতরের লেখা ব্যবহারযোগ্য কি না: খালি, পুরনো বিজয় ফন্ট, বা ভাঙা বাংলা হলে নয়
export function usable(s) {
  const x = s.replace(/\s+/g, ''); if (x.length < 12) return false; const odd = (x.match(/[\u0080-\u024f\u2018-\u203a\u20ac\u2122\ufffd\ue000-\uf8ff]/g) || []).length; if (odd / x.length > .12 && !/[\u0980-\u09ff\u0600-\u06ff]/.test(x)) return false;
  if ((x.match(/[\ufffd\ue000-\uf8ff]/g) || []).length / x.length > .02) return false;
  const bn = s.match(/[\u0980-\u09ff]+/g) || []; return !(bn.length > 5 && bn.filter(w => /^[\u09be-\u09cd\u0981-\u0983]/.test(w)).length / bn.length > .04);
}
function lines(items) { // pdf.js-এর টুকরো থেকে সারি; আরবি সারি ডান থেকে বামে সাজানো, ভেতরের ইংরেজি বা সংখ্যা নিজের ক্রমে
  const rows = []; let r = null;
  for (const i of items) { if (!('str' in i)) continue; const y = i.transform[5], H = i.height || r?.h || 10; if (!r || (i.str.trim() && Math.abs(y - r.y) > Math.max(H, r.h) * .5)) rows.push(r = { y, h: H, x: [] }); if (i.str) r.x.push({ s: i.str, x: i.transform[4], w: i.width, rtl: /[\u0590-\u08ff\ufb1d-\ufeff]/.test(i.str) }); }
  let out = '', p = null;
  for (const l of rows) {
    const full = l.x.map(i => i.s).join(''); if (!full.trim()) continue; let x = l.x;
    if ((full.match(/[\u0590-\u08ff\ufb1d-\ufeff]/g) || []).length > (full.match(/[A-Za-z\u0980-\u09ff]/g) || []).length) { x = [...x].sort((a, b) => b.x - a.x); for (let i = 0; i < x.length; i++) if (/[A-Za-z0-9]/.test(x[i].s) && !x[i].rtl) { let j = i; for (let k = i + 1; k < x.length && !x[k].rtl; k++) if (/[A-Za-z0-9]/.test(x[k].s)) j = k; x.splice(i, j - i + 1, ...x.slice(i, j + 1).reverse()); i = j; } }
    let s = '', q = null; for (const i of x) { if (q && !/\s$/.test(s) && !/^\s/.test(i.s) && (q.x < i.x ? i.x - q.x - q.w : q.x - i.x - i.w) > l.h * .18) s += ' '; s += i.s; q = i; }
    out += (p ? Math.abs(p.y - l.y) > Math.max(p.h, l.h) * 2.4 ? '\n\n' : '\n' : '') + s.replace(/\s+/g, ' ').trim(); p = l;
  }
  return out.replace(/[\ufb50-\ufdff\ufe70-\ufefc]+/g, m => m.normalize('NFKC'));
}
async function readPdf(file, key, say, step) {
  const P = await import('pdfjs-dist/legacy/build/pdf.min.mjs'); P.GlobalWorkerOptions.workerSrc = new URL('ocr/pdf.worker.min.mjs', document.baseURI).href;
  const task = P.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: new URL('ocr/wasm/', document.baseURI).href, isEvalSupported: false });
  try {
    const doc = await task.promise, n = Math.min(PAGES, doc.numPages), out = [];
    for (let i = 1; i <= n; i++) {
      fresh(say); step(i, n); const pg = await doc.getPage(i), raw = lines((await pg.getTextContent()).items);
      if (usable(raw)) { out.push(flow(raw)); continue; }
      const v = pg.getViewport({ scale: 1 }), k = Math.min(3, SIDE / Math.max(v.width, v.height)), vp = pg.getViewport({ scale: k }), cv = canvas(vp.width, vp.height); await pg.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp, background: '#fff' }).promise;
      out.push((await read(cv, cv.width, cv.height, key, say)).text);
    }
    return { text: out.filter(Boolean).join('\n\n'), more: doc.numPages > n };
  } finally { await task.destroy().catch(() => {}); }
}
export const toNodes = s => s.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => ({ type: 'paragraph', content: [{ type: 'text', text: x }] }));

// insert(nodes, ছবির ফাইল[])
export function open(insert) {
  let key = lang(), files = [], busy = 0, dead = false; const say = h('p', { class: 'sy', role: 'status' }), bar = h('div', { class: 'meter', hidden: true }, h('i')), err = h('p', { class: 'err', role: 'alert' });
  const out = h('textarea', { id: 'scan-out', dir: 'auto', rows: 11, hidden: true, 'aria-label': t('scanT') }), keep = h('input', { type: 'checkbox', id: 'scan-keep' }), kl = h('label', { class: 'aybn', hidden: true }, keep, h('span', {}, t('scanKeep'))), note = h('p', { class: 'note', hidden: true }, t('scanCheck'));
  const inp = (x = {}) => h('input', { type: 'file', hidden: true, onchange: e => { files = [...e.target.files]; e.target.value = ''; go(); }, ...x }), f = inp({ accept: 'image/*,.pdf,application/pdf', multiple: true, id: 'scan-file' }), cam = inp({ accept: 'image/*' }); cam.setAttribute('capture', 'environment');
  const put = h('button', { type: 'button', class: 'main', hidden: true, onclick: () => { const n = toNodes(out.value), im = keep.checked ? files.filter(x => x.type.startsWith('image/')) : []; d.close(); insert(n, im); } }, t('ayahPut'));
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': t('scanLang') }, [['bn', 'বাংলা'], ['ar', 'العربية'], ['en', 'English']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(v === key), onclick: e => { key = v; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); if (files.length) go(); } }, l)));
  const drop = h('div', { class: 'drop' }, h('i', {}, icon('scan')), h('p', {}, t('scanWhy')), h('div', { class: 'acts' }, matchMedia('(pointer:coarse)').matches ? h('button', { type: 'button', class: 'plain', onclick: () => cam.click() }, t('scanCam')) : null, h('button', { type: 'button', class: 'main', onclick: () => f.click() }, t('scanPick'))));
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on'); }); drop.addEventListener('dragleave', () => drop.classList.remove('on')); drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); files = [...e.dataTransfer.files]; go(); });
  const pc = p => { bar.hidden = p == null; bar.firstChild.style.width = Math.round((p || 0) * 100) + '%'; };
  async function go() {
    const me = ++busy, live = () => me === busy && !dead, all = files.filter(x => x.type.startsWith('image/') || x.type === 'application/pdf' || /\.pdf$/i.test(x.name)).slice(0, 20); err.textContent = ''; if (!all.length) { err.textContent = t('scanBad'); return; }
    out.hidden = put.hidden = note.hidden = kl.hidden = true; const got = []; let low = false, more = false, where = '';
    const log = m => { if (!live()) return; if (m.status === 'recognizing text') { say.textContent = where + t('scanRead'); pc(m.progress); } else { say.textContent = where + t('scanLoad'); pc(/loading/.test(m.status) ? m.progress : 0); } };
    log.live = live; say.textContent = t('scanLoad'); pc(0);
    for (const [i, x] of all.entries()) {
      where = all.length > 1 ? `${num(i + 1)}/${num(all.length)}: ` : '';
      try {
        if (/pdf/i.test(x.type) || /\.pdf$/i.test(x.name)) { const r = await readPdf(x, key, log, (a, b) => { if (live()) { where = `${t('page')} ${num(a)}/${num(b)}: `; say.textContent = where + t('scanRead'); pc(a / b); } }); got.push(r.text); more ||= r.more; }
        else { const bmp = await createImageBitmap(x), r = await read(bmp, bmp.width, bmp.height, key, log); bmp.close?.(); got.push(r.text); low ||= r.sure < 65; }
      } catch (e) { if (!live()) return; console.warn('scan', e?.name, e?.message || e); await stop(); if (live()) err.textContent = /Password/.test(e?.name) ? t('scanLock') : navigator.onLine ? t('scanFail') : t('ayahNet'); }
      if (!live()) return;
    }
    pc(null); const s = got.filter(Boolean).join('\n\n'); say.textContent = !s ? '' : [low && t('scanLow'), more && t('scanMore')].filter(Boolean).join(' ');
    if (!s) { if (!err.textContent) err.textContent = t('scanNone'); return; } out.value = s; out.dir = dirOf(s) || 'auto'; out.hidden = put.hidden = note.hidden = false; kl.hidden = !files.some(x => x.type.startsWith('image/')); drop.classList.add('done');
  }
  const d = sheet(t('scanT'), [h('p', { class: 'step', style: 'margin-top:0' }, t('scanLang')), seg, drop, say, bar, out, note, kl, err, f, cam, h('div', { class: 'acts' }, put)], { class: 'scanbox', onclose: () => { dead = true; stop(); } });
}
