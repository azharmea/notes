// সার্ভারের ছোট হাতিয়ার
import { scrypt, randomBytes, timingSafeEqual, createHash, randomInt } from 'node:crypto';
import { promisify } from 'node:util';

export class Bad extends Error { constructor(code, status = 400, more = {}) { super(code); this.code = code; this.status = status; this.more = more; } }
export const json = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
export const token = (n = 32) => randomBytes(n).toString('base64url');
export const sha = s => createHash('sha256').update(s).digest('hex');
export const sixDigits = () => String(randomInt(0, 1e6)).padStart(6, '0');

const run = promisify(scrypt), OPT = { N: 16384, r: 8, p: 5, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(pw) { const salt = randomBytes(16); return 's1$' + salt.toString('base64') + '$' + (await run(pw.normalize('NFC'), salt, 32, OPT)).toString('base64'); }
const DUMMY = 's1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(32).toString('base64');
// ব্যবহারকারী না থাকলেও সমান সময় নেয়, যাতে সময় মেপে ইউজারনেম বের করা না যায়
export async function checkPassword(pw, stored) {
  const [, salt, want] = (stored || DUMMY).split('$'), got = await run(String(pw).normalize('NFC'), Buffer.from(salt, 'base64'), 32, OPT);
  return timingSafeEqual(got, Buffer.from(want, 'base64')) && !!stored;
}
// সীমা: নির্দিষ্ট সময়ে সর্বোচ্চ max বার
export async function limit(env, k, max, secs) {
  const now = Date.now();
  const r = await env.DB.prepare('INSERT INTO limits (k,n,until) VALUES (?1,1,?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN until < ?3 THEN 1 ELSE n+1 END, until = CASE WHEN until < ?3 THEN ?2 ELSE until END RETURNING n, until').bind(k, now + secs * 1000, now).first();
  if (r.n > max) throw new Bad('slow', 429, { wait: Math.ceil((r.until - now) / 1000) });
}
export const text = (v, max, min = 0) => { if (typeof v !== 'string') throw new Bad('input'); v = v.normalize('NFC').trim(); if (v.length < min || v.length > max) throw new Bad('input'); return v; };
export const DEFAULTS = {
  freeMB: 100, paidMB: 10240, bkash: '', nagad: '', bank: '', hijri: { BD: -1, SA: 0, IN: -1, PK: -1 },
};
// মেয়াদের তালিকা একটাই; দাম সেটিংসে। months 0 = আজীবন
export const PLANS = [['m1', 1], ['m6', 6], ['y1', 12], ['y2', 24], ['life', 0]];
export const FOREVER = 253370764800000; // ৯৯৯৯ সাল
export async function settings(env) { const r = await env.DB.prepare("SELECT v FROM settings WHERE k='main'").first(); const s = { ...DEFAULTS, ...(r ? JSON.parse(r.v) : {}) }; s.plans = PLANS.map(([id, months]) => ({ id, months, price: s.plans?.find(p => p.id === id)?.price || '' })); return s; }
export const quota = (u, s) => (u.room ?? (u.paid_until > Date.now() ? s.paidMB : s.freeMB)) * 1048576; // room: অ্যাডমিনের দেওয়া আলাদা সীমা
// বাইরের সব লিঙ্কের (নোট, হিসাব, পাকা খাতা) একই ছোট নম্বর: notes.ilmchat.com/Kx7mPq2a. শুরু সবসময় অক্ষর দিয়ে, কারণ সংখ্যা দিয়ে শুরু ঠিকানা আয়াতের।
// ৮-এর কম নয়: লগইন ছাড়া টাকার হিসাব খোলে, ছোট হলে আন্দাজে মেলানো যেত (ভুলের সীমা share.js view-এ)
const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz', A9 = AZ + '23456789';
export const LINK = /^[A-Za-z][A-Za-z0-9]{7}$/;
export async function newLink(env) { for (;;) { const c = Array.from({ length: 8 }, (_, i) => (i ? A9 : AZ)[randomInt(i ? A9.length : AZ.length)]).join(''); if (!await env.DB.prepare('SELECT 1 FROM shares WHERE id=?1 UNION ALL SELECT 1 FROM hlinks WHERE id=?1 UNION ALL SELECT 1 FROM paka WHERE link=?1').bind(c).first()) return c; } }
