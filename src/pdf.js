// এক চাপে PDF: যন্ত্রেই তৈরি হয়, নোট কোথাও যায় না।
// বাংলা যুক্তাক্ষর ও আরবি হরকত PDF লাইব্রেরিতে ভেঙে যায়, তাই ব্রাউজারের আঁকা পাতাকেই ছবি করে PDF-এ বসানো হয়।
import { render, dirOf, digest } from './editor.js';
import { citeText } from './export.js';
import { num, lang, t } from './i18n.js';
import AYQ from './ayq.css';
const W = 794, H = 1123, X = 64, TOP = 58, BOTTOM = 74, SCALE = 2.1, CW = W - 2 * X, CH = H - TOP - BOTTOM; // A4, ৯৬ dpi
const CSS = `.pdfdoc{--ink:#14161d;--paper:#fff;--sheet:#fff;--dim:#565b68;--line:#d5d8e2;--gold:#b98a2e;--goldink:#87600f;--neel:#24348f;--ui:"Q UI",sans-serif;--text:"Q Arab","Q Text",serif;--head:"Q Head","Q Arab","Q Text",serif;position:relative;width:${CW}px;color:var(--ink);background:#fff;font:400 16.5px/1.8 var(--text);text-align:left}
.pdfdoc *{box-sizing:border-box}.ptitle{margin:0 0 14px;padding-bottom:14px;font:400 32px/1.4 var(--head);border-bottom:3px double var(--gold)}[dir=rtl]{text-align:right}[dir=ltr]{text-align:left}
.prose{overflow-wrap:anywhere}.prose p{margin:0 0 .7em}.prose h1,.prose h2,.prose h3{font:400 1.6em/1.4 var(--head);margin:1em 0 .4em}.prose h2{font-size:1.38em}.prose h3{font-size:1.18em}.prose ul,.prose ol{margin:0 0 .7em;padding-inline-start:1.7em}.prose li>p{margin-bottom:.25em}
.prose ul[data-type=taskList]{list-style:none;padding:0}.prose li[data-checked]{display:flex;gap:.6em}.prose li[data-checked]>label{flex:none;width:17px;height:17px;margin-top:.4em;border:1.6px solid var(--dim);border-radius:4px}.prose li[data-checked]>label>*{display:none}.prose li[data-checked=true]>label{background:var(--neel);border-color:var(--neel)}.prose li[data-checked]>div{flex:1}.prose li[data-checked=true]>div{color:var(--dim);text-decoration:line-through}
.prose blockquote{margin:1em 0;padding:.2em 1.1em;border-inline-start:3px double var(--gold)}.prose blockquote p:last-child{margin:0}.prose blockquote[dir=rtl]{font-size:1.15em;line-height:2}.prose a{color:var(--neel)}.prose mark{background:#ffe680}.prose code{font-family:monospace}.prose hr{border:0;height:1px;background:var(--gold);margin:1.6em 0}.prose img{display:block;max-width:100%;max-height:${CH - 60}px;margin:1em auto;border-radius:6px}
.prose table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.94em}.prose td,.prose th{border:1px solid var(--line);padding:.4em .7em;vertical-align:top}.prose th{background:#eef0f8}.prose td p,.prose th p{margin:0}.cite{font:600 .62em/1 var(--ui);color:var(--neel);vertical-align:super;margin-inline:.15em}
.pcites{margin-top:26px;padding-top:10px;border-top:1px solid var(--line);font-size:13px;line-height:1.7;color:var(--dim)}.pcites div{margin-bottom:3px}.foot{position:absolute;left:${X}px;right:${X}px;bottom:30px;text-align:center;font:400 12.5px/1.4 "Q UI",sans-serif;color:#7b8090}
${AYQ}`;
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const within = (range, cs) => !range || range.split(',').some(x => { const [a, b = a] = x.trim().replace(/^U\+/i, '').split('-').map(y => parseInt(y, 16)); return cs.some(c => c >= a && c <= b); });
let store = new Map();
async function fonts(text) { // শুধু যে ফন্টের হরফ নোটে আছে
  const cs = [...new Set(text)].map(c => c.codePointAt(0)), out = [];
  for (const s of document.styleSheets) { let rs; try { rs = s.cssRules; } catch { continue; } for (const r of rs) if (r instanceof CSSFontFaceRule) {
    const st = r.style, fam = st.getPropertyValue('font-family'); if (/Hafs/.test(fam) ? !/﴿/.test(text) : !within(st.getPropertyValue('unicode-range'), cs)) continue;
    const u = /url\("?([^")]+)"?\)/.exec(st.getPropertyValue('src'))?.[1]; if (!u) continue; const abs = new URL(u, s.href || location.href).href;
    if (!store.has(abs)) store.set(abs, fetch(abs).then(x => { if (!x.ok) throw new Error('font'); return x.blob(); }).then(b64));
    await document.fonts.load(`${st.getPropertyValue('font-weight').split(' ')[0]} 20px ${fam}`, text.slice(0, 200)).catch(() => {}); out.push(r.cssText.replace(/url\([^)]*\)/, `url(${await store.get(abs)})`));
  } }
  return out.join('');
}
// পাতা কোথায় ভাঙবে: কোনো সারি, ছবি বা টেবিলের সারি মাঝখানে কাটে না; শিরোনাম পাতার নিচে একা পড়ে না
function split(root) {
  const y0 = root.getBoundingClientRect().top, iv = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), rg = document.createRange();
  while (w.nextNode()) { const x = w.currentNode; if (!x.data.trim()) continue; const cs = getComputedStyle(x.parentElement), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6, hd = !!x.parentElement.closest('h1,h2,h3'); if (!parseFloat(cs.fontSize)) continue; rg.selectNodeContents(x); for (const r of rg.getClientRects()) { const m = (r.top + r.bottom) / 2 - y0; iv.push([m - lh / 2, m + lh / 2, hd]); } }
  for (const e of root.querySelectorAll('img,tr,hr')) { const r = e.getBoundingClientRect(); if (r.height && r.height < CH) iv.push([r.top - y0, r.bottom - y0, false]); }
  for (const q of root.querySelectorAll('.ayq')) { const t0 = q.getBoundingClientRect().top - y0, first = q.querySelector('p')?.getBoundingClientRect().top - y0; iv.push([t0, first + 40, false]); } // সূরার নাম প্রথম সারির সঙ্গেই থাকে
  iv.sort((a, b) => a[0] - b[0]); const m = []; for (const [a, b, h] of iv) { const p = m.at(-1); if (p && a < p[1] - 2) { p[1] = Math.max(p[1], b); p[2] = p[2] && h; } else m.push([a, b, h]); }
  const end = root.offsetHeight, out = []; let at = 0, i = 0;
  while (at < end - 1) { if (end - at <= CH) { out.push([at, end]); break; } let k = i; while (k < m.length && m[k][1] <= at + CH) k++; while (k - 1 > i && m[k - 1][2]) k--; let y = k < m.length && k > i ? m[k][0] : at + CH; if (y <= at + 1) y = at + CH; out.push([at, y]); at = y; while (i < m.length && m[i][0] < at - 1) i++; }
  return out;
}
const enc = new TextEncoder(), u16 = s => 'FEFF' + [...Array(s.length).keys()].map(i => s.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase();
export function write(pages, w, h, title) { // pages: JPEG-এর বাইট
  const parts = [], at = []; let len = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, ...x) => { at[n] = len; put(`${n} 0 obj\n`); x.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`); obj(3, `<</Title<${u16(title)}>/Producer(Ilm Daftar)>>`);
  pages.forEach((p, i) => { const n = 4 + i * 3, c = 'q 595.28 0 0 841.89 0 0 cm /I Do Q'; obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); obj(n + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`); obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.length}>>stream\n`, p, '\nendstream'); });
  const x = len; put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${at.length}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
export async function toPdf(title, doc, step = () => {}) {
  const host = document.createElement('div'); host.style.cssText = `all:initial;position:fixed;left:-3000px;top:0;width:${CW}px;visibility:hidden;pointer-events:none`; host.lang = lang(); const sh = host.attachShadow({ mode: 'open' }), st = document.createElement('style'); st.textContent = CSS;
  const root = document.createElement('div'); root.className = 'pdfdoc'; const body = await render(doc);
  if (title) { const h = document.createElement('div'); h.className = 'ptitle'; h.textContent = title; h.dir = dirOf(title) || 'ltr'; root.append(h); } root.append(body);
  body.querySelectorAll('.cite').forEach((c, i) => { c.textContent = num(i + 1); }); body.querySelectorAll('ol').forEach(o => { if (lang() !== 'en') o.style.listStyle = lang() === 'ar' ? 'arabic-indic' : 'bengali'; });
  const cites = digest(doc).cites; if (cites.length) { const b = document.createElement('div'); b.className = 'pcites'; cites.forEach((c, i) => { const d = document.createElement('div'); d.dir = dirOf(citeText(c)) || 'ltr'; d.textContent = `${num(i + 1)}. ${citeText(c)}`; b.append(d); }); root.append(b); }
  for (const im of root.querySelectorAll('img')) { if (!im.src) { im.remove(); continue; } const k = Math.min(1, 1400 / im.naturalWidth), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', .88); await im.decode(); }
  try {
    const ff = await fonts(root.textContent + '০১২৩৪৫৬৭৮৯0123456789•'); sh.append(st, root); document.body.append(host); await document.fonts.ready; await new Promise(r => setTimeout(r, 30));
    const cuts = split(root), blocks = [...root.children].flatMap(e => e === body ? [...body.children] : [e]).map(e => ({ e, y: e.getBoundingClientRect().top - root.getBoundingClientRect().top, x: e.getBoundingClientRect().left - root.getBoundingClientRect().left, w: e.offsetWidth || e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, in: body.contains(e) }));
    const cv = document.createElement('canvas'); cv.width = Math.round(W * SCALE); cv.height = Math.round(H * SCALE); const g = cv.getContext('2d'), out = [];
    for (let p = 0; p < cuts.length; p++) {
      step(p + 1, cuts.length); const [a, b] = cuts[p], pg = document.createElement('div'); pg.className = 'pdfdoc'; pg.lang = lang(); pg.style.cssText = `width:${W}px;height:${H}px;overflow:hidden`; const win = document.createElement('div'); win.style.cssText = `position:absolute;left:0;top:${TOP}px;width:${W}px;height:${b - a}px;overflow:hidden`; pg.append(win);
      for (const k of blocks) if (k.y + k.h > a - 4 && k.y < b) { const c = k.e.cloneNode(true); c.style.cssText += `;position:absolute;margin:0;left:${k.x + X}px;top:${k.y - a}px;width:${k.w}px`; if (k.e.nextElementSibling?.classList.contains('aym')) c.style.cssText += ';border-bottom:0;border-radius:14px 14px 0 0'; const d = document.createElement('div'); if (k.in) d.className = 'prose'; d.append(c); win.append(d); }
      const ft = document.createElement('div'); ft.className = 'foot'; ft.textContent = num(p + 1) + (cuts.length > 1 ? ' / ' + num(cuts.length) : ''); pg.append(ft);
      const xml = new XMLSerializer().serializeToString(pg), used = pg.textContent, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cv.width}" height="${cv.height}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><style xmlns="http://www.w3.org/1999/xhtml">${(ff + CSS).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xml}</foreignObject></svg>`;
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); if (used.trim()) await new Promise(r => setTimeout(r, p ? 20 : 160)); // ফন্ট বসতে একটু সময় লাগে
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); const j = await new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('jpeg')), 'image/jpeg', .9)); out.push(new Uint8Array(await j.arrayBuffer()));
    }
    return write(out, cv.width, cv.height, title || t('untitled'));
  } finally { host.remove(); store = store.size > 14 ? new Map() : store; }
}
