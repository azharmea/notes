// ইলম দফতর: মূল অ্যাপ। বাম দিকে ভাণ্ডার, মাঝে তালিকা, ডানে লেখার পাতা ও হাশিয়া (উৎস)।
import * as T from './templates.js';
import * as Salat from './salat.js';
import * as N from './native.js';
import * as Vlt from './vault.js';
import * as db from './db.js';
import * as C from './crypto.js';
import { shrink } from './image.js';
import { search, mark, forget, fold, warm } from './search.js';
import { t, num, when, dayName, period, setLang, LANGS } from './i18n.js';
import { h, icon, btn, toast, sheet, ask, form, menu } from './ui.js';
import { makeEditor, emptyDoc, digest, plain, render, dirOf, setAssetLoader, assetUrl, mapImages, HAS, GAP, BN, swapDoc } from './editor.js';
import * as Reader from './reader.js';
import { download, framed, toPrint, toDocx, toText, makeBackup, readBackup, citeText } from './export.js';

import * as Y from './sync.js';
import * as Nos from './nombor.js';
import * as Kh from './khobor.js';
import * as Hsb from './hisab.js';
import * as Ilm from './ilm.js';
import * as Hd from './hadis.js';
import * as Pk from './paka.js';
import { morph, pull, inside } from './motion.js';
import * as A from './account.js';
import * as P from './share.js';
import * as Ay from './ayah.js';
import * as Scan from './scan.js';
import * as Tila from './tilawat.js';
import * as Safha from './safha.js';
import * as Mushaf from './mushaf.js';
import * as Sura from './sura.js';
import * as Quran from './quran.js';
import { cover, hash, HIDE } from './cover.js';

const $ = id => document.getElementById(id);
// শব্দের মাঝখানে কখনো কাটা হয় না (আয়াতের শব্দ যেন ভেঙে না যায়)
const cut = (s, n) => { if (s.length <= n) return s; const i = s.lastIndexOf(' ', n); return s.slice(0, i > n * .4 ? i : n) + '…'; };
const small = () => innerWidth < 760;
const DAY = 864e5, SNAP = 5 * 60e3, COLORS = 7;
let installer = null, installed = false; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; drawInst(); }); addEventListener('appinstalled', () => { installed = true; installer = null; drawInst(); });
const S = { notes: new Map(), folders: [], view: { type: 'all' }, q: '', cur: null, ed: null, dirty: false, key: null, dec: new Map(), vault: null, limit: 80, snap: new Map(), prefs: { lang: 'bn', theme: 'auto', size: 'medium', look: 'snug' }, lastBackup: 0 };
const bus = 'BroadcastChannel' in self ? new BroadcastChannel('qalam') : null;
const tell = m => { bus?.postMessage(m); if (!m.remote) Y.schedule(); };
const fail = e => { console.error(e); toast(t('saveErr'), null, null, 12000); status('saveErr'); };

/* ---------- নোটের তথ্য ---------- */
const live = () => [...S.notes.values()].filter(n => !n.deleted && !n.mold); // mold: নিজের টেমপ্লেট, শুধু টেমপ্লেটের পাতায় দেখা যায়
const molds = () => [...S.notes.values()].filter(n => n.mold && !n.deleted && !n.enc).sort((a, b) => b.updated - a.updated);
const view = n => n.enc ? S.dec.get(n.id) || { title: '', doc: null, shut: true } : n;
const blank = () => ({ id: db.uid(), title: '', doc: emptyDoc(), enc: null, text: '', cites: [], assets: [], folder: S.view.type === 'folder' ? S.view.key : null, tags: S.view.type === 'tag' ? [S.view.key] : [], color: 0, pin: false, created: Date.now(), updated: Date.now(), rev: 0, deleted: 0 });

async function decryptAll() { for (const n of S.notes.values()) if (n.enc && !S.dec.has(n.id)) try { S.dec.set(n.id, await C.decrypt(S.key, n.enc)); } catch (e) { console.error(e); } }

// নতুন নোটে নম্বর বসানো; নোট ১২
let nosing = null; const number = () => nosing ??= (async () => { if (!Y.ready()) return; if (await Nos.fill([...S.notes.values()])) { Y.schedule(); return true; } })().catch(e => { console.error(e); }).finally(() => { nosing = null; });
const nno = n => { const x = Nos.no(n.id); return x ? `${t('nn')} ${num(x).replace(/[,٬]/g, '')}` : ''; };
const rowOf = id => $('list')?.querySelector(`.row[data-id="${CSS.escape(id)}"]`);

/* ---------- সেভ ---------- */
let timer, chain = Promise.resolve();
const freshen = () => $('page').classList.toggle('fresh', !!S.ed && !$('title').value.trim() && S.ed.isEmpty); // খালি পাতায় নামানো-শেয়ারের চিহ্ন দেখানো হয় না
function touch() {
  freshen(); S.dirty = true; status('saving'); clearTimeout(timer); timer = setTimeout(commit, 450);
}
function commit() {
  clearTimeout(timer);
  if (!S.dirty || !S.ed || !S.cur) return chain;
  const id = S.cur, title = $('title').value.trim(), doc = S.ed.getJSON(); S.dirty = false;
  return chain = chain.then(() => write(id, { title, doc })).then(() => { if (S.cur === id && !S.dirty) status('saved'); }).catch(e => { S.dirty = true; fail(e); });
}
async function write(id, { title, doc }, force) {
  const old = S.notes.get(id); if (!old) return;
  const n = { ...old, updated: Date.now() }; let shrink = false;
  if (old.enc) { if (!S.key) throw new Error('locked'); n.enc = await C.encrypt(S.key, { title, doc }); S.dec.set(id, { title, doc }); }
  else { Object.assign(n, { title, doc }, digest(doc)); shrink = old.text.length > 20 && n.text.length < old.text.length / 2 || old.assets.some(a => !n.assets.includes(a)); }
  const had = old.enc || old.title || old.text || old.assets.length;
  const due = had && (force || shrink || Date.now() - (S.snap.get(id) || 0) > SNAP);
  const conflict = await db.saveNote(n, old.rev, due ? db.versionOf(old) : null);
  if (due) S.snap.set(id, Date.now());
  S.notes.set(id, n); if (due) thin(id);
  try { localStorage.removeItem('qalam-draft'); } catch {}
  if (conflict) toast(t('conflict'));
  await number(); tell({ note: id }); drawList(); if (S.cur === id) meta();
}
// নোটের বাইরের তথ্য (পিন, রং, ফোল্ডার, ট্যাগ) বদল
async function patch(id, p) {
  await commit();
  chain = chain.then(async () => {
    const old = S.notes.get(id); if (!old) return; const n = { ...old, ...p };
    await db.saveNote(n, old.rev, null); S.notes.set(id, n); tell({ note: id });
  }).catch(fail);
  await chain; drawSide(); drawList(); if (S.cur === id) meta();
}
// ৬০টির বেশি ভার্সন হলে পুরনোগুলোর একটি করে বাদ দিয়ে পাতলা করা হয়
async function thin(id) {
  const v = (await db.byNote('versions', id)).sort((a, b) => b.at - a.at);
  if (v.length > 60) for (let i = 31; i < v.length; i += 2) await db.del('versions', v[i].id);
}
function draft() { // পাতা হঠাৎ বন্ধ হলে শেষ লেখাটুকু বাঁচায়
  if (S.dirty && S.ed && !S.notes.get(S.cur)?.enc) try { localStorage.setItem('qalam-draft', JSON.stringify({ id: S.cur, title: $('title').value.trim(), doc: S.ed.getJSON(), at: Date.now() })); } catch {}
  commit();
}
// ফোনে লেখার সময় "সেভ হচ্ছে/হয়েছে" ওঠানামা করে না; শুধু তারিখ থাকে, ভুল হলে জানায়
function status(k) { const e = $('status'), n = S.notes.get(S.cur); if (e && small() && k === 'saving') return; if (e) { e.textContent = small() && k === 'saved' && n ? when(n.updated) : t(k); e.className = 'status ' + k; } }

/* ---------- বাম পাশ ---------- */
let came = 0; // তালিকার কার্ড একে একে ওঠে শুধু পাতা বদলালে; মাঝে তালিকা নতুন করে আঁকলেও নড়াচড়া যেখানে ছিল সেখান থেকেই চলে
const enter = () => { came = performance.now(); setTimeout(() => $('list')?.classList.remove('enter'), 1000); };
const ORDER = { all: 0, hisab: 1, quran: 2, settings: 3 };
function go(v) { const a = ORDER[S.view.type] ?? 0, b = ORDER[v.type] ?? 0; if (!small() || a === b || S.q || document.body.classList.contains('drawer')) return into(v); document.documentElement.dataset.way = (b > a) === (document.dir !== 'rtl') ? 'on' : 'back'; morph('tab', null, () => into(v)).catch(console.error); }
function into(v) { if (S.view.type === 'hisab') Hsb.leavePage(); S.pageEl = v.type === 'hisab' ? Hsb.page(v.key) : null; S.view = v; if (v.type === 'settings') setsPage(); if (v.type === 'quran') Tila.peek(); S.q = ''; S.limit = 80; enter(); $('pane').classList.remove('seek'); document.body.classList.remove('drawer'); draw(); $('list').scrollTop = 0; }
const books = () => {
  const m = new Map();
  for (const n of live()) if (!n.enc) for (const c of n.cites || []) { if (!c.book) continue; const k = fold(c.book).out.trim(); const b = m.get(k) || m.set(k, { key: k, book: c.book, author: '', ids: new Set() }).get(k); b.author ||= c.author; b.ids.add(n.id); }
  const used = new Set(); // পাশাপাশি কিতাবের মলাটের রং যেন এক না হয়
  for (const b of [...m.values()].sort((a, b) => a.key < b.key ? -1 : 1)) { let i = hash(b.key) % HIDE.length; if (used.size < HIDE.length) while (used.has(i)) i = (i + 1) % HIDE.length; used.add(i); b.hide = i; }
  const quran = b => /(কুর|কোর)আন|قر[اآ]ن|qur.?an|koran/i.test(b.book) && !/তাফ|তফ|تفسير|tafs/i.test(b.book) ? 1 : 0; // কুরআন সবসময় তাকের প্রথমে
  return [...m.values()].sort((a, b) => quran(b) - quran(a) || b.ids.size - a.ids.size);
};
const shutSide = () => document.body.classList.remove('drawer');
// ফোনের মেনুর নিচে সাম্প্রতিক ছয়টি নোট
const recent = ns => { const L = ns.filter(n => !n.enc && (n.title || n.text)).sort((a, b) => b.updated - a.updated).slice(0, 6); return L.length ? h('div', { class: 'drec' }, h('div', { class: 'navh' }, h('h2', {}, t('recent'))), L.map(n => { const x = n.title || n.text.replace(/\s+/g, ' ').trim().slice(0, 60); const k = Nos.no(n.id); return h('button', { type: 'button', class: 'nav', onclick: () => { shutSide(); openNote(n.id); } }, k ? h('em', { 'aria-label': nno(n) }, num(k).replace(/[,٬]/g, '')) : null, h('span', { dir: 'auto' }, x)); })) : null; };
// ফোনে খোঁজার ঘর: উপরের সারির জায়গাতেই খোলে, আলাদা জায়গা নেয় না
function seek(on) { const c = $('pane').classList, q = $('q'); c.toggle('seek', on); if (on) q.focus(); else { q.blur(); if (S.q) { S.q = q.value = ''; S.limit = 80; drawList(); } } }
function drawSide() {
  const ns = live(), v = S.view, tags = new Map();
  for (const n of ns) for (const x of n.tags) tags.set(x, (tags.get(x) || 0) + 1);
  const item = (type, ic, label, count, key) => h('button', { type: 'button', class: 'nav', 'aria-current': v.type === type && v.key === key ? 'page' : null, onclick: () => go({ type, key }) }, h('i', { class: 'tile t-' + type }, icon(ic)), h('span', { dir: 'auto' }, label), count ? h('b', {}, num(count)) : null);
  $('who').replaceChildren(framed() ? '' : A.badge()); const at = ORDER[v.type] ?? 0; $('dock').dataset.at = at; $('dock').querySelectorAll('button').forEach(b => b.dataset.k === String(at) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('pane').dataset.view = v.type; // হিসাবের পাতায় নোট খোঁজার চিহ্ন থাকে না, সেখানে নিজের খোঁজার ঘর আছে
  $('side').replaceChildren(
    h('div', { class: 'brand' }, h('span', { class: 'mark' }, icon('logo')), h('strong', {}, t('app'), h('small', {}, t('tagline'))), btn('x', t('close'), () => document.body.classList.remove('drawer'), { class: 'ib only-drawer' })),
    h('nav', {}, Salat.strip('nside'),
      h('button', { type: 'button', class: 'nav dro', onclick: () => { shutSide(); newNote(); } }, h('i', { class: 'tile' }, icon('plus')), h('span', {}, t('newNote'))), h('button', { type: 'button', class: 'nav dro', onclick: () => { shutSide(); seek(true); } }, h('i', { class: 'tile' }, icon('search')), h('span', {}, t('seek'))),
      item('all', 'notebook', t('all'), ns.length), item('pinned', 'pin', t('pinned'), ns.filter(n => n.pin).length), item('kitab', 'book', t('kitab'), books().length),
      item('quran', 'mushaf', t('quran')), h('button', { type: 'button', class: 'nav', onclick: () => zkOpen() }, h('i', { class: 'tile t-tpl' }, icon('sunrise')), h('span', {}, t('zkr'))),
      item('secret', S.key ? 'unlock' : 'lock', t('secret'), ns.filter(n => n.enc).length), h('button', { type: 'button', class: 'nav n-vault', onclick: () => { shutSide(); Vlt.open(); } }, h('i', { class: 'tile t-tpl' }, icon('shield')), h('span', {}, t('vlt'))), h('button', { type: 'button', class: 'nav', onclick: () => { document.body.classList.remove('drawer'); templates(); } }, h('i', { class: 'tile t-tpl' }, icon('tpl')), h('span', {}, t('tpls'))), h('button', { type: 'button', class: 'nav', onclick: () => { shutSide(); Hsb.open(); } }, h('i', { class: 'tile t-tpl' }, icon('wallet')), h('span', {}, t('hsN'))), h('button', { type: 'button', class: 'nav', onclick: () => { shutSide(); Pk.open(); } }, h('i', { class: 'tile t-tpl' }, icon('handshake')), h('span', {}, t('pkN')), Pk.waiting() ? h('b', { class: 'pkdot' }, num(Pk.waiting())) : null), item('trash', 'trash', t('trash'), [...S.notes.values()].filter(n => n.deleted).length), h('button', { type: 'button', class: 'nav' + (Kh.fresh() ? ' news' : ''), onclick: () => { shutSide(); Kh.open(); } }, h('i', { class: 'tile t-set' }, icon('bell')), h('span', {}, t('bell'))),
      h('div', { class: 'navh' }, h('h2', {}, t('folders')), btn('folderplus', t('newFolder'), () => editFolder())),
      S.folders.map(f => h('div', { class: 'navrow' }, item('folder', 'folder', f.name, ns.filter(n => n.folder === f.id).length, f.id), btn('dots', t('more') + ': ' + f.name, e => menu(e.currentTarget, [{ icon: 'pencil', label: t('rename'), do: () => editFolder(f) }, { icon: 'trash', label: t('delFolder'), danger: true, do: () => dropFolder(f) }])))),
      tags.size ? h('div', { class: 'navh' }, h('h2', {}, t('tags'))) : null,
      [...tags].sort((a, b) => b[1] - a[1]).map(([x, c]) => item('tag', 'hash', x, c, x)), recent(ns), h('span', { id: 'inst' })),
    framed() ? '' : A.row(), h('button', { type: 'button', class: 'nav setb', onclick: settings }, h('i', { class: 'tile t-set' }, icon('settings')), h('span', {}, t('settings')))); drawInst();
}
async function editFolder(f, then) {
  const v = await form(f ? t('rename') : t('newFolder'), { fields: [{ k: 'name', label: t('folderName'), value: f?.name || '', required: true, maxlength: 60 }] });
  if (!v?.name) return;
  const o = f ? { ...f, name: v.name } : { id: db.uid(), name: v.name, order: Date.now() };
  o.rev = (f?.rev || 0) + 1;
  try { await db.put('folders', o); } catch (e) { return fail(e); }
  S.folders = f ? S.folders.map(x => x.id === f.id ? o : x) : [...S.folders, o]; tell({ all: 1 }); draw(); meta(); then?.(o);
}
async function dropFolder(f) {
  if (!await ask(t('delFolder'), t('delFolderQ'), t('del'))) return;
  for (const n of S.notes.values()) if (n.folder === f.id) await patch(n.id, { folder: null });
  await db.delFolder(f.id); S.folders = S.folders.filter(x => x !== f); tell({ all: 1 });
  if (S.view.key === f.id) S.view = { type: 'all' }; draw(); meta();
}

/* ---------- তালিকা ---------- */
function picked() {
  const { type, key } = S.view;
  if (type === 'trash') return [...S.notes.values()].filter(n => n.deleted).sort((a, b) => b.deleted - a.deleted);
  let l = live();
  if (type === 'pinned') l = l.filter(n => n.pin); if (type === 'secret') l = l.filter(n => n.enc);
  if (type === 'folder') l = l.filter(n => n.folder === key); if (type === 'tag') l = l.filter(n => n.tags.includes(key));
  if (type === 'book') l = l.filter(n => !n.enc && n.cites?.some(c => fold(c.book).out.trim() === key));
  return l.sort((a, b) => b.pin - a.pin || b.updated - a.updated);
}
const viewName = () => { const { type, key } = S.view; return type === 'folder' ? S.folders.find(f => f.id === key)?.name || '' : type === 'tag' ? '#' + key : type === 'book' ? books().find(b => b.key === key)?.book || '' : t(type === 'hisab' ? 'hsN' : type); };
const lit = parts => parts.map(([s, on]) => on ? h('mark', {}, s) : s);
// তালিকার সারাংশ: হিসাব বা ছকের নোটে শুধু ভরা লাইনগুলো ("kinder 3*5=15"); "পণ্য", "বাকি=" এমন খালি ঘরের নাম বাদ
function gist(P) {
  const forms = P.filter(x => /[:=：]\s*$/.test(x)).length; if (forms < 2) return P; const many = new Map(); for (const x of P) many.set(x, (many.get(x) || 0) + 1);
  const out = P.filter(x => !/[:=：]\s*$/.test(x) && many.get(x) < 2 && (/[\d০-৯٠-٩]/.test(x) || /[:=]\s*\S/.test(x) || x.split(' ').length > 3)); out.sum = true; return out;
}
function row(n, hits) {
  const v = view(n), title = v.title || (v.shut ? t('privNote') : ''), text = n.enc ? '' : n.text.replace(/\s+/g, ' ').trim();
  const thumb = !n.enc && n.assets?.[0]; let im = null;
  if (thumb) { im = h('img', { alt: '', class: 'thumb' }); assetUrl('asset:' + thumb).then(u => { if (u) im.src = u; else im.remove(); }); }
  const inBody = hits && fold(text).out && hits.some(x => fold(text).out.includes(x));
  // আরবি আর বাংলা এক সারিতে মিশলে দিক উল্টে যায়, তাই কার্ডে পরপর এক দিকের অনুচ্ছেদই নেওয়া হয়
  const paras = n.enc ? [] : gist(n.text.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean)), run = i => { const d = dirOf(paras[i] || ''); let j = i; while (j < paras.length && dirOf(paras[j]) === d) j++; return [paras.slice(i, j).join(paras.sum ? '\u2003' : ' '), j]; };
  const [head, next] = run(0), [tail] = run(next), line = title || (text ? cut(head, inBody ? 70 : 230) : nno(n) || t('untitled')), rest = cut(title ? head : tail, title ? 170 : 110), long = !title && line.replace(/\p{M}/gu, '').length > 92;
  const qh = x => /[\u0671\u06d6-\u06ed]/.test(x) ? ' qh' : '', plainN = x => qh(x) ? x.replace(/[﴿﴾]/g, '') : x; // হাফস হরফে নম্বর নিজেই গোল চিহ্ন, তাই বন্ধনী বাদ
  const no = Nos.no(n.id);
  return h('button', { type: 'button', class: 'row k' + tint(n) + (no ? ' hasno' : '') + (n.color ? ' own' : ''), 'data-id': n.id, 'aria-current': S.cur === n.id ? 'true' : null, onclick: e => openNote(n.id, { from: e.currentTarget }) },
    no ? h('span', { class: 'rno' }, h('small', {}, t('nn')), ' ', h('b', {}, num(no).replace(/[,٬]/g, ''))) : null, h('span', { class: 'rt' + qh(line), dir: dirOf(line) || null }, n.color ? h('i', { class: 'nuqta c' + n.color }) : null, h('strong', { class: !title && text ? 'as' + (long ? ' long' : '') : null }, hits ? lit(mark(line, hits)) : plainN(line))),
    h('span', { class: 'rx' + qh(hits && inBody ? text : rest), dir: dirOf(hits && inBody ? text : rest) || null }, hits && inBody ? lit(mark(text, hits, 40)) : plainN(rest)), im,
    h('span', { class: 'rm' }, n.pin ? icon('pin') : null, n.enc ? icon('lock') : null, h('time', {}, when(n.deleted || n.updated)), n.cites?.[0]?.book && !n.enc ? h('span', { class: 'bkm' }, icon('book'), h('span', { dir: 'auto' }, n.cites[0].book)) : null, n.tags.slice(0, 2).map(x => h('span', { dir: 'auto' }, '#' + x))));
}
// রং বাছা না থাকলে প্রতিটি নোট নিজের একটি হালকা রং পায় (id থেকে, তাই সব ডিভাইসে একই)
const tint = n => n.color || hash(n.id) % (COLORS - 1) + 1;
const dots = () => h('div', { class: 'nuqtas' }, [1, 2, 3].map(() => h('i', { class: 'nuqta' })));
// তালিকা সময় ধরে ভাগ করা: পিন করা, আজ, গতকাল, এই সপ্তাহ, তারপর মাস
function grouped(l, type) {
  const out = []; let last = null;
  for (const n of l) { const g = n.pin && type !== 'trash' ? t('pinned') : period(n.deleted || n.updated); if (g !== last && !(type === 'pinned')) out.push(h('div', { class: 'grp' }, g)); last = g; out.push(row(n)); }
  return out;
}
// ফোনের শুরুর পাতা: মুসহাফ, এক চাপে নতুন নোট, আর ফোল্ডার-ট্যাগের সারি (বড় পর্দায় এগুলো ডান পাশে ও মেনুতে আছে)
function phoneTop() {
  const q = (k, ic, l) => h('button', { type: 'button', class: 'mq q-' + k, onclick: () => quick(k) }, h('i', {}, icon(ic)), h('span', {}, t(l)));
  return h('div', { class: 'mtop' }, Tila.resume(), zkCard(),
    h('div', { class: 'mqs', role: 'group', 'aria-label': t('quick') }, q('ayah', 'book', 'sAyah'), q('tpl', 'tpl', 'tpls'), q('list', 'check', 'qList'), q('file', 'scan', 'sFile'), q('kitab', 'quoteBook', 'kitab'), h('button', { type: 'button', class: 'mq q-vault', onclick: Vlt.open }, h('i', {}, icon('shield')), h('span', {}, t('vlt')))));
}
// যিক্‌র (zikr.js): আলাদা টুকরো, শুরুতে চুপচাপ আসে। শুরুর পাতায় কার্ড শুধু ফজর-দুপুর আর আসর-রাতে, পড়া শেষ হলে চলে যায়
let Zk = null; const zkLoad = () => import('./zikr.js').then(z => { if (!Zk) { Zk = z; z.setRemind(zkBell); } return z; });
const zkOpen = k => { shutSide(); zkLoad().then(z => { z.open({ done: redraw, go: k && [k] }); }).catch(fail); };
function zkCard(always) { const b = Zk?.brief(); if (!always && (!b || b.n === b.of)) return null; const now = b && b.n < b.of; return h('button', { type: 'button', class: 'zkc' + (now && b.k === 'e' ? ' e' : ''), onclick: () => zkOpen(now ? b.k : null) }, h('i', { 'aria-hidden': 'true' }), h('span', {}, h('strong', {}, now ? t(b.k === 'm' ? 'zkM' : 'zkE') : t('zkA')), h('small', {}, now ? (b.n ? t('zkOf').replace('#', num(b.of)).replace('@', num(b.n)) : t('zkN').replace('#', num(b.of))) : t('zkSub')))); }
const zkBell = () => { if (!N.app) return null; const f = on => { sw.setAttribute('aria-checked', String(on)); sw.textContent = on ? 'চালু আছে, বন্ধ করুন' : 'চালু করুন'; }, box = document.createElement('div'), sw = document.createElement('button'), T = document.createElement('h3'), W = document.createElement('p'); box.className = 'set'; sw.className = 'pill'; sw.type = 'button'; sw.setAttribute('role', 'switch'); T.textContent = 'মনে করিয়ে দিন'; W.textContent = 'ফজর ও আসরের ২০ মিনিট পরে নোটিফিকেশন আসবে।'; f(Salat.zikrOn()); sw.onclick = async () => f(await Salat.zikrTurn(!Salat.zikrOn())); box.append(T, W, sw); return box; };
let chipAt = 0;
function chips() {
  const m = new Map(), v = S.view; for (const n of live()) for (const x of n.tags) m.set(x, (m.get(x) || 0) + 1);
  if (!S.folders.length && !m.size) return null;
  const c = (type, label, key, ic) => h('button', { type: 'button', class: 'pill', 'aria-pressed': String(v.type === type && v.key === key), onclick: () => go({ type, key }) }, ic && icon(ic), h('span', { dir: 'auto' }, label));
  const box = h('div', { class: 'pills', role: 'group', 'aria-label': t('folders'), onscroll: e => { chipAt = e.target.scrollLeft; } }, c('all', t('all')), S.folders.map(f => c('folder', f.name, f.id, 'folder')), [...m].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([x]) => c('tag', '#' + x, x)));
  requestAnimationFrame(() => { box.scrollLeft = chipAt; }); return box;
}
function drawList() {
  const box = $('list'), { type } = S.view, q = S.q.trim();
  $('ltitle').textContent = q && type !== 'quran' ? t('search') : small() && type === 'all' ? t('app') : viewName(); $('ltitle').dir = 'auto'; $('q').placeholder = t(type === 'quran' ? 'qSearch' : 'search');
  if (!q && S.pageEl && box.children.length === 1 && box.firstChild === S.pageEl) return; // হিসাব ও সেটিংস নিজেরাই নিজেকে আঁকে; মাঝে তালিকা এলে লেখার ঘর ছুটে যেত
  const out = [], age = performance.now() - came; box.classList.toggle('enter', !q && age < 900); box.style.setProperty('--el', -Math.round(age) + 'ms');
  if (!q && small()) { if (type === 'all') out.push(phoneTop()); if (['all', 'folder', 'tag'].includes(type)) { const c = chips(); if (c) out.push(c); } }
  if (!q && type === 'all') { const k = Kh.card(), g = A.nag(), pk = Pk.card(), up = upCard(); if (up) out.push(up); if (pk) out.push(pk); const hs = Hsb.card(); if (hs) out.push(hs); if (k) out.push(k); if (g) out.push(g); }
  if (!q && type === 'all' && !Y.account() && live().length > 1 && Date.now() - (S.lastBackup || S.firstRun) > 7 * DAY) out.push(h('div', { class: 'nag' }, h('span', {}, t('nag')), h('button', { type: 'button', onclick: backup }, t('backGet'))));
  if (type === 'quran') {
    if (!q && Zk) out.push(zkCard(true)); out.push(...Sura.panel(q, () => { if (S.view.type === 'quran') drawList(); }, () => { enter(); drawList(); $('list').scrollTop = 0; })); S.more = false;
  } else if (q) {
    const r = search(live(), q), k = Nos.asked(q), one = k && live().find(n => Nos.no(n.id) === k); if (one) { const i = r.findIndex(x => x.note === one); r.unshift(i < 0 ? { note: one, hits: [] } : r.splice(i, 1)[0]); }
    if (!r.length) out.push(h('p', { class: 'none' }, t('noHit'))); out.push(...r.slice(0, S.limit).map(x => row(x.note, x.hits)));
    S.more = r.length > S.limit;
  } else if (type === 'hisab' || type === 'settings') { S.more = false; if (S.pageEl) out.push(S.pageEl);
  } else if (type === 'kitab') {
    const b = books(); S.more = false;
    out.push(...(b.length ? b.map(x => cover(x, num(x.ids.size), () => go({ type: 'book', key: x.key }), 'row')) : [h('p', { class: 'none' }, t('emptyKitab'))]));
  } else if (type === 'secret' && !S.key && live().some(n => n.enc)) {
    out.push(h('div', { class: 'none' }, h('p', {}, t('lockedList')), h('button', { type: 'button', class: 'main', onclick: async () => { if (await needKey()) draw(); } }, t('unlock')))); S.more = false;
  } else {
    const l = picked(); S.more = l.length > S.limit;
    if (type === 'trash' && l.length) out.push(h('div', { class: 'nag' }, h('span', {}, t('emptyTrash').split('। ').pop().split('. ').pop()), h('button', { type: 'button', onclick: emptyTrash }, t('emptyT'))));
    if (type === 'secret' && S.key) out.push(h('div', { class: 'nag' }, h('span', {}, t('unlock')), h('button', { type: 'button', onclick: lockVault }, t('lock'))));
    out.push(...(l.length ? grouped(l.slice(0, S.limit), type) : [h('div', { class: 'none' }, dots(), h('p', {}, t(type === 'trash' ? 'emptyTrash' : 'empty')))]));
  }
  const at = box.scrollTop; box.replaceChildren(...out); box.scrollTop = at;
}
const draw = () => { drawSide(); drawList(); if (!S.cur && !S.ed) blankPage(); const s = $('q'); if (s && s.value !== S.q) s.value = S.q; };

/* ---------- নোট খোলা ও বন্ধ ---------- */
let opening = 0;
async function leave() {
  Tila.rest();
  await commit(); const id = S.cur, n = S.notes.get(id);
  S.ed?.destroy(); S.ed = null; S.cur = null; S.dirty = false;
  if (n && !n.enc && !n.deleted && !n.title && !n.text.trim() && !n.assets.length && (n.doc.content?.length || 0) <= 1 && !(await db.byNote('versions', id)).length) { await db.purge(id); S.notes.delete(id); Y.schedule(); }
}
async function openNote(id, { fresh, stay, from } = {}) {
  const turn = ++opening; let n = S.notes.get(id); if (!n) return;
  if (n.enc && !await needKey()) return;
  if (S.cur !== id || stay) await leave();
  if (turn !== opening) return;
  n = S.notes.get(id); if (!n) return;
  S.cur = id; const v = view(n), ro = !!n.deleted;
  if (stay || Reader.isOpen()) from = null; else from = inside(small() ? from || (fresh ? $('new') : null) : from?.matches('.card') ? from : null); // বড় পর্দায় তালিকা পাশেই থাকে, তাই শুধু শুরুর পাতার কার্ড থেকে
  await morph('open', from, () => { if (turn !== opening) return;
  $('page').className = (stay || from ? '' : 'turn ') + 'k' + (n.color || 0);
  $('page').replaceChildren(bar(n), h('div', { class: 'scroll', id: 'scroll' },
    h('div', { class: 'sheet leaf k' + (n.color || 0) + ' p' + (n.paper || 0), id: 'leaf' }, h('div', { class: 'main-col' },
      h('textarea', { id: 'title', rows: 1, dir: 'auto', placeholder: t('title'), 'aria-label': t('title'), readOnly: ro, oninput: e => { const x = e.target, nl = x.value.includes('\n'); if (nl) x.value = x.value.replace(/\s*\n+\s*/g, ' ').trimEnd(); grow(x); touch(); if (nl && !/Paste|Drop/.test(e.inputType)) down(); }, onbeforeinput: conjunct, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); down(); } } }),
      h('div', { id: 'meta', class: 'meta' }), T.card(n), h('div', { id: 'prose' }), ro ? null : starters()), h('aside', { id: 'hashiya', 'aria-label': t('sources') }))), ro ? '' : tools());
  $('title').value = v.title || '';
  S.ed = makeEditor({ el: $('prose'), doc: v.doc, editable: !ro, placeholder: t('writeHere'), say: (k, a) => t({ used: 'calcUsed', skipped: 'calcSkip', fix: 'calcFix' }[k]).replace('#', typeof a === 'number' ? num(a) : a), onSlash: c => insertMenu({ getBoundingClientRect: () => ({ left: c.left, right: c.left + 230, top: c.top, bottom: c.bottom }), focus: () => S.ed?.view.focus() }), onChange: () => { touch(); hashiya(); }, onSelect: syncTools, onFiles: addImages, onCite: ro ? () => {} : citeForm }); Tila.listen(S.ed.view);
  document.body.classList.add('reading'); grow($('title')); meta(); hashiya(); syncTools(); status('saved'); freshen(); drawList();
  }, () => small() ? $('page') : $('leaf')); if (turn !== opening) return;
  if (innerWidth < 760 && !history.state?.note) try { history.pushState({ note: 1 }, ''); } catch {}
  if (fresh) $('title').focus();
}
// কার্ডগুলো কলামে সাজানো: যে কলাম সবচেয়ে খাটো, পরের কার্ড সেখানে। নিচে নামলে আরও আসে
function layWall(box, wall, list, name, flat, first) {
  let cols = [], tall = [], done = 0, want = first;
  const paper = n => { const x = n.title || '', y = flat(n), im = n.assets?.[0]; let pic = null;
    if (im) { pic = h('img', { class: 'wpic', alt: '', loading: 'lazy' }); assetUrl('asset:' + im).then(u => { if (u) pic.src = u; else pic.remove(); }); }
    return h('button', { type: 'button', class: 'card k' + tint(n) + (n.color ? ' own' : ''), 'data-id': n.id, onclick: e => openNote(n.id, { from: e.currentTarget }) }, pic, x ? h('strong', { dir: dirOf(x) }, cut(x, 160)) : null, y ? h('span', { class: 'cx' + (x ? '' : ' big1'), dir: dirOf(y) }, cut(y, x ? 260 : 200)) : null, h('span', { class: 'rm' }, nno(n) ? h('b', {}, nno(n)) : null, n.pin ? icon('pin') : null, h('time', {}, when(n.updated)), n.cites?.[0]?.book ? h('span', { class: 'bkm' }, icon('book'), h('span', { dir: 'auto' }, n.cites[0].book)) : null, n.tags.slice(0, 1).map(z => h('span', { dir: 'auto' }, '#' + z)))); };
  const guess = n => 74 + Math.ceil((n.title || '').length / 22) * 30 + Math.min(7, Math.ceil(Math.min(260, n.text.length) / 30)) * 25 + (n.assets?.length ? 170 : 0);
  const add = () => { for (; done < Math.min(want, list.length); done++) { const i = tall.indexOf(Math.min(...tall)); cols[i].append(paper(list[done])); tall[i] += guess(list[done]); } };
  const lay = () => { const w = wall.clientWidth || 800, n = Math.max(1, Math.min(4, Math.floor((w + 16) / 236))); if (n === cols.length) return; cols = Array.from({ length: n }, () => h('div', { class: 'wcol' })); tall = cols.map(() => 0); done = 0; wall.replaceChildren(...cols); add(); };
  new ResizeObserver(lay).observe(wall); setTimeout(lay);
  box.addEventListener('scroll', () => { if (done < list.length && box.scrollTop + box.clientHeight > box.scrollHeight - 900) { want = done + 40; add(); } }, { passive: true });
}
async function closeNote(fromPop) {
  if (!fromPop && history.state?.note) return history.back();
  const id = S.cur, n = S.notes.get(id); await leave(); homeSeen = false;
  await morph('shut', small() && !Reader.isOpen() ? $('page') : null, () => { document.body.classList.remove('reading', 'focus'); draw(); if (n && small()) rowOf(id)?.scrollIntoView({ block: 'nearest' }); }, () => small() ? rowOf(id) : null);
}
// শুরুর পাতা (বড় পর্দায়): শেষ লেখা, কিতাবের তাক, পিন ও সাম্প্রতিক নোট
let homeSeen = false;
function blankPage() {
  if (innerWidth < 760) return $('page').replaceChildren();
  const ns = live().filter(n => !n.enc).sort((a, b) => b.updated - a.updated), last = ns.find(n => n.id !== 'welcome') || ns[0], bs = books().slice(0, 12), flat = n => n.text.replace(/\s+/g, ' ').trim();
  const name = n => n.title || cut(flat(n), 60) || t('untitled'), old = $('page').querySelector('.home'), at = old?.scrollTop || 0;
  const seal = cover({ key: '', book: '' }, '').querySelector('.tj'); seal.querySelector('b').remove(); seal.append(icon(last ? 'pencil' : 'plus'));
  const q = (k, ic, l) => h('button', { type: 'button', class: 'qk q-' + k, onclick: () => quick(k) }, h('i', {}, icon(ic)), h('span', {}, t(l)));
  const wall = h('div', { class: 'wall' }), rest = ns.filter(n => n !== last || ns.length === 1).sort((a, b) => b.pin - a.pin);
  const box = h('div', { class: 'home' }, h('div', { class: 'hin' + (homeSeen ? ' calm' : '') }, h('p', { class: 'hday' }, dayName()),
    h('button', { type: 'button', class: 'unwan', onclick: () => last ? openNote(last.id) : newNote() }, h('span', { class: 'uk' }, t(last ? 'resume' : 'begin')), h('strong', { dir: last ? dirOf(name(last)) : null }, last ? name(last) : t('newNote')), h('p', { dir: last ? dirOf(flat(last)) : null }, last ? cut(flat(last), 260) : t('pick')), seal),
    h('div', { class: 'quicks', role: 'group', 'aria-label': t('quick') }, h('button', { type: 'button', class: 'qk q-mushaf', onclick: () => Tila.reopen() }, h('i', {}, icon('mushaf')), h('span', {}, t('mushaf'))), q('ayah', 'book', 'qAyah'), q('tpl', 'tpl', 'tpls'), q('list', 'check', 'qList'), q('file', 'scan', 'qFile'), q('hisab', 'wallet', 'hsN')),
    bs.length ? [h('h2', {}, t('shelf')), h('div', { class: 'shelf' }, bs.map(b => cover(b, num(b.ids.size), () => go({ type: 'book', key: b.key })))), h('div', { class: 'plank' })] : null,
    rest.length ? [h('h2', {}, t('all')), wall] : null));
  layWall(box, wall, rest, name, flat, old ? Math.max(40, Math.ceil(at / 90)) : 40);
  $('page').replaceChildren(box); box.scrollTop = at; homeSeen = true;
}
// ছক: এক চাপে সাজানো নোট
const TPL = {
  list: () => ({ type: 'doc', content: [{ type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }] }] }),
};
// টেমপ্লেট: সবসময় নতুন নোট হয়, আসলটি অক্ষত থাকে। একদম খালি নোটে দাঁড়িয়ে বাছলে সেই নোটেই বসে
const bare = () => S.cur && S.ed?.isEditable && $('page').classList.contains('fresh') && !S.notes.get(S.cur)?.enc && !S.notes.get(S.cur)?.mold;
async function useTpl(x) {
  if (!bare()) { if (S.view.type === 'secret') S.view = { type: 'all' }; await newNote(); } if (!S.ed) return; const id = S.cur;
  $('title').value = x.own && x.title ? T.named(x.title, 'day', S.prefs.lang) : x.title; S.ed.commands.setContent(x.doc, { emitUpdate: true }); await commit(); await patch(id, { color: x.color || 0, paper: x.paper || 0, tpl: x.tpl }); if (S.cur !== id) return;
  await openNote(id, { stay: true }); if (small()) return $('scroll').scrollTop = 0; // ফোনে আগে পুরো টেমপ্লেট দেখা যায়, কীবোর্ড ওঠে না
  let at = 1; S.ed.state.doc.descendants((n, p) => { if (at === 1 && n.isTextblock && n.type.name !== 'heading') at = p + 1 + n.content.size; return at === 1; }); S.ed.commands.setTextSelection(at); S.ed.view.focus();
}
const templates = () => T.gallery(S.prefs.lang, { mine: molds, use: useTpl, edit: id => openNote(id), drop: async id => { await patch(id, { deleted: Date.now() }); toast(t('toTrash'), t('undo'), () => patch(id, { deleted: 0 })); } });
// খালি নতুন নোটের নিচে টেমপ্লেটের পথ; লেখা শুরু করলেই সরে যায় (.fresh)
const starters = () => { const i = Math.max(0, T.LANGS.findIndex(x => x[0] === S.prefs.lang)), q = id => { const x = T.TPL.find(y => y.id === id); return h('button', { type: 'button', class: 'pill', onclick: () => useTpl(T.build(x, S.prefs.lang)) }, icon(x.ic), h('span', {}, x.name[i])); }; return h('div', { class: 'starters' }, h('p', {}, t('tplStart')), h('div', {}, ['daily', 'buy', 'bazar', 'dars'].map(q), h('button', { type: 'button', class: 'pill all', onclick: templates }, icon('tpl'), h('span', {}, t('tplAll'))))); };
async function makeMold() {
  const x = nowNote(), n = S.notes.get(S.cur), strip = d => ({ ...d, ...(d.content && { content: d.content.filter(c => c.type !== 'image').map(strip) }) }), doc = strip(x.doc); if (!doc.content?.length) doc.content = [{ type: 'paragraph' }];
  const m = { ...blank(), title: x.title || t('untitled'), doc, ...digest(doc), color: n.color, paper: n.paper || 0, tpl: n.tpl, mold: true, folder: null, tags: [] };
  try { await db.saveNote(m, 0, null); } catch (e) { return fail(e); } S.notes.set(m.id, m); tell({ note: m.id }); toast(t('tplMade'), t('tplSee'), templates, 8000);
}
async function quick(k) {
  if (k === 'tpl') return templates(); if (k === 'hisab') return Hsb.open(); if (k === 'kitab') return go({ type: 'kitab' }); await newNote(); if (!S.ed) return;
  if (k === 'ayah') return putAyah(); if (k === 'file') return putScan();
  if (TPL[k]) { S.ed.commands.setContent(TPL[k](), { emitUpdate: true }); S.ed.commands.focus('end'); }
}
async function newNote() {
  if (['trash', 'kitab', 'book', 'pinned', 'quran', 'hisab', 'settings'].includes(S.view.type)) S.view = { type: 'all' };
  const sec = S.view.type === 'secret'; if (sec && !await needKey(true)) return;
  S.q = ''; const n = blank();
  if (sec) { n.enc = await C.encrypt(S.key, { title: '', doc: n.doc }); S.dec.set(n.id, { title: '', doc: n.doc }); n.doc = null; }
  try { await db.saveNote(n, 0, null); } catch (e) { return fail(e); }
  S.notes.set(n.id, n); navigator.storage?.persist?.(); draw(); await openNote(n.id, { fresh: true }); tell({ note: n.id });
}
// শিরোনামের ঘরেও একই যুক্তাক্ষর-সমাধান (editor.js-এর Conjunct দেখুন)
const down = () => { S.ed.commands.setTextSelection(1); S.ed.view.focus(); }; // শিরোনামে Enter: লেখায় নামো (ফোনের কিবোর্ড কখনো keydown দেয় না)
function conjunct(e) {
  const el = e.target, i = el.selectionStart, x = e.data; if (e.isComposing || e.inputType !== 'insertText' || !x) return;
  const open = el.value.slice(i - 2, i) === HAS + GAP, gap = x.endsWith(HAS) && BN.test(el.value[el.selectionEnd] || ''); if (!open && !gap) return;
  e.preventDefault(); el.setRangeText(x + (gap ? GAP : ''), open ? i - 1 : i, el.selectionEnd, 'end'); grow(el); touch();
}
const grow = e => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px'; };

/* ---------- পাতার উপর ---------- */
function bar(n) {
  if (n.deleted) return h('div', { class: 'bar' }, btn('back', t('back'), () => closeNote(), { class: 'ib only-narrow flip' }), h('span', { class: 'gap' }), h('button', { type: 'button', class: 'plain', onclick: async () => { await patch(n.id, { deleted: 0 }); openNote(n.id, { stay: true }); } }, t('recover')), h('button', { type: 'button', class: 'danger', onclick: async () => { if (await ask(t('forever'), t('foreverQ'), t('forever'))) { await wipe(n.id); closeNote(); } } }, t('forever')));
  return h('div', { class: 'bar' }, btn('back', t('back'), () => closeNote(), { class: 'ib only-narrow flip' }), h('span', { id: 'status', class: 'status', role: 'status' }), h('span', { class: 'gap' }),
    btn('quoteBook', t('cite'), () => citeForm(), { class: 'ib only-wide' }), btn('mushaf', t('read'), readNote, { class: 'ib rdb' }), !lessonOf(n) && btn('download', t('save_'), saveNote, { class: 'ib savb' }), btn('share', t('share'), () => P.open(S.cur), { class: 'ib shrb' }), btn('history', t('history'), history_, { class: 'ib only-wide' }), btn('focus', t('focus'), () => { document.body.classList.toggle('focus'); setTimeout(hashiya, 250); }, { id: 'fbtn', class: 'ib only-wide' }),
    lessonOf(n) && h('button', { type: 'button', class: 'ilgo', onclick: () => Ilm.send(S.notes.get(S.cur), nowNote()) }, icon('megaphone'), h('span', {}, n.ilm === 'new' ? 'পাঠাও' : 'সংশোধন')),
    btn('dots', t('more'), e => noteMenu(e.currentTarget), { class: 'ib dotb' }), h('button', { type: 'button', class: 'donb', onclick: () => document.activeElement?.blur() }, t('done')));
}
const chief = () => ['chief', 'full'].includes(Y.account()?.me?.admin), lessonOf = n => !!n?.ilm && !n.enc && !n.deleted && chief(); // ইলমের বাক্সের খসড়া বা পাঠানো পাঠ
const rebar = () => { const n = S.notes.get(S.cur); if (n) document.querySelector('#page > .bar')?.replaceWith(bar(n)); if (n?.ilm) document.querySelector('#page .starters')?.remove(); status('saved'); };
const nowNote = () => ({ title: $('title').value.trim(), doc: S.ed.getJSON() });
function readNote() { const n = S.notes.get(S.cur); if (!n || !S.ed) return; S.ed.view.dom.blur(); $('title').blur(); Reader.open({ ...nowNote(), sub: when(n.updated), tags: n.tags }, { onSave: saveNote, onShare: () => P.open(S.cur) }); }
// "নামাও": এক জায়গায় PDF, টেক্সট, Word ও প্রিন্ট
let saving = false;
function saveNote() {
  if (!S.ed) return; if (framed()) return toast(t('noDl')); const x = nowNote(), name = x.title || digest(x.doc).text.split('\n').find(s => s.trim())?.slice(0, 40) || t('untitled');
  const give = (blob, ext) => { download(blob, name + ext); const f = new File([blob], name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ') + ext, { type: blob.type }); toast(t('saved_').replace('#', name.slice(0, 24) + ext), navigator.canShare?.({ files: [f] }) ? t('share') : null, () => navigator.share({ files: [f] }).catch(() => {}), 9000); };
  const run = f => async () => { d.close(); if (saving) return; saving = true; try { await f(); } catch (e) { console.error(e); toast(String(e.message || e)); } finally { saving = false; } };
  const one = (k, ic, l, sub, f) => h('button', { type: 'button', class: 'svb s-' + k, onclick: run(f) }, h('i', {}, icon(ic)), h('span', {}, h('strong', {}, t(l)), h('small', {}, t(sub))));
  const d = sheet(t('save_'), h('div', { class: 'svs' }, one('pdf', 'filetext', 'svPdf', 'svPdf2', async () => {
    toast(t('pdfing'), null, null, 60000); let b; try { b = await (await import('./pdf.js')).toPdf(x.title, x.doc, (i, n) => { if (n > 2) toast(`${t('pdfing')} ${num(i)}/${num(n)}`, null, null, 60000); }); } catch (e) { console.error(e); $('toasts').replaceChildren(); return toPrint(x.title, x.doc); } give(b, '.pdf'); // পুরনো ব্রাউজারে প্রিন্টের পথ
  }), one('txt', 'notebook', 'svTxt', 'svTxt2', () => give(new Blob(['\ufeff' + toText(x.title, x.doc).replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' }), '.txt')), one('doc', 'pencil', 'word', 'svDoc2', async () => give(await toDocx(x.title, x.doc), '.docx')), one('copy', 'copy', 'copy', 'svCopy2', async () => { await navigator.clipboard.writeText(toText(x.title, x.doc)); toast(t('copied')); }), one('print', 'printer', 'svPrint', 'svPrint2', () => toPrint(x.title, x.doc))));
}
function noteMenu(a) {
  const n = S.notes.get(S.cur);
  const swatch = h('div', { class: 'swatches', role: 'group', 'aria-label': t('color') }, Array.from({ length: COLORS }, (_, i) => h('button', { type: 'button', 'aria-label': t('color') + ' ' + num(i), 'aria-pressed': String(n.color === i), onclick: () => { shut(); patch(n.id, { color: i }).then(dress); } }, h('i', { class: 'nuqta c' + i }))));
  const papers = h('div', { class: 'papersel', role: 'group', 'aria-label': t('paper') }, [0, 1, 2, 3, 4].map(i => h('button', { type: 'button', class: 'p' + i, title: t('paper' + i), 'aria-label': t('paper') + ': ' + t('paper' + i), 'aria-pressed': String((n.paper || 0) === i), onclick: () => { shut(); patch(n.id, { paper: i }).then(dress); } })));
  const shut = menu(a, [swatch, papers, '-', { icon: 'pin', label: t(n.pin ? 'unpin' : 'pin'), do: () => patch(n.id, { pin: !n.pin }) }, { icon: 'folder', label: t('folder'), do: pickFolder },
    { icon: n.enc ? 'unlock' : 'lock', label: t(n.enc ? 'unSec' : 'makeSec'), do: n.enc ? makeOpen : makeSecret }, !n.enc && !n.mold && { icon: 'tpl', label: t('tplMake'), do: makeMold }, chief() && !n.enc && !n.mold && (n.ilm ? { icon: 'download', label: t('save_'), do: saveNote } : { icon: 'ilm', label: 'ইলমের বাক্সে পাঠান', do: async () => { const id = n.id; await patch(id, { ilm: 'new' }); if (S.cur === id) { rebar(); Ilm.send(S.notes.get(id), nowNote()); } } }), '-',
    ...(small() ? [{ icon: 'hash', label: t('tags'), do: () => { $('meta').classList.add('tagging'); $('tagin').focus(); } }, { icon: 'quoteBook', label: t('cite'), do: () => citeForm() }, { icon: 'history', label: t('history'), do: history_ }, '-'] : []),
    { icon: 'trash', label: t('del'), danger: true, do: async () => { const id = n.id; await patch(id, { deleted: Date.now(), pin: false }); await closeNote(); draw(); toast(t('toTrash'), t('undo'), () => patch(id, { deleted: 0 })); } }]);
}
const dress = () => { const n = S.notes.get(S.cur), l = $('leaf'); if (n && l) l.className = l.className.replace(/\bk\d\b/, 'k' + (n.color || 0)).replace(/\bp\d\b/, 'p' + (n.paper || 0)); if (n) $('page').className = 'k' + (n.color || 0) + ($('page').classList.contains('fresh') ? ' fresh' : ''); };
function pickFolder() {
  const n = S.notes.get(S.cur), set = id => { d.close(); patch(n.id, { folder: id }); };
  const d = sheet(t('folder'), h('div', { class: 'opts' }, [{ id: null, name: t('none') }, ...S.folders].map(f => h('button', { type: 'button', 'aria-pressed': String(n.folder === f.id), onclick: () => set(f.id) }, h('span', { dir: 'auto' }, f.name))), h('button', { type: 'button', class: 'new', onclick: () => { d.close(); editFolder(null, f => patch(n.id, { folder: f.id })); } }, t('newFolder'))));
}
function meta() {
  const n = S.notes.get(S.cur), box = $('meta'); if (!n || !box) return;
  if (box.contains(document.activeElement) && document.activeElement.value) return;
  const had = box.contains(document.activeElement), f = S.folders.find(x => x.id === n.folder); box.classList.toggle('has', !!(n.tags.length || f)); if (!had) box.classList.remove('tagging');
  const all = [...new Set(live().flatMap(x => x.tags))].filter(x => !n.tags.includes(x));
  const add = h('input', { id: 'tagin', placeholder: '+ ' + t('tags'), 'aria-label': t('addTag'), title: t('addTag'), list: 'alltags', dir: 'auto', maxlength: 40, readOnly: !!n.deleted, onkeydown: e => { if ((e.key === 'Enter' || e.key === ',') && !e.isComposing) { e.preventDefault(); put(); } }, onblur: () => put() });
  add.setAttribute('list', 'alltags');
  const put = () => { const x = add.value.trim().replace(/^#+/, '').replace(/,/g, '').normalize('NFC'); add.value = ''; const now = S.notes.get(n.id); if (x && now && !now.tags.includes(x)) patch(n.id, { tags: [...now.tags, x] }); };
  box.replaceChildren(...[n.color ? h('i', { class: 'nuqta c' + n.color }) : null, nno(n) && h('b', { class: 'mno' }, nno(n)), h('time', {}, when(n.updated, true)), f && h('button', { type: 'button', class: 'chip', onclick: pickFolder }, icon('folder'), h('span', { dir: 'auto' }, f.name)),
    ...n.tags.map(x => h('span', { class: 'chip' }, h('span', { dir: 'auto' }, '#' + x), !n.deleted && h('button', { type: 'button', 'aria-label': t('delTag') + ' ' + x, onclick: () => patch(n.id, { tags: S.notes.get(n.id).tags.filter(y => y !== x) }) }, icon('x')))), add, h('datalist', { id: 'alltags' }, all.map(v => h('option', { value: v })))].filter(Boolean));
  if (had) add.focus();
}

/* ---------- হাশিয়া: উৎসগুলো লেখার পাশে, পুরনো কিতাবের মতো ---------- */
let hx;
function hashiya() { cancelAnimationFrame(hx); hx = requestAnimationFrame(() => {
  const box = $('hashiya'); if (!box || !S.ed) return;
  const list = []; S.ed.state.doc.descendants((n, pos) => { if (n.type.name === 'cite') list.push([n.attrs, pos]); });
  const wide = $('page').clientWidth >= 820, sheetEl = box.parentElement; sheetEl.classList.toggle('wide', wide && list.length > 0);
  if (!list.length) return box.replaceChildren();
  const items = list.map(([c, pos], i) => h('button', { type: 'button', class: 'src', dir: dirOf(c.book) || 'ltr', onclick: () => S.notes.get(S.cur)?.deleted || citeForm(c, pos) }, h('b', {}, num(i + 1)), h('span', {}, h('strong', {}, c.book), c.author && h('span', {}, c.author), (c.vol || c.page) && h('span', {}, [c.vol && `${t('volS')} ${c.vol}`, c.page && `${t('pageS')} ${c.page}`].filter(Boolean).join(', ')), c.note && h('em', {}, c.note))));
  box.replaceChildren(h('h2', {}, t('sources')), ...items, h('button', { type: 'button', class: 'plain reflist', onclick: insertRefs }, t('refList')));
  if (!wide) return;
  const top = box.getBoundingClientRect().top; let y = 0;
  list.forEach(([, pos], i) => { const r = S.ed.view.coordsAtPos(pos), el = items[i]; y = Math.max(y, r.top - top - 4); el.style.top = y + 'px'; y += el.offsetHeight + 10; });
  box.lastChild.style.top = y + 'px'; box.style.minHeight = y + 60 + 'px';
}); }
async function citeForm(c, pos) {
  if (!S.ed?.isEditable) return; const all = live().flatMap(n => n.cites || []), uniq = k => [...new Set(all.map(x => x[k]).filter(Boolean))];
  const at = S.ed.state.selection.to;
  const v = await form(t('cite'), { fields: [{ k: 'book', label: t('book'), value: c?.book || '', list: uniq('book'), w: 'full' }, { k: 'author', label: t('author'), value: c?.author || '', list: uniq('author'), w: 'full' }, { k: 'vol', label: t('vol'), value: c?.vol || '' }, { k: 'page', label: t('page'), value: c?.page || '' }, { k: 'pub', label: t('pub'), value: c?.pub || '', list: uniq('pub'), w: 'full' }, { k: 'note', label: t('cnote'), value: c?.note || '', w: 'full' }], check: v => v.book ? '' : t('needBook'),
    extra: c && [t('del'), () => S.ed.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run()] });
  if (!v || !S.ed) return;
  if (!v.author) v.author = all.find(x => x.book === v.book && x.author)?.author || '';
  if (c) S.ed.commands.command(({ tr }) => { tr.setNodeMarkup(pos, null, v); return true; });
  else S.ed.chain().focus().insertContentAt(Math.min(at, S.ed.state.doc.content.size), [{ type: 'cite', attrs: v }, { type: 'text', text: ' ' }]).run();
}
function insertRefs() {
  const seen = new Set(), li = []; for (const c of digest(S.ed.getJSON()).cites) { const s = citeText(c); if (!seen.has(s)) { seen.add(s); li.push({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: s }] }] }); } }
  S.ed.chain().insertContentAt(S.ed.state.doc.content.size, [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: t('refs') }] }, { type: 'orderedList', content: li }]).focus('end').run();
}

/* ---------- টুলবার ---------- */
const run = f => f(S.ed.chain().focus()).run();
let TB = [];
function tools() {
  TB = [];
  const b = (ic, k, f, on, cls = 'ib') => { const e = btn(ic, t(k), () => run(f), { class: cls, onmousedown: ev => ev.preventDefault() }); TB.push([e, on]); return e; };
  const sel = h('select', { id: 'blk', 'aria-label': t('body'), onchange: e => { const l = +e.target.value; run(c => l ? c.setHeading({ level: l }) : c.setParagraph()); } }, ['body', 'h1', 'h2', 'h3'].map((k, i) => h('option', { value: String(i) }, t(k))));
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => { addImages([...e.target.files]); e.target.value = ''; } });
  const tb = (k, f) => h('button', { type: 'button', class: 'tx', onmousedown: ev => ev.preventDefault(), onclick: () => run(f) }, t(k));
  const ay = h('button', { type: 'button', class: 'ayb1', onmousedown: ev => ev.preventDefault(), onclick: () => putAyah() }, icon('book'), h('span', {}, t('qAyah0')));
  // ফোনে: নাম লেখা পাঁচটি বোতাম। সাজানোর সব চিহ্ন "সাজাও"-এর ভেতরে, বসানোর সব কিছু "বসাও"-এর ভেতরে
  const q = (k, ic, l, f) => h('button', { type: 'button', class: 'tqb q-' + k, onmousedown: ev => ev.preventDefault(), onclick: f }, icon(ic), h('span', {}, t(l)));
  const look = q('fmt', 'type', 'tqFmt', () => { const on = $('tools').classList.toggle('fmt'); look.setAttribute('aria-expanded', String(on)); }), todo = q('todo', 'check', 'tqTodo', () => run(c => c.toggleTaskList())); look.setAttribute('aria-expanded', 'false'); TB.push([todo, 'taskList']);
  const quickRow = h('div', { class: 'tq', role: 'toolbar', 'aria-label': t('tools') }, q('ins', 'plus', 'tqIns', () => insertSheet(file)), look, q('ay', 'book', 'qAyah0', () => putAyah()), todo, q('undo', 'undo', 'undo', () => run(c => c.undo())));
  return h('div', { class: 'tools', id: 'tools' }, quickRow, h('div', { class: 'trow', id: 'ttable', hidden: true }, tb('rowAdd', c => c.addRowAfter()), tb('colAdd', c => c.addColumnAfter()), tb('rowDel', c => c.deleteRow()), tb('colDel', c => c.deleteColumn()), tb('tabDel', c => c.deleteTable())),
    h('div', { class: 'trow tfull', role: 'toolbar' }, ay, btn('scan', t('scanT'), () => putScan(), { class: 'ib ins' }), sel, b('bold', 'bold', c => c.toggleBold(), 'bold'), b('highlighter', 'hl', c => c.toggleHighlight(), 'highlight'), b('check', 'check', c => c.toggleTaskList(), 'taskList'), b('list', 'bullet', c => c.toggleBulletList(), 'bulletList'), b('listordered', 'ordered', c => c.toggleOrderedList(), 'orderedList'), h('i', { class: 'sep' }),
      b('italic', 'italic', c => c.toggleItalic(), 'italic'), b('underline', 'underline', c => c.toggleUnderline(), 'underline'), b('strike', 'strike', c => c.toggleStrike(), 'strike'), b('quote', 'quote', c => c.toggleBlockquote(), 'blockquote'), h('i', { class: 'sep' }),
      btn('image', t('image'), () => file.click(), { class: 'ib ins' }), file, b('table', 'table', c => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }), null, 'ib ins'), btn('link', t('link'), linkForm, { class: 'ib ins' }), b('minus', 'hr', c => c.setHorizontalRule(), null, 'ib ins'), h('i', { class: 'sep' }), b('undo', 'undo', c => c.undo(), null, 'ib ins'), b('redo', 'redo', c => c.redo())));
}
// আয়াত বসানো ও "/" চাপলে ছোট তালিকা
function putAyah(start) { const ed = S.ed; if (!ed?.isEditable) return; const { from, to } = ed.state.selection; Ay.open(nodes => { if (S.ed !== ed) return; const $p = ed.state.doc.resolve(Math.min(from, ed.state.doc.content.size)), blank = $p.parent.isTextblock && !$p.parent.content.size && $p.depth === 1; ed.chain().focus().insertContentAt(blank ? { from: $p.before(), to: $p.after() } : $p.depth ? $p.after(1) : to, nodes).run(); hashiya(); Tila.hint(); }, start); }
function putHadis() { const ed = S.ed; if (!ed?.isEditable) return; const at = ed.state.selection.to; Hd.open(nodes => { if (S.ed !== ed) return; const $p = ed.state.doc.resolve(Math.min(at, ed.state.doc.content.size)), blank = $p.parent.isTextblock && !$p.parent.content.size && $p.depth === 1; ed.chain().focus().insertContentAt(blank ? { from: $p.before(), to: $p.after() } : $p.depth ? $p.after(1) : at, nodes).run(); hashiya(); }); }
function putScan() { const ed = S.ed; if (!ed?.isEditable) return; Scan.open((nodes, pics) => { if (S.ed !== ed) return; const { doc, selection: s } = ed.state, $p = doc.resolve(Math.min(s.from, doc.content.size)), blank = $p.depth === 1 && $p.parent.isTextblock && !$p.parent.content.size; if (nodes.length) ed.chain().focus().insertContentAt(blank ? { from: $p.before(), to: $p.after() } : $p.depth ? $p.after(1) : s.to, nodes).run(); if (pics.length) addImages(pics); }); }
function insertMenu(at) {
  const x = (ic, k, f) => ({ icon: ic, label: t(k), do: f });
  menu(at, [x('book', 'ayah', () => putAyah()), x('hadis', 'hadis', putHadis), x('quoteBook', 'cite', () => citeForm()), x('scan', 'scanT', () => putScan()), x('image', 'image', () => $('tools').querySelector('input[type=file]').click()), '-', x('check', 'check', () => run(c => c.toggleTaskList())), x('table', 'table', () => run(c => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }))), x('quote', 'quote', () => run(c => c.toggleBlockquote())), x('minus', 'hr', () => run(c => c.setHorizontalRule()))]);
}
function insertSheet(file) { // "বসাও": বড় রঙিন ঘর, নামসহ
  const it = (k, ic, l, f) => h('button', { type: 'button', class: 'mq i-' + k, onclick: () => { d.close(); f(); } }, h('i', {}, icon(ic)), h('span', {}, t(l)));
  const d = sheet(t('tqIns'), h('div', { class: 'insg' }, it('ayah', 'book', 'qAyah0', () => putAyah()), it('hadis', 'hadis', 'hdQ', putHadis), it('img', 'image', 'image', () => file.click()), it('scan', 'scan', 'insScan', () => putScan()), it('table', 'table', 'table', () => run(c => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }))), it('cite', 'quoteBook', 'cite', () => citeForm()), it('link', 'link', 'link', linkForm), it('hr', 'minus', 'hr', () => run(c => c.setHorizontalRule()))));
}
let sx;
function syncTools() { cancelAnimationFrame(sx); sx = requestAnimationFrame(() => {
  if (!S.ed || !$('tools')) return;
  for (const [e, on] of TB) if (on) e.setAttribute('aria-pressed', String(S.ed.isActive(on)));
  $('blk').value = String([1, 2, 3].find(level => S.ed.isActive('heading', { level })) || 0); $('ttable').hidden = !S.ed.isActive('table');
}); }
async function linkForm() {
  const cur = S.ed.getAttributes('link').href || '', { from, to, empty } = S.ed.state.selection;
  const v = await form(t('link'), { fields: [{ k: 'url', label: t('url'), value: cur, inputmode: 'url', dir: 'ltr', placeholder: 'https://' }] }); if (!v) return;
  if (!v.url) return run(c => c.extendMarkRange('link').unsetLink());
  const href = /^(https?:|mailto:|tel:)/i.test(v.url) ? v.url : 'https://' + v.url.replace(/^[a-z]+:/i, '');
  if (empty && !cur) run(c => c.insertContentAt(from, { type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })); else run(c => c.setTextSelection({ from, to }).extendMarkRange('link').setLink({ href }));
}
function addImages(files) {
  files = files.filter(f => f.type.startsWith('image/')); if (!files.length || !S.ed?.isEditable) return false;
  const id = S.cur, ed = S.ed;
  (async () => { for (const f of files) try {
    const blob = await shrink(f); let src;
    if (S.notes.get(id)?.enc) src = 'data:' + blob.type + ';base64,' + C.b64(await blob.arrayBuffer());
    else { const a = { id: db.uid(), note: id, blob }; try { await db.put('assets', a); } catch (e) { return fail(e); } src = 'asset:' + a.id; }
    if (S.ed === ed) ed.chain().focus().setImage({ src }).createParagraphNear().run();
  } catch (e) { console.error(e); toast(t('badImg')); } })();
  return true;
}

/* ---------- আগের ভার্সন ---------- */
async function history_() {
  await commit(); const id = S.cur, n = S.notes.get(id), vs = (await db.byNote('versions', id)).sort((a, b) => b.at - a.at);
  if (!vs.length) return sheet(t('history'), h('p', { class: 'none' }, t('noHist')));
  const prev = h('div', { class: 'vprev', tabindex: '0' }), list = h('div', { class: 'vlist' }), go = h('button', { type: 'button', class: 'main' }, t('restore')); let pick;
  const show = async (v, b) => { list.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); const x = v.enc ? await C.decrypt(S.key, v.enc) : v; pick = x; const r = await render(x.doc); prev.replaceChildren(h('h1', { dir: 'auto' }, x.title || t('untitled')), r); };
  vs.forEach((v, i) => { const b = h('button', { type: 'button', onclick: () => show(v, b).catch(fail) }, h('span', {}, when(v.at, true)), v.size ? h('small', {}, num(v.size) + ' ' + t('letters')) : null); list.append(b); if (!i) show(v, b).catch(fail); });
  const d = sheet(t('history'), [h('div', { class: 'vers' }, list, prev), n.deleted ? null : h('div', { class: 'acts' }, go)].filter(Boolean), { class: 'big' });
  go.onclick = async () => { if (!pick) return; d.close(); chain = chain.then(() => write(id, { title: pick.title, doc: pick.doc }, true)).catch(fail); await chain; S.dirty = false; await openNote(id, { stay: true }); toast(t('restored')); };
}

/* ---------- গোপন নোট ---------- */
let idle; const poke = () => { clearTimeout(idle); if (S.key) idle = setTimeout(lockVault, 5 * 60e3); };
async function lockVault() { if (S.cur && S.notes.get(S.cur)?.enc) { await commit(); await closeNote(); } S.key = null; S.dec.clear(); clearTimeout(idle); draw(); }
const showCode = code => new Promise(ok => { const d = sheet(t('code'), [h('p', {}, t('codeWhy')), h('p', { class: 'code', dir: 'ltr' }, code), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', onclick: () => d.close() }, t('wrote')))], { hard: true, onclose: ok }); });
const two = v => v.p.length < 8 ? t('short') : v.p !== v.p2 ? t('nomatch') : '';
async function needKey() {
  if (S.key && !S.join) return true;
  if (S.join) { // দুই ডিভাইসের আলাদা গোপন পাসওয়ার্ড এক করা
    let a, b; const ok = await form(t('joinT'), { why: t('joinWhy'), yes: t('unlock'), fields: [{ k: 'a', label: t('joinMine'), type: 'password', autocomplete: 'off', w: 'full' }, { k: 'b', label: t('joinTheirs'), type: 'password', autocomplete: 'off', w: 'full' }], check: async v => !(a = await C.openVault(S.vault, v.a)) ? t('wrongMine') : !(b = await C.openVault(S.join.vault, v.b)) ? t('wrongTheirs') : '' });
    if (!ok) return false; await commit(); await Y.join(a, b); S.key = b; S.dec.clear(); await load(); await decryptAll(); poke(); draw(); tell({ all: 1 }); return true;
  }
  if (!S.vault) {
    const v = await form(t('vaultNew'), { why: t('vaultWhy'), fields: [{ k: 'p', label: t('pass'), type: 'password', autocomplete: 'new-password', w: 'full' }, { k: 'p2', label: t('pass2'), type: 'password', autocomplete: 'new-password', w: 'full' }], check: two });
    if (!v) return false; const r = await C.createVault(v.p); await showCode(r.code); r.vault.rev = 1; await db.put('kv', r.vault, 'vault'); S.vault = r.vault; S.key = r.key; tell({ all: 1 });
  } else {
    let k = null, lost = false;
    await form(t('secret'), { yes: t('unlock'), fields: [{ k: 'p', label: t('pass'), type: 'password', autocomplete: 'current-password', w: 'full' }], check: async v => (k = await C.openVault(S.vault, v.p)) ? '' : t('wrong'), extra: [t('forgot'), () => { lost = true; }] });
    if (lost) { let r = null; await form(t('forgot'), { fields: [{ k: 'c', label: t('code'), dir: 'ltr', w: 'full' }, { k: 'p', label: t('newPass'), type: 'password', autocomplete: 'new-password', w: 'full' }, { k: 'p2', label: t('pass2'), type: 'password', autocomplete: 'new-password', w: 'full' }], check: async v => two(v) || ((r = await C.resetVault(S.vault, v.c, v.p)) ? '' : t('wrong')) }); if (r) { r.vault.rev = (S.vault.rev || 0) + 1; tell({ all: 1 }); await db.put('kv', r.vault, 'vault'); S.vault = r.vault; k = r.key; } }
    if (!k) return false; S.key = k;
  }
  await decryptAll(); poke(); drawSide(); return true;
}
async function makeSecret() {
  if (!await needKey()) return; await commit(); const id = S.cur, old = S.notes.get(id);
  try {
    const doc = await mapImages(old.doc, async s => { if (!s?.startsWith('asset:')) return s; const a = await db.get('assets', s.slice(6)); return a ? 'data:' + a.blob.type + ';base64,' + C.b64(await a.blob.arrayBuffer()) : ''; });
    const n = { ...old, title: '', doc: null, text: '', cites: [], assets: [], enc: await C.encrypt(S.key, { title: old.title, doc }) };
    await db.replaceSecret(n); S.dec.set(id, { title: old.title, doc }); S.notes.set(id, n); forget(id); try { localStorage.removeItem('qalam-draft'); } catch {}
  } catch (e) { return fail(e); }
  tell({ note: id }); await openNote(id, { stay: true }); draw(); toast(t('secNow'), null, null, 8000);
}
async function makeOpen() {
  await commit(); const id = S.cur, old = S.notes.get(id), v = S.dec.get(id);
  try {
    const n = { ...old, enc: null, title: v.title };
    n.doc = await mapImages(v.doc, async s => { const m = /^data:(image\/[a-z]+);base64,(.*)$/.exec(s || ''); if (!m) return s; const a = { id: db.uid(), note: id, blob: new Blob([C.unb64(m[2])], { type: m[1] }) }; await db.put('assets', a); return 'asset:' + a.id; });
    Object.assign(n, digest(n.doc)); await db.saveNote(n, old.rev, null); S.notes.set(id, n); S.dec.delete(id);
  } catch (e) { return fail(e); }
  tell({ note: id }); await openNote(id, { stay: true }); draw();
}

/* ---------- ট্র্যাশ ও ব্যাকআপ ---------- */
async function wipe(id) { if (S.cur === id) { S.ed?.destroy(); S.ed = null; S.cur = null; S.dirty = false; } await db.purge(id); S.notes.delete(id); S.dec.delete(id); forget(id); tell({ all: 1 }); }
async function emptyTrash() { if (!await ask(t('emptyT'), t('emptyQ'), t('forever'))) return; const l = [...S.notes.values()].filter(n => n.deleted), here = l.some(n => n.id === S.cur); for (const n of l) await wipe(n.id); if (here) await closeNote(); draw(); }
async function backup() {
  if (framed()) return toast(t('noDl')); await commit();
  try { const d = new Date(), p = x => String(x).padStart(2, '0'); download(await makeBackup(), `qalam-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`); S.lastBackup = Date.now(); await db.put('kv', S.lastBackup, 'lastBackup'); drawList(); } catch (e) { fail(e); }
}
const toNotes = () => { if (S.view.type === 'settings') into({ type: 'all' }); }; // সেটিংসের পাতা থেকে নোট এলে সেগুলোই দেখায়
function restore() { const f = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { if (!f.files[0]) return; await commit(); try { const r = await readBackup(await f.files[0].text()); const cur = S.cur; await load(); if (cur && S.notes.has(cur)) await openNote(cur, { stay: true }); toNotes(); draw(); tell({ all: 1 }); document.querySelector('dialog')?.close(); toast(`${t('backOk')} ${num(r.done)}` + (r.skipped ? `. ${t('backSkip')} ${num(r.skipped)}` : ''), null, null, 9000); } catch (e) { if (e.message === 'bad') toast(t('badBack')); else fail(e); } } }); f.click(); }

// Google Keep ও অন্য ফাইল থেকে নোট আনা
function bring() {
  const say = h('p', { class: 'sy', role: 'status' }), f = h('input', { type: 'file', multiple: true, accept: '.zip,.json,.txt,.md,application/zip,application/json,text/plain,text/markdown', hidden: true, onchange: async () => {
    const files = [...f.files]; f.value = ''; if (!files.length) return; go.disabled = true; say.textContent = t('bringRead'); await commit();
    try {
      const { importFiles } = await import('./import.js'), r = await importFiles(files, (a, b) => { say.textContent = `${num(a)} / ${num(b)}`; });
      await load(); warm(live()); tell({ all: 1 }); draw(); go.disabled = false;
      if (!r.added && !r.had) { say.textContent = t('bringNone'); return; }
      d.close(); toNotes(); toast([`${t('bringOk')} ${num(r.added)}`, r.had && `${t('bringHad')} ${num(r.had)}`, r.failed && `${t('bringBad')} ${num(r.failed)}`].filter(Boolean).join('. '), null, null, 10000);
    } catch (e) { go.disabled = false; say.textContent = ''; fail(e); }
  } }), go = h('button', { type: 'button', class: 'main', onclick: () => f.click() }, t('bringPick'));
  const d = sheet(t('bring'), [h('ol', { class: 'steps' }, [1, 2, 3].map(i => h('li', {}, i === 1 ? [h('a', { href: 'https://takeout.google.com', target: '_blank', rel: 'noopener', dir: 'ltr' }, 'takeout.google.com'), ' ', t('bring1')] : t('bring' + i)))), h('p', {}, t('bringTxt')), say, f, h('div', { class: 'acts' }, go)]);
}

// Play Store ছাড়া বসানো অ্যাপ নিজে জানে না নতুন APK এসেছে কি না, তাই দিনে একবার দেখা হয়
let newer = null; // { code, name }
async function freshApk() { if (N.info().store) return; if (typeof N.app.update === 'function') { try { const r = await fetch('/apk.json', { cache: 'no-store' }), j = r.ok && await r.json(); if (j && j.code > N.info().code && j.sha) { newer = j; draw(); } } catch {} return; } try { if (Date.now() - (+localStorage.getItem('ilm-apk') || 0) < DAY) return; const r = await fetch('/apk.json', { cache: 'no-store' }); if (!r.ok) return; localStorage.setItem('ilm-apk', Date.now()); if ((await r.json()).code > N.info().code) toast(t('newApk'), t('apkGet'), () => N.call('openUrl', location.origin + '/ilm-daftar.apk'), 30000); } catch {} }
// অ্যাপের ভেতরেই আপডেট: ফোনের কোড (Update.java) নামায়, ছাপ আর সই মেলায়, তারপর বসায়
let upEl; const upCard = () => { if (!newer) return null; if (upEl?.lang === S.prefs.lang) return upEl.el; const p = h('p', {}, t('upW')), go = h('button', { type: 'button', class: 'go', onclick: () => {
  go.disabled = true; const on = e => { if (e.detail?.k !== 'apk') return; const v = e.detail.v; if (typeof v === 'number') { p.textContent = v < 100 ? `${t('upDo')} ${num(v)}%` : t('upPut'); return; } if (v === 'wait') { p.textContent = t('upPut'); return; } removeEventListener('ilm-app', on); go.disabled = false; p.textContent = t(v === 'allow' ? 'upAllow' : 'upBad'); }; addEventListener('ilm-app', on); p.textContent = t('upDo'); N.call('update'); } }, t('upGo'));
  const el = h('div', { class: 'kcard upc' }, h('i', {}, icon('download')), h('div', {}, h('strong', {}, t('upT')), p, h('div', { class: 'kact' }, go))); upEl = { lang: S.prefs.lang, el }; return el; };
/* ---------- সেটিংস ও পিন ---------- */
function apply() {
  const p = S.prefs, r = document.documentElement; setLang(p.lang); r.dataset.size = p.size; r.dataset.look = p.look === 'roomy' ? 'roomy' : 'snug';
  const dark = p.theme === 'dark' || p.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches; r.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#14161c' : '#ffffff');
}
async function pref(k, v) { S.prefs = { ...S.prefs, [k]: v }; await db.put('kv', S.prefs, 'prefs'); apply(); if (k === 'lang') Kh.tongue(); await commit(); shell(); draw(); if (S.cur) await openNote(S.cur, { stay: true }); tell({ prefs: 1 }); }
// ইনস্টল: Chrome-এর প্রস্তাবটি অ্যাপ চালু হওয়ার আগেই আসতে পারে, তাই ফাইলের শুরুতেই ধরা হয় (নিচে)
const phoneOS = /Android/i.test(navigator.userAgent) ? 'A' : /iPhone|iPad/i.test(navigator.userAgent) ? 'I' : '';
const drawInst = () => { const e = $('inst'); if (e) e.replaceChildren(!N.app && !framed() && !matchMedia('(display-mode:standalone)').matches && !navigator.standalone && !installed && (installer || phoneOS) ? h('button', { type: 'button', class: 'instb', onclick: () => { shutSide(); install(); } }, icon('download'), h('span', {}, t('inst'))) : ''); };
const apk = () => HAS_APK && !N.app ? h('section', { class: 'apk' }, h('h3', {}, t('apkT')), h('p', {}, t('apkWhy')), h('div', { class: 'acts' }, h('a', { class: 'main', href: '/ilm-daftar.apk', download: 'ilm-daftar.apk' }, t('apkGet')))) : null; // HAS_APK বিল্ডের সময় বসে: ফাইলটি সত্যিই থাকলে তবেই বোতাম
async function install() {
  if (installer) { const x = installer; installer = null; x.prompt(); const r = await x.userChoice.catch(() => null); if (r?.outcome === 'accepted') installed = true; drawInst(); return; }
  sheet(t('install'), [phoneOS === 'A' ? apk() : null, h('ol', { class: 'steps' }, (phoneOS === 'I' ? ['instI1', 'instI2', 'instI3'] : ['instA1', 'instA2', 'instA3']).map(k => h('li', {}, t(k)))), h('p', {}, t('instWhy'))].filter(Boolean));
}
// ফোনে নিচের মেনুর পাতা, বড় পর্দায় পাশের জানালা
async function settings() {
  document.body.classList.remove('drawer'); if (small()) return S.view.type === 'settings' ? setsPage() : go({ type: 'settings' });
  let d = null; const body = await setsBody(() => d.close()); d = sheet(t('settings'), body, { class: 'side-sheet' });
}
async function setsPage() { const el = await setsBody(() => {}); if (S.view.type !== 'settings') return; S.pageEl = el; drawList(); }
async function setsBody(shut) {
  const d = { close: shut }, pin = await db.get('kv', 'pin');
  const seg = (k, opts) => h('div', { class: 'seg', role: 'group', 'aria-label': t(k === 'lang' ? 'language' : k) }, opts.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(S.prefs[k] === v), onclick: async () => { d.close(); await pref(k, v); settings(); } }, l)));
  return h('div', { class: 'sets' },
    h('section', {}, h('h3', {}, t('language')), seg('lang', Object.entries(LANGS))), h('section', {}, h('h3', {}, t('theme')), seg('theme', ['auto', 'light', 'dark'].map(x => [x, t(x)]))), small() ? h('section', {}, h('h3', {}, t('look')), seg('look', [['snug', t('snug')], ['roomy', t('roomy')]])) : null, h('section', {}, h('h3', {}, t('size')), seg('size', ['small', 'medium', 'large'].map(x => [x, t(x)]))),
    h('section', {}, h('h3', {}, t('backup')), h('p', {}, t(Y.account() ? 'backWhy2' : 'backWhy')), h('p', {}, t('last') + ' ' + (S.lastBackup ? when(S.lastBackup, true) : t('never'))), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: restore }, t('backPut')), h('button', { type: 'button', class: 'main', onclick: () => { d.close(); backup(); } }, t('backGet')))),
    h('section', {}, h('h3', {}, t('bring')), h('p', {}, t('bringWhy')), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); bring(); } }, t('bringOpen')))),
    h('section', {}, h('h3', {}, t('nmz')), h('p', {}, t(N.app ? 'nmzWhy' : 'nmzShow')), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); Salat.open(); } }, t('nmz')))),
    Kh.section(() => { d.close(); settings(); }),
    h('section', {}, h('h3', {}, t('appLock')), h('p', {}, t('lockWhy')), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); pin ? pinOff() : pinOn(); } }, t(pin ? 'offPin' : 'setPin')))),
    installer ? h('section', {}, h('button', { type: 'button', class: 'main', onclick: () => { d.close(); installer.prompt(); installer = null; } }, t('install'))) : null, phoneOS !== 'I' && !matchMedia('(display-mode:standalone)').matches ? apk() : null, h('p', { class: 'by' }, t('by')));
}
const latin = s => fold(s).out;
const pinField = (k, l) => ({ k, label: l, type: 'password', inputmode: 'numeric', autocomplete: 'off', w: 'full' });
async function pinOn() {
  const v = await form(t('setPin'), { fields: [pinField('p', t('pinL')), pinField('p2', t('pass2'))], check: v => !/^\d{4,8}$/.test(latin(v.p)) ? t('pinBad') : v.p !== v.p2 ? t('nomatch') : '' }); if (!v) return;
  // হিসাবে সময় লাগে; আগে সেরে রাখি, যাতে "লিখে রেখেছি" চেপেই অ্যাপ বন্ধ করলেও পিন সেভ থাকে
  const code = C.newCode(), kv = { pin: await C.hashPin(latin(v.p)), code: await C.hashPin(C.cleanCode(code)), fails: 0, until: 0 }; await showCode(code); await db.put('kv', kv, 'pin'); settings();
}
async function tryPin(text, isCode) {
  const p = await db.get('kv', 'pin'); if (!p) return ''; const left = Math.ceil((p.until - Date.now()) / 1000); if (left > 0) return t('wait') + ' ' + num(left);
  const w = isCode ? p.code : p.pin, good = (await C.hashPin(isCode ? C.cleanCode(text) : latin(text), w.salt)).hash === w.hash;
  p.fails = good ? 0 : p.fails + 1; p.until = !good && p.fails >= 5 ? Date.now() + Math.min(300, 15 * 2 ** (p.fails - 5)) * 1000 : 0; await db.put('kv', p, 'pin'); return good ? '' : t('wrong');
}
async function pinOff() { if (await form(t('offPin'), { yes: t('offPin'), fields: [pinField('p', t('pinL'))], check: v => tryPin(v.p) })) { await db.del('kv', 'pin'); settings(); } }
async function gate() {
  while (await db.get('kv', 'pin')) {
    let lost = false; const ok = await form(t('app'), { hard: true, yes: t('unlock'), fields: [pinField('p', t('pinL'))], check: v => tryPin(v.p), extra: [t('forgot'), () => { lost = true; }] });
    if (ok) return; if (lost && await form(t('forgot'), { fields: [{ k: 'c', label: t('code'), dir: 'ltr', w: 'full' }], yes: t('offPin'), check: v => tryPin(v.c, true) })) return db.del('kv', 'pin');
  }
}

/* ---------- সিঙ্ক থেকে আসা বদল পর্দায় বসানো ---------- */
let sideT; const redraw = () => { clearTimeout(sideT); sideT = setTimeout(draw, 60); };
async function dropCurrent() { S.ed?.destroy(); S.ed = null; S.cur = null; S.dirty = false; await closeNote(); }
const hooks = {
  flush: commit, toast: k => toast(t(k), null, null, 9000), state: () => { drawSide(); if (S.view.type === 'all') drawList(); if (Y.ready()) number().then(y => y && drawList()); }, wiped: () => location.reload(),
  async changed(c = {}) {
    tell({ all: 1, remote: 1 });
    if (c.nos) { await Nos.load(); return redraw(); }
    if (c.note && !c.all) {
      const n = await db.get('notes', c.note), was = S.notes.get(c.note); if (!n || S.cur === c.note && S.dirty) return redraw();
      if (was?.rev === n.rev) return redraw();
      S.notes.set(n.id, n); forget(n.id); S.dec.delete(n.id); if (n.enc && S.key) await decryptAll();
      if (S.cur === n.id) {
        const v = view(n); if (v.shut) await dropCurrent(); else if (!!was?.deleted !== !!n.deleted || !!was?.enc !== !!n.enc) await openNote(n.id, { stay: true });
        else { if (JSON.stringify(S.ed.getJSON()) !== JSON.stringify(v.doc)) swapDoc(S.ed, v.doc); if (document.activeElement !== $('title') || $('title').value.trim() !== v.title) $('title').value = v.title; grow($('title')); meta(); hashiya(); }
      }
      return redraw();
    }
    if (c.gone) { if (S.cur === c.gone) await dropCurrent(); S.notes.delete(c.gone); S.dec.delete(c.gone); forget(c.gone); return redraw(); }
    const keep = S.dirty ? S.notes.get(S.cur) : null; await load(); if (keep) S.notes.set(keep.id, keep); if (c.vault) { S.key = null; S.dec.clear(); if (S.notes.get(S.cur)?.enc) await dropCurrent(); } else if (S.key) await decryptAll(); redraw();
  },
};
P.setup({ flush: async () => { await commit(); await chain; }, note: id => S.notes.get(id) });
Ilm.setup({
  // পাঠ নিজের খাতায়: ছবিগুলো নোটের নিজের ভাণ্ডারে বসে
  async keep(x) {
    const n = blank(), pics = []; Object.assign(n, { title: x.t, folder: null, tags: ['ইলম'] });
    try { n.doc = await mapImages(x.doc, async s => { const m = /^data:(image\/\w+);base64,(.+)$/.exec(s || ''); if (!m) return s; const a = { id: db.uid(), note: n.id, blob: new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] }) }; pics.push(a); return 'asset:' + a.id; }); Object.assign(n, digest(n.doc)); for (const a of pics) await db.put('assets', a); await db.saveNote(n, 0, null); } catch (e) { fail(e); return false; }
    S.notes.set(n.id, n); draw(); tell({ note: n.id }); toast(t('ilKept')); return true;
  },
  // f: পাঠানো পাঠের সার্ভারের কপি; নিজের নোটটি না থাকলে (অন্য অ্যাডমিন লিখেছেন বা মোছা) সেখান থেকেই নতুন নোট হয়
  async write(id, f) {
    const had = id !== 'new' && live().find(n => n.ilm === id && !n.enc); S.view = { type: 'all' }; if (had) { draw(); return openNote(had.id); }
    await newNote(); if (!S.ed) return; const me = S.cur; if (f) { $('title').value = f.t; S.ed.commands.setContent(f.doc, { emitUpdate: true }); } await patch(me, { ilm: id }); rebar(); if (!f) $('title').focus();
  },
  async mark(note, id) { if (S.notes.get(note)) { await patch(note, { ilm: id }); if (S.cur === note) rebar(); } },
});
A.setup({ draw, flush: commit, wiped: () => location.reload(), closeAll: async () => { if (S.cur) await closeNote(); }, reset: () => { S.notes.clear(); Nos.reset(); Pk.look(); S.folders = []; S.vault = null; S.key = null; S.dec.clear(); S.join = null; draw(); } });

/* ---------- শুরু ---------- */
function dock() { // ফোনের নিচের সারি: মূল ভাগগুলো সবসময় হাতের কাছে
  const d = (k, ic, l, f) => h('button', { type: 'button', 'data-k': k, onclick: f }, icon(ic), h('span', {}, t(l)));
  return h('nav', { id: 'dock', 'aria-label': t('sections') }, h('i', { class: 'dk' }), d(0, 'notebook', 'dockAll', () => go({ type: 'all' })), d(1, 'wallet', 'hsN', () => go({ type: 'hisab' })), h('b'), d(2, 'mushaf', 'quran', () => go({ type: 'quran' })), d(3, 'settings', 'settings', () => go({ type: 'settings' })));
}
function shell() {
  $('app').replaceChildren(h('aside', { id: 'side' }), h('div', { class: 'veil', onclick: () => document.body.classList.remove('drawer') }),
    h('section', { id: 'pane' }, h('div', { class: 'top' }, h('i', { class: 'gl', 'aria-hidden': 'true' }), h('header', {}, btn('menu', t('menu'), () => document.body.classList.add('drawer'), { class: 'ib only-drawer' }), h('div', { class: 'lt' }, h('h1', { id: 'ltitle' }), Salat.strip('ntop'), h('small', {}, dayName(true))), btn('search', t('seek'), () => seek(true), { class: 'ib sbtn' }), Kh.button(), h('span', { id: 'who' }), h('button', { type: 'button', class: 'main newb', id: 'new', 'aria-label': t('newNote'), onclick: () => newNote() }, icon('plus'), h('span', {}, t('newNote')))),
      h('div', { class: 'find' }, btn('back', t('close'), () => seek(false), { class: 'ib sback flip' }), icon('search'), h('input', { id: 'q', type: 'search', dir: 'auto', placeholder: t('search'), 'aria-label': t('search'), autocomplete: 'off', oninput: e => { S.q = e.target.value; S.limit = 30; clearTimeout(S.qt); S.qt = setTimeout(drawList, 90); }, onkeydown: e => { if (e.key === 'Escape' && small()) { e.stopPropagation(); seek(false); } } }))), h('div', { id: 'list', onscroll: e => { const l = e.target; if (S.more && l.scrollTop + l.clientHeight > l.scrollHeight - 500) { S.limit += 80; drawList(); } } }), dock()),
    h('main', { id: 'page' }));
  pull($('side'), $('side'), 'x', document.dir === 'rtl' ? 1 : -1, () => { $('side').style.translate = ''; shutSide(); }); drawInst(); $('q').value = S.q; new ResizeObserver(hashiya).observe($('page'));
}
async function load() {
  await Nos.load();
  const [n, f, v, lb, fr] = [await db.all('notes'), await db.all('folders'), await db.get('kv', 'vault'), await db.get('kv', 'lastBackup'), await db.get('kv', 'firstRun')];
  S.join = await Y.joining() || null;
  S.notes = new Map(n.map(x => [x.id, x])); await number(); S.folders = f.sort((a, b) => a.order - b.order); S.vault = v || null; S.lastBackup = lb || 0; S.firstRun = fr;
}
async function seed() {
  const p = (...c) => ({ type: 'paragraph', content: c.map(x => typeof x === 'string' ? { type: 'text', text: x } : x) }), b = (text, m = 'bold') => ({ type: 'text', text, marks: [{ type: m }] }), task = (s, checked = false) => ({ type: 'taskItem', attrs: { checked }, content: [p(s)] });
  const doc = { type: 'doc', content: [p('এই পাতায় বাংলা, আরবি আর ইংরেজি একসঙ্গে লিখুন। প্রতিটি অনুচ্ছেদের দিক ও অক্ষর নিজে থেকেই ঠিক হবে।'),
    { type: 'blockquote', content: [p('رَبِّ زِدْنِي عِلْمًا', { type: 'cite', attrs: { book: 'আল-কুরআনুল কারীম', author: '', vol: '', page: '', pub: '', note: 'সূরা ত্ব-হা, আয়াত ১১৪' } })] },
    p('উপরের আয়াতাংশের পাশে ছোট নম্বরটি একটি ', b('উৎস'), '। চাপ দিলে কিতাবের নাম, খণ্ড ও পৃষ্ঠা বদলানো যায়।'), p('Search ignores harakat: type ', b('زدني', 'highlight'), ' or even a slightly wrong spelling, and this note still appears.'),
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'শুরু করার জন্য' }] }, { type: 'taskList', content: [task('এই নোটটি পড়া', true), task('নতুন নোট খুলে কিছু লেখা'), task('একটি কিতাবের উৎস যোগ করা'), task('সেটিংস থেকে প্রথম ব্যাকআপ নেওয়া')] }] };
  const n = { ...blank(), id: 'welcome', title: 'ইলম দফতরে স্বাগতম', doc, ...digest(doc), pin: true, color: 1 }; await db.saveNote(n, 0, null); await db.put('kv', Date.now(), 'firstRun');
}
async function recoverDraft() {
  let d; try { d = JSON.parse(localStorage.getItem('qalam-draft')); } catch {} if (!d) return;
  const n = S.notes.get(d.id); if (n && !n.enc && d.at > n.updated) try { digest(d.doc); await write(d.id, { title: d.title, doc: d.doc }, true); } catch (e) { console.error(e); }
  try { localStorage.removeItem('qalam-draft'); } catch {}
}
// কীবোর্ড উঠলে কিছু ব্রাউজারে innerHeight-ও কমে, তাই এই চওড়ার সবচেয়ে বড় উচ্চতার সাথে মেলানো হয়
const most = {}, tall = () => most[innerWidth] = Math.max(most[innerWidth] || 0, innerHeight);
async function boot() {
  const aya = /^\/(\d+[.:]\d+(-\d+)?|p-[\w-]{16,64}|ilm-\d{1,9})\/?$/.test(location.pathname) && location.pathname, enterBy = p => Ilm.LINK.test(p) ? Ilm.fromLink(p) : /^\/?p-/.test(p) ? Pk.fromLink(p).catch(console.error) : Tila.fromLink(p); if (aya) history.replaceState(null, '', '/' + location.search);
  tall();
  apply();
  try { await db.open(); const p = await db.get('kv', 'prefs'); if (p) S.prefs = { ...S.prefs, ...p }; else if (/^ar/.test(navigator.language)) S.prefs.lang = 'ar'; } catch (e) { console.error(e); return $('app').replaceChildren(h('p', { class: 'fatal' }, t('dbErr'))); }
  apply(); setAssetLoader(async id => await db.get('assets', id) || await Y.fetchAsset(id, [...S.notes.values()].find(n => n.assets?.includes(id))?.id)); await gate();
  if (!await db.get('kv', 'firstRun')) await seed();
  await load(); shell(); enter(); await recoverDraft();
  for (const n of [...S.notes.values()]) if (n.deleted && Date.now() - n.deleted > 30 * DAY) await wipe(n.id);
  draw(); document.body.classList.add('ready'); try { sessionStorage.removeItem('ilm-stuck'); } catch {} warm(live());
  document.addEventListener('visibilitychange', () => document.hidden && draft()); addEventListener('pagehide', draft);
  addEventListener('popstate', () => { if (Zk?.isOpen()) { Zk.pop(); return; } if (Safha.isOpen()) { Safha.close(); return; } if (Reader.isOpen()) { if (Tila.isOpen()) { if (!Tila.back()) { Tila.away(); if (!history.state?.rd) history.pushState({ rd: 1 }, ''); } } else Reader.close(); return; } if (Tila.isOpen()) { if (Tila.back()) return; Tila.away(); if (innerWidth < 760 && document.body.classList.contains('reading') && !history.state?.note) history.pushState({ note: 1 }, ''); return; } if (document.body.classList.contains('reading')) closeNote(true); });
  N.begin(() => { if (document.body.classList.contains('drawer')) { document.body.classList.remove('drawer'); return true; } if (small() && !document.body.classList.contains('reading') && $('pane')?.classList.contains('seek')) { seek(false); return true; } return false; });
  addEventListener('pointerdown', poke, true); addEventListener('keydown', poke, true);
  addEventListener('keydown', e => { const c = e.ctrlKey || e.metaKey; if (document.querySelector('dialog')) return; if (c && e.key === 's') { e.preventDefault(); commit(); } if (c && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); $('q').focus(); $('q').select(); } if (e.altKey && e.code === 'KeyN') { e.preventDefault(); newNote(); } if (e.key === 'Escape') document.body.classList.remove('focus', 'drawer'); });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', apply);
  addEventListener('ilm-hifz', () => { if (S.view.type === 'quran') drawList(); });
  addEventListener('ilm-note-ayah', async e => { const { s, v } = e.detail; if (Reader.isOpen()) Reader.close(); await newNote(); if (!S.ed) return; $('title').value = Ay.title(s, v, v); S.ed.commands.setContent({ type: 'doc', content: Ay.nodes(s, v, v, true) }, { emitUpdate: true }); await commit(); toast(t('avNoted')); });
  addEventListener('ilm-read', () => { if (S.view.type === 'quran' || small()) drawList(); }); // মুসহাফ বন্ধ হলে "যেখানে থেমেছিলেন" নতুন হয়
  visualViewport?.addEventListener('resize', () => { document.documentElement.style.setProperty('--vh', visualViewport.height + 'px'); document.body.classList.toggle('kb', visualViewport.height * visualViewport.scale < tall() * .78); });
  if (bus) bus.onmessage = async ({ data }) => { // অন্য ট্যাবে বদল হলে
    await Nos.load(); if (data.prefs) { S.prefs = { ...S.prefs, ...await db.get('kv', 'prefs') }; return apply(); }
    const had = S.notes.get(S.cur)?.rev, keep = S.dirty ? S.notes.get(S.cur) : null; await load(); if (keep) S.notes.set(keep.id, keep); if (S.key) { S.dec.clear(); await decryptAll(); }
    const n = S.notes.get(S.cur); draw(); if (S.cur && !n) { S.ed?.destroy(); S.ed = null; S.cur = null; S.dirty = false; closeNote(); } else if (n && !S.dirty && n.rev !== had && !document.hasFocus()) openNote(n.id, { stay: true });
  };
  if (!framed()) {
    const q = new URLSearchParams(location.search).get('login'), ad = new URLSearchParams(location.search).has('admin'); const bye = new URLSearchParams(location.search).has('delete-account'); if (q || ad || bye) history.replaceState(null, '', location.pathname); if (bye) setTimeout(() => A.leave(), 300);
    await Y.init(hooks); draw();
    if (N.app) { const back = () => { const c = N.call('pending'); if (c) A.fromBrowser(c); }; addEventListener('ilm-app', e => e.detail?.k === 'login' && back()); back(); freshApk(); const jump = () => { const p = typeof N.app.link === 'function' && N.call('link'); if (p === '/chalao') Tila.goOn().catch(console.error); else if (p) enterBy(p); }; addEventListener('ilm-app', e => { if (e.detail?.k === 'aya') jump(); if (e.detail?.k === 'dak') Pk.came(e.detail.v); }); jump(); }
    navigator.serviceWorker?.addEventListener('message', e => { if (/^\/(p-[\w-]{16,64}|ilm-\d{1,9})$/.test(e.data?.to)) enterBy(e.data.to); });
    if (q === 'fail') toast(t('googleFail')); if (q === 'ok') A.arrived(); if (ad) A.adminGate();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { Y.poke(); Y.wake(); } }); addEventListener('online', Y.wake); addEventListener('focus', Y.wake);
    addEventListener('pointerdown', Y.poke, true); addEventListener('keydown', Y.poke, true);
  }
  if (aya) enterBy(aya); if (new URLSearchParams(location.search).get('ilm') === '0') { history.replaceState(null, '', '/'); toast(t('ilGone')); }
  zkLoad().then(() => { if (S.view.type === 'all' || S.view.type === 'quran') drawList(); }).catch(() => {});
  if (!framed()) { Pk.setup({ ayah: p => Tila.fromLink(p) }); Hsb.setup({ page: at => { if (!small()) return false; if (S.view.type !== 'hisab' || at) { document.body.classList.remove('drawer'); into({ type: 'hisab', key: at }); } return true; } }); Pk.begin(redraw).catch(console.error); Hsb.begin(redraw).catch(console.error); }
  if (!framed()) Kh.begin(redraw, { book: id => Pk.show(id), login: () => A.signIn() }).catch(console.error);
  Salat.begin(p => fetch('/api/' + p).then(r => { if (!r.ok) throw 0; return r.json(); }));
  if (!framed()) setTimeout(() => { if (!navigator.connection?.saveData) Quran.load().then(() => Mushaf.load()).catch(() => {}); }, 8000); // আয়াতের ভাণ্ডার চুপচাপ নামিয়ে রাখা, যাতে নেট ছাড়াও চলে
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !framed()) navigator.serviceWorker.register('sw.js').then(r => {
    const swap = async w => { await commit(); navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('go'); };
    if (r.waiting && navigator.serviceWorker.controller && !S.dirty && !document.querySelector('dialog[open]')) return swap(r.waiting); // আগেরবার নামানো নতুন সংস্করণ অ্যাপ খুললেই চালু হয়
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast(t('update'), t('reload'), () => swap(w), 60000); }); });
  }).catch(console.error);
}
boot().catch(e => { console.error(e); $('app').replaceChildren(h('p', { class: 'fatal' }, t('dbErr'))); });
