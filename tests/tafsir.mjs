// সার্ভারের ভাগ করা ঠিক কি না: টুকরো যেখানেই কাটুক, লেখায় { } " \ থাকুক
import { collect } from '../server/tafsir.js'; import { records, rows } from './tafsir-mock.mjs';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const st = (t, z) => new ReadableStream({ start(c) { const b = new TextEncoder().encode(t); for (let i = 0; i < b.length; i += z) c.enqueue(b.subarray(i, i + z)); c.close(); } });
for (const k of ['ik', 'ab', 'fm']) { const t = JSON.stringify({ resource_group: 'tafsirs', records: records(k) }); for (const z of [65536, 4099]) { const { S } = await collect(st(t, z)); ok(S.every((r, i) => JSON.stringify(r) === JSON.stringify(rows(k, i + 1))), `${k} ${z}: ১১৪ সূরা হুবহু`); ok(S.reduce((a, r) => a + r.reduce((p, x) => p + x[1] - x[0] + 1, 0), 0) === 6236, 'প্রতি আয়াত একবার'); }
  for (const bads of [t.slice(0, t.length >> 1), t.slice(0, -3), '{"records":[]}', '']) { let e = 0; try { await collect(st(bads, 65536)); } catch { e = 1; } ok(e, 'আধা বা খালি উত্তর বাতিল'); } }
process.exit(bad ? 1 : 0);
