// এক্সপোর্ট: PDF (প্রিন্ট), Word ও পূর্ণ ব্যাকআপ
import * as db from './db.js';
import * as Nos from './nombor.js';
import { render, assetUrl, dirOf, schema, digest } from './editor.js';
import { Node as PMNode } from '@tiptap/pm/model';
import { b64, unb64 } from './crypto.js';
import * as N from './native.js';
import * as Hs from './hisab-rules.js';
import { t, num } from './i18n.js';

export const framed = () => window.top !== window.self;
export function download(blob, name) {
  if (N.app) return N.send(blob, name, 'save');
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) || 'note'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export const citeText = c => [c.book, c.author, c.vol && `${t('volS')} ${c.vol}`, c.page && `${t('pageS')} ${c.page}`, c.pub].filter(Boolean).join(', ') + (c.note ? ` (${c.note})` : '');

export async function toPrint(title, doc) {
  document.getElementById('print')?.remove();
  const box = document.createElement('div'); box.id = 'print';
  if (title) { const h = document.createElement('h1'); h.className = 'ptitle'; h.textContent = title; h.dir = dirOf(title) || 'ltr'; box.append(h); }
  box.append(await render(doc));
  const cites = digest(doc).cites;
  if (cites.length) { const o = document.createElement('ol'); o.className = 'pcites'; for (const c of cites) { const li = document.createElement('li'); li.textContent = citeText(c); li.dir = 'auto'; o.append(li); } box.append(o); }
  document.body.append(box);
  await document.fonts.ready;
  const old = document.title; document.title = title || t('untitled');
  window.addEventListener('afterprint', () => { document.title = old; box.remove(); }, { once: true });
  window.print();
}

// টেক্সট ফাইল: তালিকা, টেবিল ও তথ্যসূত্রসহ, যেকোনো জায়গায় খোলা যায়
export function toText(title, doc) {
  const node = PMNode.fromJSON(schema, doc), cites = [], out = [];
  const inline = n => { let s = ''; n.forEach(c => { if (c.isText) s += c.text; else if (c.type.name === 'hardBreak') s += '\n'; else if (c.type.name === 'cite') { cites.push(c.attrs); s += `[${num(cites.length)}]`; } }); return s; };
  const block = (n, pad, mark) => { const k = n.type.name;
    if (n.isTextblock) { const s = inline(n); out.push((pad + mark + s).replace(/\n/g, '\n' + pad + ' '.repeat(mark.length)).trimEnd()); if (!pad && !mark) out.push(''); return; }
    if (k === 'horizontalRule') return out.push('----------', ''); if (k === 'image') return out.push(`[${t('image')}]`, '');
    if (k === 'table') { n.forEach(r => { const c = []; r.forEach(x => c.push(x.textBetween(0, x.content.size, ' ', () => ' ').trim())); out.push(pad + c.join('\t')); }); return out.push(''); }
    if (/List$/.test(k)) { let i = n.attrs.start || 1; n.forEach(li => { const m = k === 'orderedList' ? num(i++) + '. ' : k === 'taskList' ? (li.attrs.checked ? '☑ ' : '☐ ') : '• '; let first = true; li.forEach(x => { block(x, x.isTextblock && !first ? pad + '  ' : pad + (x.isTextblock ? '' : '  '), first ? m : ''); first = false; }); }); if (!pad) out.push(''); return; }
    n.forEach(x => block(x, pad, '')); };
  node.forEach(n => block(n, '', ''));
  if (cites.length) out.push(t('refs') + ':', ...cites.map((c, i) => `${num(i + 1)}. ${citeText(c)}`));
  return (title ? title + '\n\n' : '') + out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export async function toDocx(title, doc) {
  const D = await import('docx');
  const node = PMNode.fromJSON(schema, doc), cites = []; let olist = 0; const numbering = [];
  const AR = /[\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
  const runs = (text, o = {}) => (text.match(/[\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff][\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff\s]*|[^\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff]+/g) || []).map(s => {
    const ar = AR.test(s);
    return new D.TextRun({ text: s, rightToLeft: ar, font: ar ? { ascii: 'Traditional Arabic', hAnsi: 'Traditional Arabic', cs: 'Traditional Arabic' } : { ascii: 'Nirmala UI', hAnsi: 'Nirmala UI', cs: 'Nirmala UI' }, size: ar ? 30 : 23, ...o });
  });
  const inline = async n => {
    const out = [];
    for (let i = 0; i < n.childCount; i++) {
      const c = n.child(i), has = m => c.marks.find(x => x.type.name === m);
      if (c.isText) {
        const o = { ...(has('bold') && { bold: true }), ...(has('italic') && { italics: true }), ...(has('underline') && { underline: {} }), ...(has('strike') && { strike: true }), ...(has('highlight') && { highlight: 'yellow' }) };
        const l = has('link'); out.push(...(l ? [new D.ExternalHyperlink({ link: l.attrs.href, children: runs(c.text, { ...o, style: 'Hyperlink' }) })] : runs(c.text, o)));
      } else if (c.type.name === 'hardBreak') out.push(new D.TextRun({ break: 1 }));
      else if (c.type.name === 'cite') { cites.push(c.attrs); out.push(new D.TextRun({ text: `[${num(cites.length)}]`, superScript: true })); }
    }
    return out;
  };
  const H = [0, 'Heading1', 'Heading2', 'Heading3'];
  const block = async (n, ctx = {}) => {
    const name = n.type.name, rtl = (dirOf(n.textContent) || ctx.dir) === 'rtl', kids = async x => { const r = []; for (let i = 0; i < n.childCount; i++) r.push(...await block(n.child(i), { ...ctx, ...x, dir: rtl ? 'rtl' : 'ltr' })); return r; };
    if (name === 'paragraph' || name === 'heading') {
      const c = await inline(n);
      return [new D.Paragraph({ children: ctx.box ? [new D.TextRun({ text: ctx.box + ' ', font: 'Segoe UI Symbol' }), ...c] : c, bidirectional: rtl, spacing: { after: 120, line: 320 }, ...(name === 'heading' && { style: H[n.attrs.level] }), ...(ctx.list && { numbering: ctx.list }), ...(ctx.quote && { indent: { start: 480 } }) })];
    }
    if (name === 'bulletList' || name === 'taskList') return kids({ level: (ctx.level ?? -1) + 1, ref: name === 'bulletList' ? 'bul' : null });
    if (name === 'orderedList') { const ref = 'ol' + olist++; numbering.push(ref); return kids({ level: (ctx.level ?? -1) + 1, ref }); }
    if (name === 'listItem' || name === 'taskItem') {
      const r = []; for (let i = 0; i < n.childCount; i++) r.push(...await block(n.child(i), { ...ctx, dir: rtl ? 'rtl' : 'ltr', list: i === 0 && ctx.ref ? { reference: ctx.ref, level: Math.min(ctx.level, 4) } : null, box: i === 0 && name === 'taskItem' ? (n.attrs.checked ? '☑' : '☐') : null }));
      return r;
    }
    if (name === 'blockquote') return kids({ quote: true });
    if (name === 'horizontalRule') return [new D.Paragraph({ border: { bottom: { style: 'single', size: 6, color: '999999', space: 1 } } })];
    if (name === 'table') {
      const rows = [];
      for (let i = 0; i < n.childCount; i++) { const cells = []; for (let j = 0; j < n.child(i).childCount; j++) { const c = n.child(i).child(j), body = []; for (let k = 0; k < c.childCount; k++) body.push(...await block(c.child(k), { dir: rtl ? 'rtl' : 'ltr' })); cells.push(new D.TableCell({ children: body, columnSpan: c.attrs.colspan, rowSpan: c.attrs.rowspan, margins: { top: 60, bottom: 60, left: 100, right: 100 }, ...(c.type.name === 'tableHeader' && { shading: { fill: 'EEF0F8' } }) })); } rows.push(new D.TableRow({ children: cells })); }
      return [new D.Table({ rows, visuallyRightToLeft: rtl, width: { size: 100, type: 'pct' } }), new D.Paragraph({})];
    }
    if (name === 'image') {
      const u = await assetUrl(n.attrs.src); if (!u) return [];
      const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 600 / im.naturalWidth), cv = document.createElement('canvas');
      cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0);
      const data = await (await new Promise(r => cv.toBlob(r, 'image/jpeg', .88))).arrayBuffer();
      return [new D.Paragraph({ children: [new D.ImageRun({ type: 'jpg', data, transformation: { width: Math.round(cv.width * k), height: Math.round(cv.height * k) } })] })];
    }
    return [];
  };
  const children = title ? [new D.Paragraph({ style: 'Title', bidirectional: dirOf(title) === 'rtl', children: runs(title, { size: 44, bold: true }) })] : [];
  for (let i = 0; i < node.childCount; i++) children.push(...await block(node.child(i)));
  if (cites.length) { children.push(new D.Paragraph({ style: 'Heading2', children: runs(t('refs')) })); cites.forEach((c, i) => { const s = `${num(i + 1)}. ${citeText(c)}`; children.push(new D.Paragraph({ children: runs(s), bidirectional: dirOf(s) === 'rtl' })); }); }
  const lv = (format, text) => [0, 1, 2, 3, 4].map(level => ({ level, format, text: text || `%${level + 1}.`, alignment: 'start', style: { paragraph: { indent: { start: 480 * (level + 1), hanging: 300 } } } }));
  return D.Packer.toBlob(new D.Document({ numbering: { config: [{ reference: 'bul', levels: lv('bullet', '•') }, ...numbering.map(reference => ({ reference, levels: lv('decimal') }))] }, sections: [{ children }] }));
}

export async function makeBackup() {
  const [notes, folders, versions, assets, vault] = [await db.all('notes'), await db.all('folders'), await db.all('versions'), await db.all('assets'), await db.get('kv', 'vault')], nos = await db.get('kv', 'nos'), hisab = await db.get('kv', 'hisab');
  const as = []; for (const a of assets) as.push({ id: a.id, note: a.note, type: a.blob.type, data: b64(await a.blob.arrayBuffer()) });
  return new Blob([JSON.stringify({ app: 'qalam', format: 1, at: Date.now(), vault: vault || null, ...(nos && { nos: Nos.clean(nos) }), ...(hisab && { hisab }), folders, notes, versions, assets: as })], { type: 'application/json' });
}
const str = (x, n = 1e4) => typeof x === 'string' ? x.slice(0, n) : '';
const sealed = e => e && typeof e.iv === 'string' && typeof e.ct === 'string' ? { iv: e.iv, ct: e.ct } : null;
// বাইরে থেকে আসা নোট (ব্যাকআপ বা সার্ভার) যাচাই করে নিরাপদ রূপে আনে
export function cleanNote(n) {
  const enc = sealed(n.enc), o = { id: str(n.id, 64), title: enc ? '' : str(n.title), doc: null, enc, folder: str(n.folder, 64) || null, tags: (Array.isArray(n.tags) ? n.tags : []).map(x => str(x, 60)).filter(Boolean), color: (n.color | 0) % 7, paper: Math.min(4, Math.max(0, n.paper | 0)), pin: !!n.pin, ...(n.tpl && { tpl: str(n.tpl, 24) }), ...(n.mold === true && { mold: true }), ...((n.ilm === 'new' || Number.isInteger(n.ilm)) && { ilm: n.ilm }), created: +n.created || Date.now(), updated: +n.updated || Date.now(), rev: n.rev | 0, deleted: +n.deleted || 0, text: '', cites: [], assets: [] };
  if (!enc) { o.doc = PMNode.fromJSON(schema, n.doc).toJSON(); Object.assign(o, digest(o.doc)); }
  return o;
}
// নতুনটা থাকে, পুরনোটা ভার্সনে যায়: ব্যাকআপ ফেরালে কোনো লেখা চাপা পড়ে না
export async function readBackup(text) {
  let b; try { b = JSON.parse(text); } catch { throw new Error('bad'); }
  if (b?.app !== 'qalam' || b.format !== 1 || !Array.isArray(b.notes)) throw new Error('bad');
  const mine = new Map((await db.all('notes')).map(n => [n.id, n])), vault = await db.get('kv', 'vault');
  const canSecret = !vault || vault.id === b.vault?.id; let done = 0, skipped = 0;
  const notes = [], versions = [], skip = new Set();
  for (const raw of b.notes) {
    let n; try { n = cleanNote(raw); if (!n.id) throw 0; } catch { skipped++; skip.add(raw?.id); continue; }
    if (n.enc && !canSecret) { skipped++; skip.add(n.id); continue; }
    const cur = mine.get(n.id);
    if (!cur) { notes.push(n); done++; continue; }
    if (!!cur.enc !== !!n.enc) { if (cur.enc) { skip.add(n.id); continue; } } // গোপন নোটের খোলা কপি আর ফেরে না
    if (n.updated > cur.updated) { if (!n.enc || cur.enc) versions.push(db.versionOf(cur)); n.rev = Math.max(n.rev, cur.rev) + 1; notes.push(n); done++; }
    else if (n.updated < cur.updated && !n.enc === !cur.enc) versions.push(db.versionOf(n));
  }
  for (const v of b.versions || []) if (v && !skip.has(v.note)) try { versions.push({ id: str(v.id, 64), note: str(v.note, 64), at: +v.at || 0, title: str(v.title), doc: v.enc ? null : PMNode.fromJSON(schema, v.doc).toJSON(), enc: sealed(v.enc), size: v.size | 0 }); } catch {}
  const assets = (b.assets || []).filter(a => a && !skip.has(a.note) && /^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(a.type)).map(a => ({ id: str(a.id, 64), note: str(a.note, 64), blob: new Blob([unb64(a.data)], { type: a.type }) }));
  const folders = (b.folders || []).filter(f => f?.id).map(f => ({ id: str(f.id, 64), name: str(f.name, 80), order: +f.order || 0, rev: (f.rev | 0) + 1 }));
  await db.bulk({ notes, versions, assets, folders });
  if (!vault && b.vault?.pw && b.vault?.rc) await db.put('kv', b.vault, 'vault');
  if (b.nos) await db.edit('kv', 'nos', cur => ({ ...Nos.merge(b.nos, cur), rev: (cur?.rev || 0) + 1 }));
  if (b.hisab && typeof b.hisab === 'object') { await db.edit('kv', 'hisab', all => { const o = { ...all }; for (const [id, x] of Object.entries(b.hisab)) { const m = Hs.okId(id) && Hs.merge(o[id], x); if (m && (!o[id] || !Hs.same(m, o[id]))) { o[id] = { ...m, rev: (o[id]?.rev || 0) + 1 }; done++; } } return o; }); dispatchEvent(new Event('ilm-hisab')); }
  return { done, skipped };
}
