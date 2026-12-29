// নোটের JSON থেকে নিরাপদ HTML। এখানে যা লেখা আছে তার বাইরে কোনো ট্যাগ বা ঠিকানা বেরোতে পারে না।
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/, STRONG = /\p{L}/u;
export function dirOf(s) { for (const c of s || '') if (STRONG.test(c)) return RTL.test(c) ? 'rtl' : 'ltr'; return null; }
const kids = n => Array.isArray(n?.content) ? n.content : [];
const BLOCK = new Set(['paragraph', 'heading', 'listItem', 'taskItem', 'blockquote', 'tableRow', 'tableCell', 'tableHeader']);
export function plain(n, deep = 0) {
  if (deep > 40) return ''; if (n?.type === 'text') return String(n.text ?? ''); if (n?.type === 'hardBreak') return ' ';
  return kids(n).map(x => plain(x, deep + 1)).join('') + (BLOCK.has(n?.type) ? ' ' : '');
}
export function images(n, out = [], deep = 0) { if (deep < 40) { if (n?.type === 'image' && /^asset:[\w-]{1,64}$/.test(n.attrs?.src)) out.push(n.attrs.src.slice(6)); for (const x of kids(n)) images(x, out, deep + 1); } return out; }
const MARK = { bold: 'strong', italic: 'em', underline: 'u', strike: 's', highlight: 'mark', code: 'code' };
const AYAH = /﴿\s*[٠-٩]+\s*﴾/, MEAN = /^\s*(অর্থ|Meaning|المعنى)\s*[:：]/; // src/editor.js-এর সাথে এক
const refOf = (n, d = 0) => { if (d > 20) return ''; if (n?.type === 'cite') return String(n.attrs?.note || '').slice(0, 200); for (const x of kids(n)) { const r = refOf(x, d + 1); if (r) return r; } return ''; };
const HADIS = /^(হাদিস|Hadith|حديث)/, hadis = (n, d = 0) => { if (d > 20) return ''; if (n?.type === 'cite') return HADIS.test(n.attrs?.note || '') ? `${n.attrs.book}, ${n.attrs.note}`.slice(0, 300) : ''; for (const x of kids(n)) { const r = hadis(x, d + 1); if (r) return r; } return ''; };
const small = (v, max) => { v = Math.trunc(+v); return v > 1 && v <= max ? v : 0; };
export const citeText = (c, t) => [c.book, c.author, c.vol && `${t.vol} ${c.vol}`, c.page && `${t.page} ${c.page}`, c.pub].filter(Boolean).join(', ') + (c.note ? ` (${c.note})` : '');

// img(id): ছবির ঠিকানা, না থাকলে ''. ফেরত: {html, cites, allSide}
// voice(লেখা, উৎস): আয়াতের অডিওর ঠিকানাগুলো; আয়াতের ঘর (ও ঠিক নিচের অর্থ) শেষ হলে সেখানে প্লে বোতাম
export function render(doc, { img, t, num, voice }) {
  const cites = []; let allSide = true, deepQ = 0;
  const inQ = f => { deepQ++; try { return f(); } finally { deepQ--; } };
  function inline(n, top) {
    return kids(n).map(c => {
      if (c?.type === 'text') {
        let s = esc(c.text); if (deepQ) s = s.replace(/[﴿﴾]/g, '<span class="ab">$&</span>');
        for (const m of Array.isArray(c.marks) ? c.marks : []) {
          if (Object.hasOwn(MARK, m?.type)) s = `<${MARK[m.type]}>${s}</${MARK[m.type]}>`;
          else if (m?.type === 'link' && /^(https?:\/\/|mailto:|tel:)/i.test(m.attrs?.href)) s = `<a href="${esc(m.attrs.href)}" rel="nofollow ugc noopener noreferrer" target="_blank">${s}</a>`;
        }
        return s;
      }
      if (c?.type === 'hardBreak') return '<br>';
      if (c?.type === 'cite') {
        const a = Object.fromEntries(['book', 'author', 'vol', 'page', 'pub', 'note'].map(k => [k, String(c.attrs?.[k] ?? '').slice(0, 500)])); cites.push(a); const i = cites.length;
        if (!top) allSide = false;
        const side = top ? `<span class="side" dir="${dirOf(a.book) || 'ltr'}"><b>${num(i)}</b><span><strong>${esc(a.book)}</strong>${a.author ? `<span>${esc(a.author)}</span>` : ''}${a.vol || a.page ? `<span>${esc([a.vol && `${t.vol} ${a.vol}`, a.page && `${t.page} ${a.page}`].filter(Boolean).join(', '))}</span>` : ''}${a.note ? `<span>${esc(a.note)}</span>` : ''}</span></span>` : '';
        return `<sup class="cite" id="r${i}"><a href="#c${i}">${num(i)}</a></sup>${side}`;
      }
      return '';
    }).join('');
  }
  const attr = d => d ? ` dir="${d}"` : '';
  function blocks(parent, inherit, top, deep) {
    if (deep > 40) return ''; let prev = inherit, quran = false, wait = ''; const L = kids(parent);
    return L.map((n, i) => {
      const d = dirOf(plain(n).slice(0, 400)) || prev, in_ = () => blocks(n, d, false, deep + 1); prev = d; const A = attr(d), was = quran; quran = n?.type === 'blockquote' && AYAH.test(plain(n)); if (quran && voice) wait = voice(plain(n), refOf(n)).map(u => `<audio class="awaz" controls controlslist="nodownload noplaybackrate" preload="none" src="${esc(u)}" aria-label="${esc(t.hear)}"></audio>`).join('');
      const out = one(); if (!wait || quran && L[i + 1]?.type === 'paragraph' && MEAN.test(plain(L[i + 1]))) return out; const w = wait; wait = ''; return out + w;
      function one() { switch (n?.type) {
        case 'paragraph': return `<p${was && MEAN.test(plain(n)) ? ' class="aym"' : ''}${A}>${inline(n, top) || '<br>'}</p>`;
        case 'heading': { const l = 1 + Math.min(3, Math.max(1, n.attrs?.level | 0)); return `<h${l}${A}>${inline(n, top)}</h${l}>`; }
        case 'bulletList': return `<ul${A}>${in_()}</ul>`;
        case 'orderedList': return `<ol${A}${small(n.attrs?.start, 1e6) ? ` start="${small(n.attrs.start, 1e6)}"` : ''}>${in_()}</ol>`;
        case 'taskList': return `<ul class="tasks"${A}>${in_()}</ul>`;
        case 'listItem': return `<li${A}>${in_()}</li>`;
        case 'taskItem': return `<li class="${n.attrs?.checked ? 'done' : 'todo'}"${A}><i aria-hidden="true"></i><div>${in_()}</div></li>`;
        case 'blockquote': { if (!quran) { const w = hadis(n); return `<blockquote${w ? ` class="hdq" data-ref="${esc(w)}"` : ''}${A}>${in_()}</blockquote>`; } const r = refOf(n); return `<blockquote class="ayq${plain(n).replace(/[^\u0621-\u064a]/g, '').length < 34 ? ' kam' : ''}"${r ? ` data-ref="${esc(r)}"` : ''}${A}>${inQ(in_)}</blockquote>`; }
        case 'horizontalRule': return '<hr>';
        case 'table': return `<div class="tw"><table${A}><tbody>${in_()}</tbody></table></div>`;
        case 'tableRow': return `<tr>${in_()}</tr>`;
        case 'tableHeader': case 'tableCell': { const g = n.type === 'tableCell' ? 'td' : 'th', c = small(n.attrs?.colspan, 50), r = small(n.attrs?.rowspan, 500); return `<${g}${A}${c ? ` colspan="${c}"` : ''}${r ? ` rowspan="${r}"` : ''}>${in_()}</${g}>`; }
        case 'image': { const s = String(n.attrs?.src || ''), u = s.startsWith('asset:') ? img(s.slice(6)) : /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : ''; return u ? `<img src="${esc(u)}" alt="${esc(n.attrs?.alt)}" loading="lazy">` : ''; }
        default: return '';
      } }
    }).join('');
  }
  const html = blocks(doc, null, true, 0);
  return { html, cites, allSide };
}
