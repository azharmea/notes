const { QF_CLIENT_ID: I, QF_CLIENT_SECRET: S } = process.env; const o = (...a) => console.log('PB', ...a);
o('len', I.length, S.length, I === I.trim(), S === S.trim());
const tok = async (h, scope) => { const r = await fetch(h + '/oauth2/token', { method: 'POST', headers: { authorization: 'Basic ' + btoa(I + ':' + S), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials&scope=' + encodeURIComponent(scope) }); const j = await r.json().catch(() => ({})); o(h, scope, r.status, j.error || '', (j.error_description || '').slice(0, 200), j.scope || '', j.expires_in || ''); return j.access_token; };
let T, base = 'https://apis-prelive.quran.foundation/content/api/v4';
for (const sc of ['content.sync.read content.quran.read content.translations.read', 'content.sync.read', 'content.quran.read', 'content.translations.read', 'content.metadata.read']) { const x = await tok('https://prelive-oauth2.quran.foundation', sc); T ||= x; }
if (!T) process.exit(0);
const get = async p => { const t0 = Date.now(), r = await fetch(base + p, { headers: { 'x-auth-token': T, 'x-client-id': I } }), b = await r.text(); o(p, r.status, b.length, Date.now() - t0 + 'ms', 'etag', r.headers.get('etag'), r.headers.get('cache-control')); try { return JSON.parse(b); } catch { o(b.slice(0, 300)); } };
const shape = (x, d = 0) => Array.isArray(x) ? `[${x.length}] ` + x.slice(0, 2).map(y => shape(y, d + 1)).join(' | ') : x && typeof x === 'object' ? '{' + Object.entries(x).slice(0, 30).map(([k, v]) => k + ':' + (d > 5 ? typeof v : shape(v, d + 1))).join(', ') + '}' : JSON.stringify(x)?.slice(0, 90);
const L = await get('/resources/word_by_word_translations'); o(shape(L).slice(0, 600)); o(JSON.stringify(Object.values(L || {}).flat().filter(x => /beng/i.test(JSON.stringify(x)))).slice(0, 600));
const w = await get('/resources/snapshots/word_by_word_translations/99'); o(shape(w).slice(0, 1800));
const m = await get('/resources/snapshots/mushafs/1'); o(shape(m).slice(0, 3000));
const q = await get('/resources/snapshots/quran_core/1'); o(shape(q).slice(0, 2000));
const v = await get('/verses/by_chapter/112?words=true&language=bn&word_translation_language=bn&word_fields=text_uthmani&per_page=1'); o(JSON.stringify(v).slice(0, 1500));
const s = await get('/resources/sync?bootstrap=true&resources=word_by_word_translations:99&per_page=5'); o(shape(s).slice(0, 1200));
