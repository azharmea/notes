// ব্যাকআপ থেকে SQL বানায়: node scripts/restore.mjs <নামানো ndjson.gz ফাইলের ফোল্ডার> > restore.sql
// তারপর নতুন, খালি ডাটাবেসে migrations চালিয়ে: npx wrangler d1 execute <নাম> --remote --file restore.sql
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url';
const COLS = { hlinks: 'id user book who lang blocked at', ilm: 'id title excerpt mins file st due at edited khobor who gone', admins: 'email role mail at', admlog: 'n who what about at', users: 'id username name email email_ok google pw seq used paid_until blocked created seen bio room rung', payments: 'id user plan months price method trx sender status note created decided', items: 'user kind id seq rev gone data file size', assets: 'user id note type size', shares: 'id user note mode slug title excerpt book shots lang file stamp hidden blocked created updated', khobor: 'id words link created gone pos done sent shown', paka: 'id a b cur lang invite link blocked hid_a hid_b n head sum created type pub mute_a mute_b', paka_log: 'book n kind by ref at dig prev hash key', paka_text: 'book n salt data', settings: 'k v' };
const q = v => v == null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replaceAll("'", "''") + "'";
export function* toSQL(dir) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.ndjson.gz')).sort(); if (!files.length) throw new Error('ব্যাকআপ ফাইল নেই');
  yield 'DROP TRIGGER IF EXISTS paka_log_new;'; // খাতার মাথায় শেষ সংখ্যাটি আগেই বসে, তাই ফেরানোর সময়টুকু শিকলের পাহারা খোলা থাকে; শেষে আবার বসে
  for (const f of files) for (const line of zlib.gunzipSync(fs.readFileSync(path.join(dir, f))).toString().split('\n')) {
    if (!line) continue; const { t, row } = JSON.parse(line), c = COLS[t].split(' ').filter(k => k in row || k === 'data'); /* পুরনো ব্যাকআপে পরে যোগ হওয়া ঘর থাকে না; সেখানে ডাটাবেসের নিজের মান বসে */ if (t === 'users') row.used = 0; // জায়গার হিসাব trigger নিজে আবার গোনে
    const big = t === 'items' && row.data && row.data.length > 90000, data = row.data; if (big) row.data = data.slice(0, 30000);
    yield `INSERT INTO ${t} (${c.join(',')}) VALUES (${c.map(k => q(row[k])).join(',')});`;
    if (big) for (let i = 30000; i < data.length; i += 30000) yield `UPDATE items SET data=data||${q(data.slice(i, i + 30000))} WHERE user=${q(row.user)} AND kind=${q(row.kind)} AND id=${q(row.id)};`; // D1-এর এক নির্দেশের সীমা ১০০ KB
  }
  yield fs.readFileSync(new URL('../migrations/0005_paka.sql', import.meta.url), 'utf8').split('\n').find(l => l.startsWith('CREATE TRIGGER paka_log_new '));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const s of toSQL(process.argv[2])) console.log(s);
