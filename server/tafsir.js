// বাংলা তাফসির: ইবনে কাসীর (164), আহসানুল বায়ান (165), ফাতহুল মাজীদ (381)। Quran Foundation Content Sync থেকে, শব্দার্থের মতো একই শর্তে (qf.js দেখুন)।
// R2: qf/tf/<নাম>/<ভার্সন>/<সূরা>.json = [[প্রথম আয়াত, শেষ আয়াত, লেখা], ...]; অবস্থা settings-এ 'qft'।
import { Bad, limit } from './util.js';
import { notice } from './mail.js';
import { enter, api } from './qf.js';
export const RES = { ik: 164, ab: 165, fm: 381 };
const DAY = 864e5, AY = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
const all = async env => { const r = await env.DB.prepare("SELECT v FROM settings WHERE k='qft'").first(); return r ? JSON.parse(r.v) : {}; };
const save = async (env, k, s) => { const a = await all(env); a[k] = s; await env.DB.prepare("INSERT OR REPLACE INTO settings (k,v) VALUES ('qft',?)").bind(JSON.stringify(a)).run(); };

// বড় উত্তর টুকরো টুকরো পড়া। লেখার ভেতরে { } থাকতে পারে, তাই উদ্ধৃতি চিহ্ন ধরে গোনা হয়
export async function collect(stream) {
  const S = AY.map(() => []), dec = new TextDecoder(); let buf = '', i = 0, depth = 0, str = false, esc = false, from = -1, n = 0;
  const start = [0]; for (const c of AY) start.push(start.at(-1) + c); const seen = new Uint8Array(6237);
  const row = x => { const a = x.start_verse_id, b = x.end_verse_id; if (typeof x.text !== 'string' || !x.text.replace(/<[^>]*>/g, '').trim()) return; if (!(a >= 1 && b >= a && b <= 6236)) throw new Error('tf range'); n++;
    for (let s = 0; s < 114; s++) { const lo = Math.max(a, start[s] + 1), hi = Math.min(b, start[s + 1]); if (lo <= hi) S[s].push([lo - start[s], hi - start[s], x.text]); } for (let v = a; v <= b; v++) seen[v] = 1; };
  const eat = () => { for (; i < buf.length; i++) { const c = buf.charCodeAt(i); if (str) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) str = false; } else if (c === 34) str = true; else if (c === 123) { if (++depth === 2) from = i; } else if (c === 125) { if (--depth === 1) { row(JSON.parse(buf.slice(from, i + 1))); from = -1; } } } const k = from < 0 ? i : from; buf = buf.slice(k); i -= k; if (from >= 0) from = 0; };
  for await (const c of stream) { buf += dec.decode(c, { stream: true }); if (buf.length - i > 262144) eat(); } buf += dec.decode(); eat();
  const got = seen.reduce((a, x) => a + x, 0); if (depth || str || got < 6200) throw new Error('tf short ' + got); for (const s of S) { if (!s.length) throw new Error('tf sura'); s.sort((a, b) => a[0] - b[0]); } return { n, S };
}
const clear = async (env, k, keep) => { let cursor; do { const l = await env.FILES.list({ prefix: `qf/tf/${k}/`, cursor }), gone = l.objects.map(o => o.key).filter(x => !keep || x.split('/')[3] !== keep); if (gone.length) await env.FILES.delete(gone); cursor = l.truncated ? l.cursor : null; } while (cursor); };
export async function refresh(env, k, token) {
  const old = (await all(env))[k] || {}, have = old.etag && old.v && await env.FILES.head(`qf/tf/${k}/${old.v}/114.json`);
  const r = await api(env, token, 'tafsirs/' + RES[k], have ? old.etag : ''); if (r.status === 304 && have) return save(env, k, { ...old, at: Date.now() });
  if (r.status === 404 || r.status === 410) { await save(env, k, { gone: 1, at: Date.now() }); return clear(env, k); } // তারা তুলে নিলে আমরাও রাখি না
  if (!r.ok) throw new Error(`tf ${k} ${r.status}`);
  const { n, S } = await collect(r.body), v = Date.now().toString(36); // আগে সব সূরা নতুন ভার্সনে, তারপর একবারে বদল; মাঝপথে থামলে পুরনোটিই চলে
  for (let s = 0; s < 114; s += 6) await Promise.all(S.slice(s, s + 6).map((x, j) => env.FILES.put(`qf/tf/${k}/${v}/${s + j + 1}.json`, `{"v":"${v}","r":${JSON.stringify(x)}}`)));
  await save(env, k, { etag: r.headers.get('etag') || '', v, n, at: Date.now() }); await clear(env, k, v);
}
export async function nightly(env) {
  if (!env.QF_CLIENT_ID || !env.QF_CLIENT_SECRET) return;
  for (const k in RES) try { await refresh(env, k, await enter(env)); } catch (e) { console.error('tf', k, e.stack || e.message); const s = (await all(env))[k] || {}; if (s.at && Date.now() - s.at > 5 * DAY && !(s.told > s.at)) { await notice(env, env.ADMIN_EMAIL, 'ইলম দফতর: তাফসির হালনাগাদ হচ্ছে না', `কোনটি: ${k}\nকারণ: ${e.message}\n\nQuran Foundation-এর চাবি ঠিক আছে কি না দেখুন।`).catch(() => {}); await save(env, k, { ...s, told: Date.now() }); } }
}
export async function tafsir(env, req, path) {
  const m = /^(ik|ab|fm)\/(\d{1,3})$/.exec(path), n = m && +m[2]; if (!m || n < 1 || n > 114) throw new Bad('none', 404); const k = m[1], head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  let s = (await all(env))[k] || {};
  if (!s.v) { if (s.gone) return new Response('{"gone":true}', { headers: head }); await limit(env, 'qft-' + k, 1, 120); try { await refresh(env, k, await enter(env)); } catch (e) { console.error('tf', k, e.stack || e.message); } s = (await all(env))[k] || {}; if (!s.v) throw new Bad('none', 503); }
  if (new URL(req.url).searchParams.get('v') === s.v) return new Response('{"same":true}', { headers: head });
  const o = await env.FILES.get(`qf/tf/${k}/${s.v}/${n}.json`); if (!o) throw new Bad('none', 503); return new Response(o.body, { headers: head });
}
