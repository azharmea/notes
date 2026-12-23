// অন্য অ্যাপের নোট আনা: Google Keep (Takeout-এর zip বা json) আর সাধারণ .txt/.md
// একই ফাইল দুবার দিলেও নোট দুবার আসে না: প্রতিটির id তার মূল তথ্য থেকে বানানো।
import { unzip, strFromU8 } from 'fflate';
import * as db from './db.js';
import { digest, emptyDoc } from './editor.js';
import { shrink } from './image.js';
import { t } from './i18n.js';

const COLOR = { RED: 1, ORANGE: 2, YELLOW: 2, BROWN: 2, GREEN: 3, TEAL: 4, CERULEAN: 4, BLUE: 4, PURPLE: 5, PINK: 6 };
const base = p => p.split('/').pop(), stem = p => base(p).replace(/\.[^.]+$/, '');
const idOf = async s => 'k' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
const text = (s, max) => typeof s === 'string' ? s.replace(/\u0000/g, '').slice(0, max) : '';
const para = s => s ? { type: 'paragraph', content: [{ type: 'text', text: s }] } : { type: 'paragraph' };
const time = us => { const n = Math.round(Number(us) / 1000); return n > 0 && n < 4e12 ? n : 0; };

export function keepDoc(k) {
  const c = [], body = text(k.textContent, 5e5); if (body) c.push(...body.split(/\r?\n/).map(para));
  if (Array.isArray(k.listContent) && k.listContent.length) c.push({ type: 'taskList', content: k.listContent.map(i => ({ type: 'taskItem', attrs: { checked: !!i?.isChecked }, content: [para(text(i?.text, 5e4).replace(/\r?\n/g, ' '))] })) });
  for (const a of Array.isArray(k.annotations) ? k.annotations : []) { const u = text(a?.url, 2000); if (/^https?:\/\//.test(u) && !body.includes(u)) c.push({ type: 'paragraph', content: [{ type: 'text', text: text(a.title, 300) || u, marks: [{ type: 'link', attrs: { href: u } }] }] }); }
  return c.length ? { type: 'doc', content: c } : emptyDoc();
}
const isKeep = k => k && typeof k === 'object' && ('userEditedTimestampUsec' in k || 'createdTimestampUsec' in k) && ('textContent' in k || 'listContent' in k || 'title' in k || 'attachments' in k);

const open = file => new Promise((ok, no) => file.arrayBuffer().then(b => unzip(new Uint8Array(b), {
  filter: f => /\.json$/i.test(f.name) ? f.originalSize < 8e6 : /\.(jpe?g|png|webp|gif)$/i.test(f.name) && f.originalSize < 40e6 && /(^|\/)Keep\//i.test(f.name),
}, (e, r) => e ? no(e) : ok(r)), no));

// {added, had, failed} ফেরত দেয়
export async function importFiles(files, progress = () => {}) {
  const have = new Set(await db.keys('notes')), out = { added: 0, had: 0, failed: 0 }, jobs = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      let z; try { z = await open(f); } catch (e) { console.error('zip', e); out.failed++; continue; }
      const pics = new Map(Object.keys(z).filter(n => !/\.json$/i.test(n)).map(n => [stem(n), n]));
      for (const n of Object.keys(z)) if (/\.json$/i.test(n)) { let k; try { k = JSON.parse(strFromU8(z[n])); } catch { continue; } if (isKeep(k)) jobs.push({ k, pic: p => { const m = pics.get(stem(p)); return m && new Blob([z[m]]); } }); }
    } else if (/\.json$/i.test(f.name)) { let k; try { k = JSON.parse(await f.text()); } catch {} if (isKeep(k)) jobs.push({ k, pic: () => null }); else out.failed++; }
    else if (/\.(txt|md)$/i.test(f.name) && f.size < 5e6) { const s = text(await f.text(), 5e6).replace(/^\ufeff/, ''); jobs.push({ plain: s, name: stem(f.name), at: f.lastModified || Date.now() }); }
    else out.failed++;
  }
  let batch = { notes: [], assets: [] }, n = 0;
  const flush = async () => { if (batch.notes.length) await db.bulk(batch); batch = { notes: [], assets: [] }; };
  for (const { k, pic, plain, name, at } of jobs) {
    progress(++n, jobs.length); if (k?.isTrashed) continue;
    try {
      const created = k ? time(k.createdTimestampUsec) || time(k.userEditedTimestampUsec) || Date.now() : at, updated = k ? time(k.userEditedTimestampUsec) || created : at;
      const title = k ? text(k.title, 1000).replace(/\s*\n\s*/g, ' ') : name, doc = k ? keepDoc(k) : { type: 'doc', content: plain.split(/\r?\n/).map(para) };
      const id = await idOf(k ? ['keep', created, title, text(k.textContent, 5e5), JSON.stringify(k.listContent || '')].join('|') : ['file', name, plain].join('|'));
      if (have.has(id)) { out.had++; continue; }
      const mine = [];
      for (const a of Array.isArray(k?.attachments) ? k.attachments : []) { const b = /^image\//.test(a?.mimetype || '') && pic(text(a.filePath, 500)); if (!b) continue; try { const as = { id: db.uid(), note: id, blob: await shrink(b) }; mine.push(as); doc.content.push({ type: 'image', attrs: { src: 'asset:' + as.id } }); } catch { out.failed++; } }
      const tags = [...new Set([...(Array.isArray(k?.labels) ? k.labels : []).map(l => text(l?.name, 60).trim().normalize('NFC')), k?.isArchived ? t('archived') : ''].filter(Boolean))], d = digest(doc);
      if (!title && !d.text.trim() && !mine.length) continue;
      batch.notes.push({ id, title, doc, enc: null, ...d, folder: null, tags, color: COLOR[k?.color] || 0, pin: !!k?.isPinned, created, updated, rev: 1, deleted: 0 }); batch.assets.push(...mine); have.add(id); out.added++;
      if (batch.notes.length >= 50 || batch.assets.length >= 8) { await flush(); await new Promise(r => setTimeout(r)); }
    } catch (e) { console.error('import', e); out.failed++; }
  }
  await flush(); return out;
}
