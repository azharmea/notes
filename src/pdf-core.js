// কাগজের PDF আঁকার যন্ত্র (নোট ও হিসাবের বিবরণী দুটোতেই)। এখানে সম্পাদক (TipTap) নেই, তাই হিসাবের বাইরের পাতাতেও হালকা থাকে
export const W = 794, H = 1123, X = 64, TOP = 58, BOTTOM = 74, SCALE = 2.1, CW = W - 2 * X, CH = H - TOP - BOTTOM; // A4, ৯৬ dpi
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const within = (range, cs) => !range || range.split(',').some(x => { const [a, b = a] = x.trim().replace(/^U\+/i, '').split('-').map(y => parseInt(y, 16)); return cs.some(c => c >= a && c <= b); });
let store = new Map();
async function fonts(text) { // শুধু যে ফন্টের হরফ নোটে আছে
  const cs = [...new Set(text)].map(c => c.codePointAt(0)), out = [];
  for (const s of document.styleSheets) { let rs; try { rs = s.cssRules; } catch { continue; } for (const r of rs) if (r instanceof CSSFontFaceRule) {
    const st = r.style, fam = st.getPropertyValue('font-family'); if (/Z Arab/.test(fam) || /Hafs/.test(fam) ? !/﴿/.test(text) : !within(st.getPropertyValue('unicode-range'), cs)) continue;
    const u = /url\("?([^")]+)"?\)/.exec(st.getPropertyValue('src'))?.[1]; if (!u) continue; const abs = new URL(u, s.href || location.href).href;
    if (!store.has(abs)) store.set(abs, fetch(abs).then(x => { if (!x.ok) throw new Error('font'); return x.blob(); }).then(b64));
    await document.fonts.load(`${st.getPropertyValue('font-weight').split(' ')[0]} 20px ${fam}`, text.slice(0, 200)).catch(() => {}); out.push(r.cssText.replace(/url\([^)]*\)/, `url(${await store.get(abs)})`));
  } }
  return out.join('');
}
// পাতা কোথায় ভাঙবে: কোনো সারি, ছবি বা টেবিলের সারি মাঝখানে কাটে না; শিরোনাম পাতার নিচে একা পড়ে না
function split(root, less = 0) { // less: পরের পাতাগুলোর মাথায় বারবার বসা সারির জায়গা
  const y0 = root.getBoundingClientRect().top, iv = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), rg = document.createRange();
  while (w.nextNode()) { const x = w.currentNode; if (!x.data.trim()) continue; const cs = getComputedStyle(x.parentElement), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6, hd = !!x.parentElement.closest('h1,h2,h3'); if (!parseFloat(cs.fontSize)) continue; rg.selectNodeContents(x); for (const r of rg.getClientRects()) { const m = (r.top + r.bottom) / 2 - y0; iv.push([m - lh / 2, m + lh / 2, hd]); } }
  for (const e of root.querySelectorAll('img,tr,hr,.pr')) { const r = e.getBoundingClientRect(); if (r.height && r.height < CH) iv.push([r.top - y0, r.bottom - y0, false]); }
  for (const q of root.querySelectorAll('.ayq')) { const t0 = q.getBoundingClientRect().top - y0, first = q.querySelector('p')?.getBoundingClientRect().top - y0; iv.push([t0, first + 40, false]); } // সূরার নাম প্রথম সারির সঙ্গেই থাকে
  iv.sort((a, b) => a[0] - b[0]); const m = []; for (const [a, b, h] of iv) { const p = m.at(-1); if (p && a < p[1] - 2) { p[1] = Math.max(p[1], b); p[2] = p[2] && h; } else m.push([a, b, h]); }
  const end = root.offsetHeight, out = []; let at = 0, i = 0;
  while (at < end - 1) { const CH_ = at ? CH - less : CH; if (end - at <= CH_) { out.push([at, end]); break; } let k = i; while (k < m.length && m[k][1] <= at + CH_) k++; while (k - 1 > i && m[k - 1][2]) k--; let y = k < m.length && k > i ? m[k][0] : at + CH_; if (y <= at + 1) y = at + CH_; out.push([at, y]); at = y; while (i < m.length && m[i][0] < at - 1) i++; }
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
// root: .pdfdoc ঘর; body দিলে তার ভেতরের প্রতিটি টুকরো আলাদা বসে। foot(পাতা, মোট) = নিচের লেখা
export async function draw(root, { css: CSS, lang, body = null, title, foot, again = null, step = () => {} }) {
  const host = document.createElement('div'); host.style.cssText = `all:initial;position:fixed;left:-3000px;top:0;width:${CW}px;visibility:hidden;pointer-events:none`; host.lang = lang; const sh = host.attachShadow({ mode: 'open' }), st = document.createElement('style'); st.textContent = CSS;
  try {
    const ff = await fonts(root.textContent + '০১২৩৪৫৬৭৮৯0123456789•'); sh.append(st, root); document.body.append(host); await document.fonts.ready; await new Promise(r => setTimeout(r, 30));
    const hh = again ? again.offsetHeight : 0, cuts = split(root, hh), blocks = [...root.children].flatMap(e => e === body ? [...body.children] : [e]).map(e => ({ e, y: e.getBoundingClientRect().top - root.getBoundingClientRect().top, x: e.getBoundingClientRect().left - root.getBoundingClientRect().left, w: e.offsetWidth || e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, in: !!body?.contains(e) }));
    const cv = document.createElement('canvas'); cv.width = Math.round(W * SCALE); cv.height = Math.round(H * SCALE); const g = cv.getContext('2d'), out = [];
    for (let p = 0; p < cuts.length; p++) {
      step(p + 1, cuts.length); const [a, b] = cuts[p], pg = document.createElement('div'); pg.className = 'pdfdoc'; pg.lang = lang; pg.style.cssText = `width:${W}px;height:${H}px;overflow:hidden`; const win = document.createElement('div'); win.style.cssText = `position:absolute;left:0;top:${TOP + (p ? hh : 0)}px;width:${W}px;height:${b - a}px;overflow:hidden`; pg.append(win);
      if (p && again && again.offsetTop + hh <= a + 1) { const c = again.cloneNode(true); c.style.cssText += `;position:absolute;margin:0;left:${X}px;top:${TOP}px;width:${CW}px`; pg.append(c); }
      for (const k of blocks) if (k.y + k.h > a - 4 && k.y < b) { const c = k.e.cloneNode(true); c.style.cssText += `;position:absolute;margin:0;left:${k.x + X}px;top:${k.y - a}px;width:${k.w}px`; if (k.e.nextElementSibling?.classList.contains('aym')) c.style.cssText += ';border-bottom:0;border-radius:14px 14px 0 0'; const d = document.createElement('div'); if (k.in) d.className = 'prose'; d.append(c); win.append(d); }
      const ft = document.createElement('div'); ft.className = 'foot'; ft.textContent = foot(p + 1, cuts.length); pg.append(ft);
      const xml = new XMLSerializer().serializeToString(pg), used = pg.textContent, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cv.width}" height="${cv.height}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><style xmlns="http://www.w3.org/1999/xhtml">${(ff + CSS).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xml}</foreignObject></svg>`;
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); if (used.trim()) await new Promise(r => setTimeout(r, p ? 20 : 160)); // ফন্ট বসতে একটু সময় লাগে
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); const j = await new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('jpeg')), 'image/jpeg', .9)); out.push(new Uint8Array(await j.arrayBuffer()));
    }
    return write(out, cv.width, cv.height, title);
  } finally { host.remove(); store = store.size > 14 ? new Map() : store; }
}
