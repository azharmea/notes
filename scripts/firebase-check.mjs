// FIREBASE_KEY ঠিক কি না: চাবি পড়া, Google-এর অনুমতি, আর validate_only পাঠানো (কোনো ফোনে যায় না)
import { account, access, send } from '../server/fcm.js';
const say = m => { console.log('::warning::Firebase: ' + m); process.exit(1); }, env = process.env;
if (!account(env)) say('FIREBASE_KEY-তে গোপন চাবির ফাইলের পুরো লেখা নেই (শুরু { শেষ })');
try { await access(env); } catch (e) { say('Google চাবিটি মানেনি: ' + String(e.message).slice(0, 60)); }
if (await send(env, { topic: 'khobor-bn' }, { k: 'test' }, { dry: true }) !== 'ok') say('চাবি ঠিক, কিন্তু Cloud Messaging API চালু নেই');
console.log('Firebase-এর চাবি ঠিক আছে');
