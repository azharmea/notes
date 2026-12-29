// রোজ রাতে পুরো ডাটাবেসের কপি R2-তে (backup/তারিখ/...ndjson.gz), ১৪ দিন থাকে। ফেরাতে: scripts/restore.mjs
import { notice } from './mail.js';
const KEEP = 14, TABLES = { users: 'id', payments: 'id', items: 'rowid', assets: 'rowid', shares: 'id', khobor: 'id', ilm: 'id', hlinks: 'id', paka: 'id', paka_log: 'rowid', paka_text: 'rowid', admins: 'rowid', admlog: 'n' };
const zip = async s => new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());

export async function backup(env, day = new Date().toISOString().slice(0, 10)) {
  const run = `backup/${day}/`, count = {}; let part = 0, buf = [], size = 0, total = 0;
  const flush = async () => { if (!buf.length) return; const z = await zip(buf.join('\n') + '\n'); await env.FILES.put(`${run}${String(++part).padStart(4, '0')}.ndjson.gz`, z); total += z.byteLength; buf = []; size = 0; };
  const add = async (t, row) => { const s = JSON.stringify({ t, row }); buf.push(s); size += s.length; count[t] = (count[t] || 0) + 1; if (size > 4e6) await flush(); };
  for (const [t] of Object.entries(TABLES)) {
    let last = 0;
    for (;;) {
      const rows = (await env.DB.prepare(`SELECT rowid AS _r, * FROM ${t} WHERE rowid > ? ORDER BY rowid LIMIT ?`).bind(last, t === 'items' ? 20 : 500).all()).results; if (!rows.length) break;
      for (const { _r, ...row } of rows) {
        last = _r;
        if (t === 'items' && row.file) { const o = await env.FILES.get(row.file); if (o) { row.data = await o.text(); row.file = null; } else { const now = await env.DB.prepare('SELECT * FROM items WHERE rowid=?').bind(_r).first(); const n = now?.file && await env.FILES.get(now.file); if (!now) continue; Object.assign(row, now, n ? { data: await n.text(), file: null } : {}); } } // বড় নোট ব্যাকআপের ভেতরেই থাকে
        await add(t, row);
      }
    }
  }
  const s = await env.DB.prepare("SELECT k,v FROM settings WHERE k='main'").first(); if (s) await add('settings', s); const vk = await env.DB.prepare("SELECT k,v FROM settings WHERE k='vapid'").first(); if (vk) await add('settings', vk); // এই চাবি হারালে সব ব্রাউজারে আবার অনুমতি নিতে হতো
  await flush();
  await env.FILES.put(run + 'done.json', JSON.stringify({ day, parts: part, count, at: Date.now() })); // এই ফাইল থাকলে তবেই ব্যাকআপ পূর্ণ
  await env.DB.prepare("INSERT OR REPLACE INTO settings (k,v) VALUES ('backup',?)").bind(JSON.stringify({ at: Date.now(), size: total, notes: count.items || 0 })).run();
  const old = new Date(Date.parse(day) - KEEP * 864e5).toISOString().slice(0, 10); let cursor;
  do { const l = await env.FILES.list({ prefix: 'backup/', cursor }), gone = l.objects.map(o => o.key).filter(k => k.split('/')[1] < old); if (gone.length) await env.FILES.delete(gone); cursor = l.truncated ? l.cursor : null; } while (cursor);
  return count;
}
export async function nightly(env) {
  try { await backup(env); } catch (e) { console.error('backup', e.stack || e.message); await notice(env, env.ADMIN_EMAIL, 'ইলম দফতর: আজকের ব্যাকআপ হয়নি', `কারণ: ${e.message}\n\nCloudflare-এ notes Worker-এর লগ দেখুন।`).catch(() => {}); }
}
