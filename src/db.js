// ডাটাবেস: সব নোট ব্যবহারকারীর ডিভাইসেই (IndexedDB) থাকে, তাই নেট ছাড়াই চলে।
// প্রতিটি রেকর্ডে id, updated ও rev আছে, যাতে পরে সার্ভার-সিঙ্ক যোগ করতে ডাটা বদলাতে না হয়।
const NAME = 'qalam', VERSION = 2;
let dbp;

export function open() {
  return dbp ??= new Promise((ok, no) => {
    const r = indexedDB.open(NAME, VERSION);
    r.onupgradeneeded = e => {
      const d = r.result;
      if (e.oldVersion < 2) d.createObjectStore('sync', { keyPath: 'key' }); // {key, srev: সার্ভারের rev, lrev: তখনকার নিজের rev, gone, done}
      if (e.oldVersion >= 1) return;
      d.createObjectStore('notes', { keyPath: 'id' });
      d.createObjectStore('folders', { keyPath: 'id' });
      d.createObjectStore('versions', { keyPath: 'id' }).createIndex('note', 'note');
      d.createObjectStore('assets', { keyPath: 'id' }).createIndex('note', 'note');
      d.createObjectStore('kv');
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => no(r.error);
  });
}
const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('abort')); });
const ask = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });

export const all = async s => ask((await open()).transaction(s).objectStore(s).getAll());
export const get = async (s, k) => ask((await open()).transaction(s).objectStore(s).get(k));
export const byNote = async (s, id) => ask((await open()).transaction(s).objectStore(s).index('note').getAll(id));
export async function put(s, v, k) { const tx = (await open()).transaction(s, 'readwrite'); tx.objectStore(s).put(v, k); return done(tx); }
// পড়া আর লেখা এক ট্রানজ্যাকশনে, যাতে দুই ট্যাব একই নম্বর না দেয়। f undefined ফেরালে কিছু লেখা হয় না
export async function edit(s, k, f) { const tx = (await open()).transaction(s, 'readwrite'), st = tx.objectStore(s), v = f(await ask(st.get(k))); if (v !== undefined) st.put(v, k); return done(tx); }
export async function del(s, k) { const tx = (await open()).transaction(s, 'readwrite'); tx.objectStore(s).delete(k); return done(tx); }

// নোট সেভ ও তার আগের ভার্সন একই ট্রানজ্যাকশনে: হয় দুটোই থাকবে, নয় কোনোটাই না।
// অন্য ট্যাবে একই নোট বদলে থাকলে সেই লেখাও ভার্সন হিসেবে রেখে দেওয়া হয়।
export async function saveNote(note, baseRev, snapshot) {
  const tx = (await open()).transaction(['notes', 'versions'], 'readwrite');
  const notes = tx.objectStore('notes'), vers = tx.objectStore('versions');
  const cur = await ask(notes.get(note.id));
  let conflict = false;
  if (cur && cur.rev !== baseRev) { conflict = true; vers.put(versionOf(cur)); }
  if (snapshot) vers.put(snapshot);
  note.rev = Math.max(cur?.rev || 0, baseRev || 0) + 1;
  notes.put(note);
  await done(tx);
  return conflict;
}
export const uid = () => crypto.randomUUID();
export const versionOf = n => ({ id: uid(), note: n.id, at: n.updated, title: n.title, doc: n.doc, enc: n.enc || null, size: (n.text || '').length });

export async function purge(id) {
  const d = await open(), tx = d.transaction(['notes', 'versions', 'assets', 'sync'], 'readwrite');
  await tombstone(tx, 'note:' + id);
  tx.objectStore('notes').delete(id);
  for (const s of ['versions', 'assets'])
    for (const k of await ask(tx.objectStore(s).index('note').getAllKeys(id))) tx.objectStore(s).delete(k);
  return done(tx);
}
// গোপন করার সময়: এনক্রিপ্ট করা নোট বসানো আর খোলা ভার্সন/ছবি মোছা একসঙ্গে হয়।
export async function replaceSecret(note) {
  const tx = (await open()).transaction(['notes', 'versions', 'assets'], 'readwrite');
  for (const s of ['versions', 'assets'])
    for (const k of await ask(tx.objectStore(s).index('note').getAllKeys(note.id))) tx.objectStore(s).delete(k);
  note.rev++; tx.objectStore('notes').put(note);
  return done(tx);
}
export async function bulk(map) {
  const names = Object.keys(map), tx = (await open()).transaction(names, 'readwrite');
  for (const s of names) for (const v of map[s]) tx.objectStore(s).put(v);
  return done(tx);
}

// সার্ভারে ছিল এমন কিছু মুছলে চিহ্ন রেখে দেয়, যাতে অন্য ডিভাইস থেকেও মোছে
async function tombstone(tx, key) { const st = tx.objectStore('sync'), s = await ask(st.get(key)); if (s && !s.gone) st.put({ ...s, gone: 1, done: 0 }); }
export async function delFolder(id) { const tx = (await open()).transaction(['folders', 'sync'], 'readwrite'); await tombstone(tx, 'folder:' + id); tx.objectStore('folders').delete(id); return done(tx); }

// অন্য ডিভাইসের বদল বসানো। এর মধ্যে নোটটি এখানে বদলে গেলে (rev মেলে না) কিছুই করে না, false ফেরত দেয়।
export async function applyNote({ id, note, expect, sync, versions = [], extra = [], clear, moveAssets }) {
  const tx = (await open()).transaction(['notes', 'versions', 'assets', 'sync'], 'readwrite'), N = tx.objectStore('notes'), V = tx.objectStore('versions'), A = tx.objectStore('assets');
  const cur = await ask(N.get(id));
  if ((cur?.rev || 0) !== expect) { tx.abort(); return false; }
  if (clear) {
    for (const k of await ask(V.index('note').getAllKeys(id))) V.delete(k);
    for (const a of await ask(A.index('note').getAll(id))) if (moveAssets) A.put({ ...a, note: moveAssets, up: 0 }); else A.delete(a.id);
  }
  if (note) N.put(note); else if (cur && note === null) N.delete(id);
  for (const n of extra) N.put(n);
  for (const v of versions) V.put(v);
  tx.objectStore('sync').put(sync);
  await done(tx); return true;
}
export const keys = async s => ask((await open()).transaction(s).objectStore(s).getAllKeys());
export async function wipe(keepPrefs = true) {
  const prefs = keepPrefs && await get('kv', 'prefs'), pin = await get('kv', 'pin'), names = ['notes', 'folders', 'versions', 'assets', 'sync', 'kv'], tx = (await open()).transaction(names, 'readwrite');
  for (const n of names) tx.objectStore(n).clear();
  if (prefs) tx.objectStore('kv').put(prefs, 'prefs'); if (pin) tx.objectStore('kv').put(pin, 'pin');
  return done(tx);
}
