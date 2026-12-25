// শুধু কুরআন: ৬০৪ পাতার সারি জোড়া দিলে হুবহু পুরো কুরআন হয় কি না, শব্দ ধরে
import { build } from 'esbuild'; import fs from 'node:fs';
globalThis.DOMParser = class {}; globalThis.document = { documentElement: { style: {} }, addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {} }) }; globalThis.window = globalThis; globalThis.sessionStorage = { getItem: () => null }; globalThis.addEventListener = () => {};
await build({ stdin: { contents: "export * as M from './src/mushaf.js'; export * as Q from './src/quran.js';", resolveDir: process.cwd() }, bundle: true, format: 'esm', outfile: '/tmp/sf.mjs', loader: { '.css': 'text' }, define: { HAS_APK: 'false' } });
const { M, Q } = await import('/tmp/sf.mjs'); let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const D = JSON.parse(fs.readFileSync('static/quran-2.json')), P = JSON.parse(fs.readFileSync('static/mushaf-1.json')); Q.use(D); M.use(P);
const src = D.a.flatMap((s, i) => s.map((x, v) => x + '#' + (v + 1))).join(' '); let out = [], heads = [], ends = 0, starts = 0, rows = 0;
for (let p = 1; p <= 604; p++) { const L = M.lines(p); rows += L.length === (p < 3 ? 8 : 15); for (const r of L) { if (r.h != null) heads.push(r.h); else if (!r.b) out.push(...r.w); } if (out.at(-1).n) ends++; const f = P.p[p - 1]; const w = L.find(r => r.w && !r.b).w[0]; if (D.a[f[0] - 1][f[1] - 1].replace('۞', '۞ ').startsWith(w.t)) starts++; }
const got = out.map(x => x.n ? '#' + x.n : x.t).join(' ').replaceAll(' #', '#').replaceAll('۞ ', '۞');
ok(got === src, `লেখা হুবহু (${out.filter(x => x.t).length} শব্দ, ${out.filter(x => x.n).length} আয়াত)`); ok(heads.length === 114 && heads.every((h, i) => h === i), '১১৪ সূরার শিরোনাম ক্রমে'); ok(ends === 604, 'প্রতি পাতা আয়াত শেষে শেষ'); ok(starts === 604, 'প্রতি পাতা ঠিক আয়াতে শুরু'); ok(rows === 604, 'সারির সংখ্যা');
process.exit(bad ? 1 : 0);
