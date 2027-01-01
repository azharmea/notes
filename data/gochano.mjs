// "গোছানো" চেহারা (শুধু ফোনে, :root[data-look=snug])। সব স্টাইল পড়ে লেখার ২০ রকম মাপকে ৭টিতে নামায়, তাই নতুন কিছু যোগ হলেও নিজে মেলে।
// পড়ার জিনিস (কুরআন, দোয়া, নোটের লেখা) আর ইনপুটের ঘর (১৬px-এর কম হলে iPhone পর্দা বড় করে ফেলে) ছোঁয়া হয় না।
// পর্দার সাজ (সারি, ফাঁক) হাতে লেখা: src/gochano.css
const KEEP = /prose|\.ay|\.av|ayq|#tila|tila|\.mp\b|\.ml\b|\.mbl|\.mus|\.mhead|\.mdock|\.mbar|\.mpan|\.tt?xt|\.tf|\.bn|safha|\.sf[a-z]|lang=ar|\bq\b|\bem\b|\.long|\.vr|#title|\.rd|#reader|reader|\.ilm|\.pl-|\.src|\.cite|\.code|input|textarea|select|\.calc|unwan|\.cover|\.hfz|print/;
const px = v => v <= 12 ? 11.5 : v < 14 ? 12.5 : v < 16 ? 14 : v < 18 ? 15 : v < 22 ? 17 : v < 27 ? 20 : Math.round(v * .85);
const P = ':root[data-look=snug]';
// সহজ CSS পাঠক: [{ sel, body } | { at, kids }]
function parse(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    const a = s.indexOf('{', i); if (a < 0) break; let head = s.slice(i, a); const semi = head.lastIndexOf(';'); if (semi >= 0) head = head.slice(semi + 1); head = head.trim(); let d = 1, j = a + 1;
    while (j < s.length && d) { if (s[j] === '{') d++; else if (s[j] === '}') d--; else if (s[j] === '"' || s[j] === "'") { const q = s[j++]; while (j < s.length && s[j] !== q) j += s[j] === '\\' ? 2 : 1; } j++; }
    const body = s.slice(a + 1, j - 1); i = j;
    if (/^@(media|supports|container|layer)/.test(head)) out.push({ at: head, kids: parse(body) }); else if (head[0] !== '@' && head) out.push({ sel: head, body });
  }
  return out;
}
const split = s => { const r = []; let d = 0, c = ''; for (const k of s) { if (k === '(' || k === '[') d++; if (k === ')' || k === ']') d--; if (k === ',' && !d) { r.push(c.trim()); c = ''; } else c += k; } r.push(c.trim()); return r.filter(Boolean); };
const pre = x => /^(:root|html)/.test(x) ? x.replace(/^(:root|html)/, P) : /^\[(data-|dir)/.test(x) ? P + x : P + ' ' + x;
const clean = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
function shrink(rules) {
  let o = '';
  for (const r of rules) {
    if (r.at) { if (/print|min-width/.test(r.at)) continue; const k = shrink(r.kids); if (k) o += `${r.at}{${k}}`; continue; }
    let size = null, min = null, imp = '';
    for (const d of r.body.split(';')) {
      const m = /^\s*(font|font-size|min-height)\s*:\s*([\s\S]+)$/.exec(d); if (!m) continue; const v = m[2].replace(/!important/, '').trim(), I = /!important/.test(m[2]) ? '!important' : '';
      if (m[1] === 'min-height') { const q = /^([\d.]+)px$/.exec(v); if (q && q[1] > 46 && q[1] < 66) min = Math.max(44, Math.round(q[1] * .86)) + 'px' + I; continue; }
      if (m[1] === 'font-size') { size = v; imp = I; } else { const q = /^(?:[a-z0-9-]+\s+)*?((?:clamp|calc|var|min|max)\(.*?\)+|[\d.]+(?:px|em|rem|%))(?:\/|\s)/.exec(v); size = q ? q[1] : /^inherit/.test(v) ? 'inherit' : size; imp = I; }
    }
    if (size == null && !min) continue;
    for (const x of split(r.sel)) { const keep = KEEP.test(x) || /^(html|body|:root)$/.test(x), // body বদলালে মুসহাফের em-মাপা ঘর নড়ে যেত
        q = size && /^([\d.]+)px$/.exec(size); const fs = size == null ? '' : `font-size:${q && !keep ? px(+q[1]) + 'px' : size}${imp};`, mh = min && !keep ? `min-height:${min};` : ''; if (fs || mh) o += `${pre(x)}{${fs}${mh}}`; }
  }
  return o;
}
const scope = rules => rules.map(r => r.at ? `${r.at}{${scope(r.kids)}}` : `${split(r.sel).map(pre).join()}{${r.body.trim()}}`).join('\n');
export const snug = (css, hand) => `\n@media(max-width:759px){${shrink(parse(clean(css)))}\n${scope(parse(clean(hand)))}}\n`;
