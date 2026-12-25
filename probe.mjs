const { QF_CLIENT_ID: I, QF_CLIENT_SECRET: S } = process.env; const o = (...a) => console.log('PB', ...a);
o('len', I.length, S.length, I === I.trim(), S === S.trim());
const tok = async (h, scope) => { const r = await fetch(h + '/oauth2/token', { method: 'POST', headers: { authorization: 'Basic ' + btoa(I + ':' + S), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials&scope=' + encodeURIComponent(scope) }); const j = await r.json().catch(() => ({})); o(h, scope, r.status, j.error || '', (j.error_description || '').slice(0, 200), j.scope || '', j.expires_in || ''); return j.access_token; };
let T, base = 'https://apis-prelive.quran.foundation/content/api/v4';
for (const sc of ['content.sync.read content.quran.read content.translations.read', 'content.sync.read', 'content.quran.read', 'content.translations.read', 'content.metadata.read']) { const x = await tok('https://prelive-oauth2.quran.foundation', sc); T ||= x; }
if (!T) process.exit(0);
const get = async p => { const t0 = Date.now(), r = await fetch(base + p, { headers: { 'x-auth-token': T, 'x-client-id': I } }), b = await r.text(); o(p, r.status, b.length, Date.now() - t0 + 'ms', 'etag', r.headers.get('etag'), r.headers.get('cache-control')); try { return JSON.parse(b); } catch { o(b.slice(0, 300)); } };
const shape = (x, d = 0) => Array.isArray(x) ? `[${x.length}] ` + x.slice(0, 2).map(y => shape(y, d + 1)).join(' | ') : x && typeof x === 'object' ? '{' + Object.entries(x).slice(0, 30).map(([k, v]) => k + ':' + (d > 5 ? typeof v : shape(v, d + 1))).join(', ') + '}' : JSON.stringify(x)?.slice(0, 90);

import fs from 'node:fs'; const Q = JSON.parse(fs.readFileSync('static/quran-2.json')).a;
const w = (await get('/resources/snapshots/word_by_word_translations/99')).records, by = new Map(); let ty = {}, odd = [], dup = 0, tags = [];
for (const r of w) { ty[r.char_type_name] = (ty[r.char_type_name] || 0) + 1; const a = by.get(r.verse_key) || by.set(r.verse_key, []).get(r.verse_key); if (a[r.position]) dup++; a[r.position] = r; if (r.char_type_name === 'word') { if (!r.text?.trim()) odd.push(r.verse_key + ':' + r.position); if (/[<>&"{}\\]|[a-z]{3}/i.test(r.text)) tags.push(r.verse_key + ':' + r.position + '=' + r.text); } }
o('types', ty, 'verses', by.size, 'dup', dup, 'empty', odd.length, odd.slice(0, 40)); o('tags', tags.length, tags.slice(0, 60));
const mis = []; let same = 0; Q.forEach((s, i) => s.forEach((x, v) => { const n = x.replace('۞', '').trim().split(/\s+/).length, a = (by.get(`${i + 1}:${v + 1}`) || []).filter(r => r?.char_type_name === 'word'); if (a.length === n) same++; else mis.push([`${i + 1}:${v + 1}`, n, a.length, x, a.map(r => r.position + '.' + r.text).join(' | ')]); }));
o('same', same, 'mis', mis.length); for (const m of mis.slice(0, 60)) o('MIS', ...m);
for (const k of ['1:1', '1:7', '2:2', '15:7', '27:20', '36:22', '37:130', '37:164', '41:47', '112:1', '114:6']) o(k, Q[k.split(':')[0] - 1][k.split(':')[1] - 1], '=>', by.get(k).filter(Boolean).map(r => r.char_type_name[0] + r.position + '.' + r.text).join(' | '));
