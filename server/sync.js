// সিঙ্ক: প্রতিটি জিনিসের rev আছে। ডিভাইস বলে "আমি rev N দেখে বদলেছি"; সার্ভারে N-ই থাকলে বসে, নইলে conflict ফেরত যায়।
// seq প্রতি ব্যবহারকারীর এক ক্রমিক সংখ্যা; ডিভাইস শুধু নিজের শেষ seq-এর পরের বদলগুলো চায়।
import { Bad, settings, quota, text, limit } from './util.js';
import { who } from './auth.js';
import { drop } from './share.js';
import { keep } from '../src/hisab-rules.js';

const KINDS = new Set(['note', 'folder', 'vault', 'quran', 'nos', 'hisab']), BIG = 800e3, MAX = 24e6;
const okId = v => { if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(v)) throw new Bad('input'); return v; };
const bytes = s => new TextEncoder().encode(s).length;
export const load = async (env, r) => { if (!r.file) return r.data; const o = await env.FILES.get(r.file); return o ? o.text() : null; };

async function pushOne(env, u, room, it) {
  if (!KINDS.has(it?.kind) || !Number.isInteger(it.base) || it.base < 0) throw new Bad('input');
  const id = okId(it.id), gone = it.gone ? 1 : 0; let data = gone ? null : JSON.stringify(it.data); if (!gone && (!it.data || typeof it.data !== 'object')) throw new Bad('input');
  const cur = await env.DB.prepare('SELECT rev,size,gone,file,data FROM items WHERE user=? AND kind=? AND id=?').bind(u.id, it.kind, id).first();
  if ((cur?.rev || 0) !== it.base) return { id, kind: it.kind, status: 'conflict', rev: cur?.rev || 0, gone: cur ? cur.gone : 1, data: cur && !cur.gone ? JSON.parse(await load(env, cur)) : null };
  if (it.kind === 'hisab' && cur && !cur.gone && !gone && it.data.hisab) { const was = JSON.parse(await load(env, cur) || '{}').hisab, h = keep(it.data.hisab, was); if (h !== it.data.hisab) data = JSON.stringify({ ...it.data, hisab: h }); } // পুরনো অ্যাপ প্রতিষ্ঠান ও কাগজ চেনে না
  const size = gone ? 0 : bytes(data); if (size > MAX) return { id, kind: it.kind, status: 'big' };
  const grow = size - (cur?.size || 0); if (grow > 0 && grow > room.left) return { id, kind: it.kind, status: 'full' };
  const rev = it.base + 1; let file = null;
  if (size > BIG) { file = `u/${u.id}/n/${id}/${rev}-${crypto.randomUUID().slice(0, 8)}`; await env.FILES.put(file, data); }
  const secret = it.kind === 'note' && (gone || it.data.enc);
  if (cur && secret) await drop(env, u.id, id); // গোপন বা মোছা নোটের প্রকাশিত পাতা আগে নামে, তারপর বাকি কাজ
  else if (cur && it.kind === 'note') await env.DB.prepare('UPDATE shares SET hidden=?1 WHERE user=?2 AND note=?3 AND hidden!=?1').bind(it.data.deleted ? 1 : 0, u.id, id).run(); // ট্র্যাশে গেলে আড়াল, ফিরলে আবার দেখা যায়
  if (gone && it.kind === 'hisab') await env.DB.prepare('DELETE FROM hlinks WHERE user=? AND book=? AND blocked=0').bind(u.id, id).run(); // খাতা চিরতরে মুছলে তার লিঙ্কও
  const shots = secret || gone && it.kind === 'hisab' ? (await env.DB.prepare('SELECT id FROM assets WHERE user=? AND note=?').bind(u.id, id).all()).results : [];
  const r = await env.DB.batch([
    env.DB.prepare('UPDATE users SET seq=seq+1 WHERE id=?').bind(u.id),
    env.DB.prepare('INSERT INTO items (user,kind,id,seq,rev,gone,data,file,size) SELECT ?1,?2,?3,(SELECT seq FROM users WHERE id=?1),?4,?5,?6,?7,?8 WHERE ?9 > 0 OR NOT EXISTS (SELECT 1 FROM items WHERE user=?1 AND kind=?2 AND id=?3) ON CONFLICT(user,kind,id) DO UPDATE SET seq=excluded.seq, rev=excluded.rev, gone=excluded.gone, data=excluded.data, file=excluded.file, size=excluded.size WHERE items.rev=?9').bind(u.id, it.kind, id, rev, gone, file ? null : data, file, size, it.base),
  ]);
  if (!r[1].meta.changes) { if (file) await env.FILES.delete(file); return pushOne(env, u, room, it); } // ঠিক একই মুহূর্তে অন্য ডিভাইস লিখেছে
  room.left -= grow;
  if (cur?.file) await env.FILES.delete(cur.file);
  if (shots.length) { await env.FILES.delete(shots.map(a => `u/${u.id}/a/${a.id}`)); await env.DB.prepare('DELETE FROM assets WHERE user=? AND note=?').bind(u.id, id).run(); } // গোপন বা মোছা নোটের খোলা ছবি সার্ভারে থাকে না
  return { id, kind: it.kind, status: 'ok', rev };
}

export const routes = {
  async 'POST push'(env, req, b) {
    const u = await who(env, req); if (!Array.isArray(b.items) || !b.items.length || b.items.length > 25) throw new Bad('input');
    await limit(env, 'push:' + u.id, 600, 300);
    const room = { left: quota(u, await settings(env)) - u.used }, out = [];
    for (const it of b.items) out.push(await pushOne(env, u, room, it));
    return { out };
  },
  async 'GET pull'(env, req) {
    const u = await who(env, req), Q = new URL(req.url).searchParams, since = Math.max(0, parseInt(Q.get('since')) || 0), v = Q.get('v'), old = Q.get('only') === 'hisab' ? " AND kind='hisab'" : v === '3' ? '' : v === '2' ? " AND kind!='hisab'" : " AND kind NOT IN ('nos','hisab')"; // পুরনো অ্যাপ নতুন জিনিস চেনে না; নতুন হলে only দিয়ে একবার পেছনেরগুলো নেয়
    if (since === u.seq) return { items: [], seq: since, more: false, top: u.seq };
    const heads = (await env.DB.prepare(`SELECT kind,id,seq,rev,gone,file,size FROM items WHERE user=? AND seq>?${old} ORDER BY seq LIMIT 101`).bind(u.id, since).all()).results, take = []; let sum = 0;
    for (const x of heads.slice(0, 100)) { if (take.length && sum + x.size > 3e6) break; take.push(x); sum += x.size; }
    const items = [];
    for (const x of take) {
      const row = x.gone ? null : await env.DB.prepare('SELECT rev,seq,data,file FROM items WHERE user=? AND kind=? AND id=?').bind(u.id, x.kind, x.id).first();
      if (row && row.rev !== x.rev) continue; // এইমাত্র বদলেছে; নতুন seq-এ পরের বার আসবে
      const d = row && await load(env, row); if (row && d == null) continue;
      items.push({ kind: x.kind, id: x.id, rev: x.rev, gone: x.gone, data: d ? JSON.parse(d) : null });
    }
    const more = take.length < heads.length; return { items, more, seq: take.length ? take.at(-1).seq : u.seq, top: u.seq };
  },
};
const TYPES = /^(image\/(jpeg|png|webp|gif)|application\/pdf)$/;
export async function asset(env, req, id) {
  const u = await who(env, req), key = `u/${u.id}/a/${okId(id)}`;
  if (req.method === 'GET') {
    const a = await env.DB.prepare('SELECT type FROM assets WHERE user=? AND id=?').bind(u.id, id).first(), o = a && await env.FILES.get(key); if (!o) throw new Bad('none', 404);
    return new Response(o.body, { headers: { 'content-type': a.type, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
  }
  const type = req.headers.get('content-type') || '', note = okId(new URL(req.url).searchParams.get('note')); if (!TYPES.test(type)) throw new Bad('input');
  await limit(env, 'asset:' + u.id, 300, 300);
  if (+req.headers.get('content-length') > 12e6) throw new Bad('big', 413);
  const buf = await req.arrayBuffer(); if (!buf.byteLength || buf.byteLength > 12e6) throw new Bad('big', 413);
  if (type === 'application/pdf' && !new TextDecoder('latin1').decode(buf.slice(0, 1024)).includes('%PDF-')) throw new Bad('input');
  if (await env.DB.prepare('SELECT 1 FROM assets WHERE user=? AND id=?').bind(u.id, id).first()) return {};
  if (u.used + buf.byteLength > quota(u, await settings(env))) throw new Bad('full', 413);
  await env.FILES.put(key, buf); await env.DB.prepare('INSERT OR IGNORE INTO assets (user,id,note,type,size) VALUES (?,?,?,?,?)').bind(u.id, id, note, type, buf.byteLength).run();
  return {};
}
// রাতে: যে কাগজ কোনো লেনদেনে আর নেই এবং ওঠার ৩০ দিন পেরিয়েছে, তা মোছে, যাতে জায়গা আটকে না থাকে। একজনের কাগজ তার সব খাতা মিলিয়ে দেখা হয়
export async function sweep(env) {
  const list = (await env.DB.prepare("SELECT a.user, a.id FROM assets a JOIN items i ON i.user=a.user AND i.kind='hisab' AND i.id=a.note").all()).results, by = new Map(); for (const a of list) (by.get(a.user) || by.set(a.user, []).get(a.user)).push(a.id);
  for (const [user, ids] of by) {
    const used = new Set(); let sure = true; for (const r of (await env.DB.prepare("SELECT data,file FROM items WHERE user=? AND kind='hisab' AND gone=0").bind(user).all()).results) { const d = await load(env, r); if (!d) { sure = false; break; } for (const l of Object.values(JSON.parse(d).hisab?.lines || {})) for (const f of l.f || []) used.add(f.i); }
    if (sure) for (const id of ids) if (!used.has(id)) { const k = `u/${user}/a/${id}`, o = await env.FILES.head(k); if (o && Date.now() - +o.uploaded < 30 * 864e5) continue; await env.FILES.delete(k); await env.DB.prepare('DELETE FROM assets WHERE user=? AND id=?').bind(user, id).run(); }
  }
}
