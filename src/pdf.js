// এক চাপে PDF: যন্ত্রেই তৈরি হয়, নোট কোথাও যায় না।
// বাংলা যুক্তাক্ষর ও আরবি হরকত PDF লাইব্রেরিতে ভেঙে যায়, তাই ব্রাউজারের আঁকা পাতাকেই ছবি করে PDF-এ বসানো হয়।
import { render, dirOf, digest } from './editor.js';
import { citeText } from './export.js';
import { num, lang, t } from './i18n.js';
import AYQ from './ayq.css';
import { draw, CW, CH, X } from './pdf-core.js';
const CSS = `.pdfdoc{--ink:#14161d;--paper:#fff;--sheet:#fff;--dim:#565b68;--line:#d5d8e2;--gold:#b98a2e;--goldink:#87600f;--neel:#24348f;--ui:"Q UI",sans-serif;--text:"Q Arab","Q Text",serif;--head:"Q Head","Q Arab","Q Text",serif;position:relative;width:${CW}px;color:var(--ink);background:#fff;font:400 16.5px/1.8 var(--text);text-align:left}
.pdfdoc *{box-sizing:border-box}.ptitle{margin:0 0 14px;padding-bottom:14px;font:400 32px/1.4 var(--head);border-bottom:3px double var(--gold)}[dir=rtl]{text-align:right}[dir=ltr]{text-align:left}
.prose{overflow-wrap:anywhere}.prose p{margin:0 0 .7em}.prose h1,.prose h2,.prose h3{font:400 1.6em/1.4 var(--head);margin:1em 0 .4em}.prose h2{font-size:1.38em}.prose h3{font-size:1.18em}.prose ul,.prose ol{margin:0 0 .7em;padding-inline-start:1.7em}.prose li>p{margin-bottom:.25em}
.prose ul[data-type=taskList]{list-style:none;padding:0}.prose li[data-checked]{display:flex;gap:.6em}.prose li[data-checked]>label{flex:none;width:17px;height:17px;margin-top:.4em;border:1.6px solid var(--dim);border-radius:4px}.prose li[data-checked]>label>*{display:none}.prose li[data-checked=true]>label{background:var(--neel);border-color:var(--neel)}.prose li[data-checked]>div{flex:1}.prose li[data-checked=true]>div{color:var(--dim);text-decoration:line-through}
.prose blockquote{margin:1em 0;padding:.2em 1.1em;border-inline-start:3px double var(--gold)}.prose blockquote p:last-child{margin:0}.prose blockquote[dir=rtl]{font-size:1.15em;line-height:2}.prose a{color:var(--neel)}.prose mark{background:#ffe680}.prose code{font-family:monospace}.prose hr{border:0;height:1px;background:var(--gold);margin:1.6em 0}.prose img{display:block;max-width:100%;max-height:${CH - 60}px;margin:1em auto;border-radius:6px}
.prose table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.94em}.prose td,.prose th{border:1px solid var(--line);padding:.4em .7em;vertical-align:top}.prose th{background:#eef0f8}.prose td p,.prose th p{margin:0}.cite{font:600 .62em/1 var(--ui);color:var(--neel);vertical-align:super;margin-inline:.15em}
.pcites{margin-top:26px;padding-top:10px;border-top:1px solid var(--line);font-size:13px;line-height:1.7;color:var(--dim)}.pcites div{margin-bottom:3px}.foot{position:absolute;left:${X}px;right:${X}px;bottom:30px;text-align:center;font:400 12.5px/1.4 "Q UI",sans-serif;color:#7b8090}
${AYQ}`;
export async function toPdf(title, doc, step = () => {}) {
  const root = document.createElement('div'); root.className = 'pdfdoc'; const body = await render(doc);
  if (title) { const h = document.createElement('div'); h.className = 'ptitle'; h.textContent = title; h.dir = dirOf(title) || 'ltr'; root.append(h); } root.append(body);
  body.querySelectorAll('.cite').forEach((c, i) => { c.textContent = num(i + 1); }); body.querySelectorAll('ol').forEach(o => { if (lang() !== 'en') o.style.listStyle = lang() === 'ar' ? 'arabic-indic' : 'bengali'; });
  const cites = digest(doc).cites; if (cites.length) { const b = document.createElement('div'); b.className = 'pcites'; cites.forEach((c, i) => { const d = document.createElement('div'); d.dir = dirOf(citeText(c)) || 'ltr'; d.textContent = `${num(i + 1)}. ${citeText(c)}`; b.append(d); }); root.append(b); }
  for (const im of root.querySelectorAll('img')) { if (!im.src) { im.remove(); continue; } const k = Math.min(1, 1400 / im.naturalWidth), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', .88); await im.decode(); }
  return draw(root, { css: CSS, lang: lang(), body, title: title || t('untitled'), step, foot: (p, n) => num(p) + (n > 1 ? ' / ' + num(n) : '') });
}
