// সিঙ্ক ইঞ্জিন। নিয়ম: আগে সার্ভার থেকে আনা, তারপর নিজের বদল পাঠানো।
// কোনটি পাঠানো বাকি তা আলাদা করে মনে রাখতে হয় না: নোটের rev আর শেষ সিঙ্কের lrev আলাদা হলেই বাকি।
import { merge, forget } from './hifz.js';
import * as db from './db.js';
import * as C from './crypto.js';
import * as Nos from './nombor.js';
import { cleanNote } from './export.js';
import * as Hs from './hisab-rules.js';
import { t } from './i18n.js';

export class ApiError extends Error { constructor(code, status, more) { super(code); this.code = code; this.status = status; this.more = more || {}; } }
export async function api(path, body, raw) {
  let r; try { r = await fetch('/api/' + path, raw || (body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-app': '1' }, body: JSON.stringify(body) } : {})); } catch { throw new ApiError('offline', 0); }
  if (r.ok && raw?.blob) return r.blob();
  let j; try { j = await r.json(); } catch { throw new ApiError('offline', r.status); }
  if (!r.ok) throw new ApiError(j.error || 'server', r.status, j);
  return j;
}
// H: app.js-এর সঙ্গে যোগাযোগ {flush, changed, state, wiped, toast}
let H, acct = null, st = 'out', again = false, running = null, timer, last = 0;
// gen: এখানে কিছু বদলালেই বাড়ে। clean: শেষ কোন gen পর্যন্ত সব পাঠানো হয়েছে। সমান হলে নোটগুলো পড়তেই হয় না, ব্যাটারি বাঁচে।
let gen = 1, clean = 0, news = false, fullAt = 0;
export const account = () => acct;
export const state = () => st;
export const ready = () => !acct || acct.seq > 0 && st !== 'busy' || st === 'ok'; // প্রথমবার সব নোট নামার আগে নম্বর বসালে ক্রম ভুল হতো
const set = s => { if (st !== s) { st = s; H.state(); } };
const saveAcct = () => db.put('kv', acct, 'acct');
export const init = async hooks => { H = hooks; acct = await db.get('kv', 'acct') || null; if (acct) { st = 'busy'; schedule(200); } };
export async function setMe(me) { if (acct && me) { acct.me = me; await saveAcct(); H.state(); } }
export async function begin(me) { if (acct?.id !== me.id) { acct = { id: me.id, me, seq: 0 }; } else acct.me = me; await saveAcct(); st = 'busy'; H.state(); await sync(); }
export function end() { clearTimeout(timer); acct = null; st = 'out'; H.state(); }

const kindKey = (k, id) => k + ':' + id;
const wanted = new Set(); // হাত না দেওয়া স্বাগতম নোট সার্ভারে যায় না, তবে কেউ সেটি শেয়ার করতে চাইলে যায়
export const include = id => { wanted.add(id); gen++; };
const untouched = n => n.id === 'welcome' && n.rev <= 1 && !wanted.has(n.id);
const dirty = (x, s) => !s || s.gone || s.lrev !== x.rev;
const pack = n => ({ title: n.title, doc: n.doc, enc: n.enc, folder: n.folder, tags: n.tags, color: n.color, ...(n.paper && { paper: n.paper }), ...(n.tpl && { tpl: n.tpl }), ...(n.mold && { mold: true }), ...(n.ilm && { ilm: n.ilm }), pin: n.pin, created: n.created, updated: n.updated, deleted: n.deleted });
const strip = q => { const { b, c, cu, k, m } = q, line = o => Object.fromEntries(Object.entries(o).sort(([x], [y]) => x - y)); return { b: line(b), c, cu, k, ...(m && { m: line(m) }) }; };
const alike = (a, b) => JSON.stringify({ ...pack(a), updated: 0 }) === JSON.stringify({ ...pack(b), updated: 0 });

async function applyRemote(it, redo = false) { // redo: একই সংস্করণ আবার মেলানো, যখন আগের অ্যাপ তার কিছু অংশ ফেলে দিয়েছিল
  const key = kindKey(it.kind, it.id), s = await db.get('sync', key); if (s && s.srev >= it.rev && !(redo && it.kind === 'hisab' && !it.gone && s.srev === it.rev && !s.gone)) return;
  if (it.kind === 'folder') {
    const cur = await db.get('folders', it.id), d = cur && dirty(cur, s);
    if (d) return db.put('sync', { key, srev: it.rev, lrev: -1 });
    if (it.gone) { await db.del('folders', it.id); await db.put('sync', { key, srev: it.rev, gone: 1, done: 1 }); }
    else { const f = { id: it.id, name: String(it.data.name || '').slice(0, 80), order: +it.data.order || 0, rev: (cur?.rev || 0) + 1 }; await db.put('folders', f); await db.put('sync', { key, srev: it.rev, lrev: f.rev }); }
    return H.changed();
  }
  if (it.kind === 'vault') {
    const mine = await db.get('kv', 'vault'), v = it.data?.vault; if (!v?.pw || !v?.rc) return;
    const take = async () => { await db.put('kv', { ...v, rev: (mine?.rev || 0) + 1 }, 'vault'); await db.put('sync', { key, srev: it.rev, lrev: (mine?.rev || 0) + 1 }); return H.changed({ vault: 1 }); };
    if (!mine) return take();
    if (mine.id === v.id) return s && s.lrev !== (mine.rev || 0) ? db.put('sync', { key, srev: it.rev, lrev: -1 }) : take();
    const used = (await db.all('notes')).some(n => n.enc) || (await db.all('versions')).some(x => x.enc);
    if (!used) return take();
    await db.put('kv', { vault: v, srev: it.rev }, 'join'); return H.changed({ vault: 1 }); // দুই ডিভাইসে দুই পাসওয়ার্ড: ব্যবহারকারী মেলাবেন
  }
  if (it.kind === 'quran') { // হিফজ ও খতম: দুই পাশ মিলিয়ে নেওয়া হয়, কিছু চাপা পড়ে না
    const mine = await db.get('kv', 'quran'), m = merge(mine, it.data?.quran), same = JSON.stringify(strip(m)) === JSON.stringify(strip(merge(null, it.data?.quran))), rev = (mine?.rev || 0) + 1;
    await db.put('kv', { ...m, rev }, 'quran'); await db.put('sync', { key, srev: it.rev, lrev: same ? rev : -1 }); forget(); dispatchEvent(new Event('ilm-hifz')); return;
  }
  if (it.kind === 'nos') { // নোটের নম্বর: সার্ভারেরটি থাকে, এখানকার বাড়তিগুলো তাতে যোগ হয়
    if (it.gone) return; let rev, m; await db.edit('kv', 'nos', cur => { m = Nos.merge(cur, it.data?.nos); rev = (cur?.rev || 0) + 1; return { ...m, rev }; });
    await db.put('sync', { key, srev: it.rev, lrev: Nos.same(m, it.data?.nos) ? rev : -1 }); return H.changed({ nos: 1 });
  }
  if (it.kind === 'hisab') { // হিসাবের খাতা: লেনদেন ধরে ধরে মেলে, দুই ফোনে একসাথে লিখলেও কোনোটি হারায় না
    const saw = () => dispatchEvent(new Event('ilm-hisab'));
    if (it.gone) { let d; await db.edit('kv', 'hisab', all => { const c = all?.[it.id]; d = c && dirty(c, s); if (!c || d) return; const o = { ...all }; delete o[it.id]; return o; }); await db.put('sync', d ? { key, srev: it.rev, lrev: -1 } : { key, srev: it.rev, gone: 1, done: 1 }); return saw(); }
    const got = Hs.clean(it.data?.hisab); if (!got) return; let rev, same;
    await db.edit('kv', 'hisab', all => { const c = all?.[it.id], m = Hs.merge(c, got); same = Hs.same(m, got); rev = (c?.rev || 0) + 1; return { ...all, [it.id]: { ...m, rev } }; });
    await db.put('sync', { key, srev: it.rev, lrev: same ? rev : -1 }); return saw();
  }
  if (it.kind !== 'note') return;
  await H.flush();
  const cur = await db.get('notes', it.id), expect = cur?.rev || 0, d = cur && !untouched(cur) && dirty(cur, s);
  const rev = expect + 1, ok = lrev => ({ key, srev: it.rev, lrev });
  if (it.gone) {
    if (d) return db.put('sync', ok(-1)); // এখানে নতুন লেখা আছে, তাই মোছা নয়: আবার উঠবে
    if (await db.applyNote({ id: it.id, note: null, expect, clear: true, sync: { key, srev: it.rev, gone: 1, done: 1 } })) return H.changed({ gone: it.id });
    again = true; return;
  }
  const n = { ...cleanNote({ ...it.data, id: it.id }), rev };
  let a;
  if (!d) {
    const lost = cur && !cur.enc && !n.enc && cur.text.length > 20 && n.text.length < cur.text.length / 2;
    a = { note: n, sync: ok(rev), versions: lost ? [db.versionOf(cur)] : [], clear: !!(n.enc && cur && !cur.enc) };
  } else if (alike(cur, n)) a = { note: cur, sync: ok(cur.rev) };
  else if (!!cur.enc !== !!n.enc) { // এক পাশে গোপন, অন্য পাশে খোলা: গোপনটি থাকে, খোলা লেখাটি আলাদা নোট হয়
    const open = cur.enc ? n : cur, copy = { ...open, id: db.uid(), title: (open.title || t('untitled')) + ' (2)', rev: 1 };
    a = cur.enc ? { note: cur, sync: ok(-1), extra: [copy] } : { note: n, sync: ok(rev), extra: [copy], clear: true, moveAssets: copy.id };
    H.toast('syncCopy');
  } else if (n.updated > cur.updated) { a = { note: n, sync: ok(rev), versions: [db.versionOf(cur)] }; H.toast('syncConf'); }
  else { a = { note: cur, sync: ok(-1), versions: n.updated === cur.updated ? [] : [db.versionOf(n)] }; if (n.updated !== cur.updated) H.toast('syncConf'); }
  if (await db.applyNote({ id: it.id, expect, ...a })) H.changed({ note: it.id, all: !!a.extra }); else again = true;
}

async function pull() {
  // অ্যাপ হালনাগাদের আগে অন্য ফোনে লেখা হিসাব: seq ততক্ষণে পেরিয়ে গেছে, তাই একবার শুধু হিসাবগুলো আনা (২: প্রতিষ্ঠান ও ধরন আসার পর আবার একবার, আগের অ্যাপ এ দুটি ফেলে দিয়েছিল; ৩: কাগজ আসার পর)
  for (let c = 0; acct.hs !== 3;) { const r = await api('pull?v=3&only=hisab&since=' + c); for (const it of r.items) await applyRemote(it, true); c = r.seq; if (!r.more) { acct.hs = 3; await saveAcct(); } }
  for (;;) {
    const r = await api('pull?v=3&since=' + acct.seq);
    if (r.items.length) news = true;
    for (const it of r.items) { try { await applyRemote(it); } catch (e) { if (e instanceof ApiError) throw e; console.error('sync', it.kind, it.id, e); } if (again) return; }
    if (r.seq !== acct.seq) { acct.seq = r.seq; await saveAcct(); }
    if (!r.more) return;
  }
}
async function waiting() {
  const S = new Map((await db.all('sync')).map(x => [x.key, x])), out = [], join = await db.get('kv', 'join');
  for (const f of await db.all('folders')) { const k = kindKey('folder', f.id), s = S.get(k); if (dirty({ rev: f.rev || 0 }, s)) out.push({ kind: 'folder', id: f.id, base: s?.srev || 0, lrev: f.rev || 0, data: { name: f.name, order: f.order } }); }
  const v = await db.get('kv', 'vault'), vs = S.get('vault:vault'); if (v && !join && dirty({ rev: v.rev || 0 }, vs)) out.push({ kind: 'vault', id: 'vault', base: vs?.srev || 0, lrev: v.rev || 0, data: { vault: v } });
  const q = await db.get('kv', 'quran'), qs = S.get('quran:me'); if (q && dirty({ rev: q.rev || 0 }, qs)) out.push({ kind: 'quran', id: 'me', base: qs?.srev || 0, lrev: q.rev || 0, data: { quran: strip(q) } });
  const nos = await db.get('kv', 'nos'), ns = S.get('nos:me'); if (nos && dirty({ rev: nos.rev || 0 }, ns)) out.push({ kind: 'nos', id: 'me', base: ns?.srev || 0, lrev: nos.rev || 0, data: { nos: Nos.clean(nos) } });
  for (const [id, b] of Object.entries(await db.get('kv', 'hisab') || {})) { const s = S.get(kindKey('hisab', id)); if (dirty(b, s)) out.push({ kind: 'hisab', id, base: s?.srev || 0, lrev: b.rev, data: { hisab: Hs.clean(b) } }); }
  const have = new Set();
  for (const n of await db.all('notes')) { have.add(n.id); const s = S.get(kindKey('note', n.id)); if (!untouched(n) && !(n.enc && join) && dirty(n, s)) out.push({ kind: 'note', id: n.id, base: s?.srev || 0, lrev: n.rev, data: pack(n), shots: n.assets }); }
  for (const s of S.values()) if (s.gone && !s.done) { const [kind, id] = s.key.split(/:(.*)/s); if (kind !== 'note' || !have.has(id)) out.push({ kind, id, base: s.srev, gone: 1 }); }
  return out;
}
// নোটটি হুবহু সার্ভারে পৌঁছেছে কি না; পৌঁছালে সার্ভারের rev
export async function sent(id) { const n = await db.get('notes', id), s = await db.get('sync', kindKey('note', id)); return n && s && !s.gone && s.lrev === n.rev ? s.srev : null; }
export const pending = async () => (await waiting()).length;

async function push() {
  const all = await waiting(); let full = false; if (!all.length) return false;
  for (let i = 0; i < all.length;) {
    const batch = []; let size = 0;
    while (i < all.length && batch.length < 20) { const z = JSON.stringify(all[i].data || '').length; if (batch.length && size + z > 3e6) break; size += z; batch.push(all[i++]); }
    for (const it of batch) for (const id of it.shots || []) {
      const a = await db.get('assets', id); if (!a || a.up) continue;
      try { await api(`asset/${id}?note=${it.id}`, null, { method: 'POST', headers: { 'content-type': a.blob.type, 'x-app': '1' }, body: a.blob }); const now = await db.get('assets', id); if (now) await db.put('assets', { ...now, up: 1 }); }
      catch (e) { if (e.code === 'full' || e.code === 'big') full = true; else throw e; }
    }
    const { out } = await api('push', { items: batch.map(({ kind, id, base, data, gone }) => ({ kind, id, base, data, gone })) });
    for (let k = 0; k < out.length; k++) {
      const r = out[k], it = batch[k], key = kindKey(it.kind, it.id);
      if (r.status === 'ok') {
        const missing = !it.gone && it.kind === 'note' && !await db.get('notes', it.id); // পাঠানোর মাঝেই মুছে ফেলা হয়েছে
        await db.put('sync', it.gone ? { key, srev: r.rev, gone: 1, done: 1 } : missing ? { key, srev: r.rev, gone: 1, done: 0 } : { key, srev: r.rev, lrev: it.lrev });
        if (missing) again = true;
      } else if (r.status === 'conflict') { again = true; const s = await db.get('sync', key); if (s && s.srev >= r.rev) await db.put('sync', { ...s, srev: 0 }); if (r.rev === 0) await db.put('sync', { key, srev: 0, lrev: -1, ...(it.gone && { gone: 1, done: 1 }) }); else await applyRemote({ kind: r.kind, id: r.id, rev: r.rev, gone: r.gone, data: r.data }); }
      else full = true;
    }
  }
  return full;
}
// ছবি আগেভাগে নামিয়ে রাখা, যাতে নেট ছাড়াও দেখা যায়
const none = new Set();
export async function fetchAsset(id, note) {
  if (!acct || none.has(id)) return null;
  try { const blob = await api('asset/' + id, null, { blob: 1 }), a = { id, note, blob, up: 1 }; if (await db.get('notes', note)) await db.put('assets', a); return a; } catch (e) { if (e.status === 404) none.add(id); return null; }
}
// হিসাবের কাগজ: লেনদেনের আগে ওঠে, যাতে অন্য ফোন খুঁজে পায়। অন্য ফোনেরটি নামে শুধু দেখতে চাইলে
export async function fetchBill(id, note) { if (!acct) return null; try { const blob = await api('asset/' + id, null, { blob: 1 }), a = { id, note, blob, up: 1 }; await db.put('assets', a); return a; } catch { return null; } }
const upped = new Set();
async function bills() {
  let full = false; for (const [note, b] of Object.entries(await db.get('kv', 'hisab') || {})) for (const l of Object.values(b.lines || {})) for (const { i } of l.f || []) {
    if (upped.has(i)) continue; const a = await db.get('assets', i); if (!a) continue; if (a.up) { upped.add(i); continue; }
    try { await api(`asset/${i}?note=${note}`, null, { method: 'POST', headers: { 'content-type': a.blob.type, 'x-app': '1' }, body: a.blob }); await db.put('assets', { ...a, up: 1 }); upped.add(i); } catch (e) { if (e.code === 'full' || e.code === 'big') full = true; else throw e; }
  }
  return full;
}
async function images() { const have = new Set(await db.keys('assets')); for (const n of await db.all('notes')) for (const id of n.assets || []) if (!have.has(id) && !none.has(id)) { await fetchAsset(id, n.id); if (!navigator.onLine) return; } }

const lock = f => navigator.locks ? navigator.locks.request('qalam-sync', { ifAvailable: true }, l => l ? f() : null) : f();
export function sync() {
  if (!acct) return Promise.resolve();
  return running ??= lock(async () => {
    try {
      const g = gen; news = false; again = false; await pull(); last = Date.now();
      if (!news && !again && clean === g && !(st === 'full' && last - fullAt > 300e3)) { set(st === 'full' ? 'full' : 'ok'); return; }
      const heavy = await bills(); let full = await push(), n = 0; while (again && ++n < 6) { again = false; await pull(); full = await push(); }
      full ||= heavy; const left = await pending(); set(full ? 'full' : left ? 'busy' : 'ok'); if (full) fullAt = Date.now(); if (!left || full) clean = g; else timer = setTimeout(sync, 3000);
      images().catch(console.error);
    } catch (e) {
      if (e.code === 'wiped') { await db.wipe(); H.wiped(); return; }
      if (e.code === 'slow') { set('busy'); slowUntil = Date.now() + (e.more.wait || 30) * 1000; return; }
      if (!(e instanceof ApiError)) console.error('sync', e);
      set(e.code === 'login' ? 'login' : 'offline');
    }
  }).finally(() => { running = null; tick(); });
}
let slowUntil = 0;
export function schedule(ms = 1200) { gen++; if (!acct || st === 'login') return; clearTimeout(timer); timer = setTimeout(sync, ms); }
// খোলা পর্দায় ৫ সেকেন্ড পরপর, অব্যবহৃত থাকলে ৩০ সেকেন্ড; পর্দা আড়ালে গেলে থেমে যায়
let active = Date.now(); export const poke = () => { active = Date.now(); };
function tick() { if (!acct || st === 'login') return; clearTimeout(timer); if (document.hidden) return; const quiet = Date.now() - active; timer = setTimeout(sync, Math.max(slowUntil - Date.now(), quiet < 120e3 ? 5000 : quiet < 600e3 ? 30000 : 120000)); }
export function wake() { if (!acct || st === 'login' || Date.now() - last < 1000) return; if (st === 'full') fullAt = 0; clearTimeout(timer); timer = setTimeout(sync, 50); }

// দুই ডিভাইসে আলাদা গোপন পাসওয়ার্ড থাকলে এই ডিভাইসের গোপন নোট অ্যাকাউন্টের চাবিতে নতুন করে এনক্রিপ্ট করা
export const joining = () => db.get('kv', 'join');
export async function join(mineKey, theirKey) {
  const j = await joining(), re = async e => { let x; try { x = await C.decrypt(mineKey, e); } catch { return e; } return C.encrypt(theirKey, x); };
  const notes = [], versions = [];
  for (const n of await db.all('notes')) if (n.enc) { const e = await re(n.enc); if (e !== n.enc) notes.push({ ...n, enc: e, rev: n.rev + 1 }); }
  for (const v of await db.all('versions')) if (v.enc) { const e = await re(v.enc); if (e !== v.enc) versions.push({ ...v, enc: e }); }
  await db.bulk({ notes, versions }); const rev = 1; await db.put('kv', { ...j.vault, rev }, 'vault'); await db.put('sync', { key: 'vault:vault', srev: j.srev, lrev: rev }); await db.del('kv', 'join');
}
