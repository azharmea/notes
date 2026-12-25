// প্রতিটি কারির পূর্ণ ৬,২৩৬ আয়াত আছে কি না (চেকসাম তালিকা থেকে), আর কয়েকটি ফাইল সত্যিই নামে কি না
import fs from 'node:fs'; import { QARI } from '../src/qari.js';
const Q = JSON.parse(fs.readFileSync(new URL('../static/quran-2.json', import.meta.url))), want = Q.a.flatMap((s, i) => s.map((_, j) => String(i + 1).padStart(3, '0') + String(j + 1).padStart(3, '0'))), B = 'https://everyayah.com/data/'; let bad = 0;
for (const [id, dir] of QARI) { const no = []; let n = '?';
  try { const t = await (await fetch(`${B}${dir}/000_checksum.md5`)).text(), have = new Set((t.match(/\d{6}(?=\.mp3)/gi) || [])); n = want.filter(x => have.has(x)).length; if (!have.size) for (const x of (await (await fetch(`${B}${dir}/`)).text()).match(/\d{6}(?=\.mp3)/gi) || []) have.add(x); n = want.filter(x => have.has(x)).length; if (!have.size) no.push('তালিকা নেই: ' + JSON.stringify(t.slice(0, 160))); else no.push(...want.filter(x => !have.has(x))); } catch (e) { n = e.message; }
  for (const x of ['001001', '002255', '002282', '018110', '036083', '055013', '078040', '112001', '114006']) { const r = await fetch(`${B}${dir}/${x}.mp3`, { method: 'HEAD' }).catch(() => ({})); if (!r.ok || !(+r.headers.get('content-length') > 1500)) no.push(x + '!' + r.status); }
  if (no.length) bad++; console.log(no.length ? 'BAD ' : 'ok  ', id, n, no.length, no.slice(0, 6).join(' ')); }
console.log('QARI', QARI.length, 'BAD', bad);
