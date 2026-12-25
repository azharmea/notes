// শব্দে শব্দে বাংলা: Quran Foundation-এর Content Sync থেকে (resource 99)। শর্ত: সপ্তাহে অন্তত একবার মেলানো, তারা সরালে আমাদেরও সরানো, লেখা হুবহু, শুধু নিজের অ্যাপের পাঠকের জন্য।
// চাবি QF_CLIENT_ID / QF_CLIENT_SECRET শুধু সার্ভারে; ব্রাউজারে কখনো যায় না। ফল R2-তে KEY-তে, অবস্থা settings-এ 'qf'।
import { Bad, limit } from './util.js';
import { notice } from './mail.js';
const KEY = 'qf/wbw-bn-1.json', RES = 'word_by_word_translations/99', DAY = 864e5, MIN = 77000;
const state = async env => { const r = await env.DB.prepare("SELECT v FROM settings WHERE k='qf'").first(); return r ? JSON.parse(r.v) : {}; };
const save = (env, s) => env.DB.prepare("INSERT OR REPLACE INTO settings (k,v) VALUES ('qf',?)").bind(JSON.stringify(s)).run();

// ২০ MB-র উত্তর একবারে মেমোরিতে তোলা হয় না; টুকরো টুকরো পড়ে শুধু দরকারি তিনটি ঘর রাখা হয়
export async function collect(stream) {
  const S = Array.from({ length: 114 }, () => []), R = /\{[^{}]*\}/g; let buf = '', n = 0; const dec = new TextDecoder();
  const eat = () => { R.lastIndex = 0; let m, end = 0; while ((m = R.exec(buf))) { end = R.lastIndex; const x = JSON.parse(m[0]); if (x.char_type_name !== 'word' || !x.verse_key || !(x.position > 0) || typeof x.text !== 'string') continue; const [s, v] = x.verse_key.split(':'); ((S[s - 1] ||= [])[v - 1] ||= [])[x.position - 1] = x.text; n++; } if (end) buf = buf.slice(end); };
  for await (const c of stream) { buf += dec.decode(c, { stream: true }); if (buf.length > 262144) eat(); } buf += dec.decode(); eat();
  for (const s of S) { if (!s.length) throw new Error('qf sura'); for (let v = 0; v < s.length; v++) { if (!s[v]) throw new Error('qf verse'); for (let i = 0; i < s[v].length; i++) if (s[v][i] == null) throw new Error('qf word'); } }
  if (n < MIN || S.reduce((a, s) => a + s.length, 0) !== 6236) throw new Error('qf count ' + n); return { n, S };
}
export async function enter(env) { // চাবি দিয়ে এক ঘণ্টার পাস
  const t = await fetch((env.QF_AUTH || 'https://oauth2.quran.foundation') + '/oauth2/token', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { authorization: 'Basic ' + btoa(env.QF_CLIENT_ID + ':' + env.QF_CLIENT_SECRET), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials&scope=content.sync.read' });
  if (!t.ok) throw new Error('qf token ' + t.status); return (await t.json()).access_token;
}
export const api = (env, token, res, etag) => fetch((env.QF_API || 'https://apis.quran.foundation/content/api/v4') + '/resources/snapshots/' + res, { signal: AbortSignal.timeout(90000), headers: { 'x-auth-token': token, 'x-client-id': env.QF_CLIENT_ID, ...(etag ? { 'if-none-match': etag } : {}) } });
export async function refresh(env) {
  if (!env.QF_CLIENT_ID || !env.QF_CLIENT_SECRET) return false; const old = await state(env), have = old.etag && await env.FILES.head(KEY);
  const r = await api(env, await enter(env), RES, have ? old.etag : '');
  if (r.status === 304 && have) { await save(env, { ...old, at: Date.now() }); return true; }
  if (r.status === 404 || r.status === 410) { await env.FILES.delete(KEY); await save(env, { gone: 1, at: Date.now() }); return false; } // তারা তুলে নিলে আমরাও রাখি না
  if (!r.ok) throw new Error('qf snapshot ' + r.status);
  const { n, S } = await collect(r.body), body = JSON.stringify(S), v = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body)))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
  await env.FILES.put(KEY, `{"v":"${v}","s":${body}}`); await save(env, { etag: r.headers.get('etag') || '', v, n, at: Date.now() }); return true;
}
export async function weekly(env) { // রোজ রাতে ডাকা হয়; না বদলালে শুধু "৩০৪" আসে
  try { await refresh(env); } catch (e) { console.error('qf', e.stack || e.message); const s = await state(env); if (s.at && Date.now() - s.at > 5 * DAY && !(s.told > s.at)) { await notice(env, env.ADMIN_EMAIL, 'ইলম দফতর: শব্দার্থ হালনাগাদ হচ্ছে না', `কারণ: ${e.message}\n\nQuran Foundation-এর চাবি ঠিক আছে কি না দেখুন।`).catch(() => {}); await save(env, { ...s, told: Date.now() }); } }
}
export async function wbw(env, req) {
  let s = await state(env); const none = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (!s.v) { if (s.gone) return new Response('{"gone":true}', { headers: none }); await limit(env, 'qf', 1, 120); try { await refresh(env); } catch (e) { console.error('qf', e.stack || e.message); } s = await state(env); if (!s.v) throw new Bad('none', 503); }
  if (new URL(req.url).searchParams.get('v') === s.v) return new Response('{"same":true}', { headers: none });
  const o = await env.FILES.get(KEY); if (!o) { await save(env, {}); throw new Bad('none', 503); } return new Response(o.body, { headers: none });
}
