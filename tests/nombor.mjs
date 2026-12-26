// নোটের নম্বর মেলানোর নিয়ম
import { merge, same, asked, clean } from '../src/nombor.js';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const srv = { top: 3, ids: { a: 1, b: 2, c: 3 } };
let m = merge({ top: 4, ids: { a: 1, b: 2, x: 3, y: 4 } }, srv); ok(m.ids.a === 1 && m.ids.c === 3 && m.ids.x === 5 && m.ids.y === 4 && m.top === 5, 'সার্ভারের নম্বর বদলায় না, মিলে যাওয়াটি নতুন পায়');
ok(new Set(Object.values(m.ids)).size === Object.keys(m.ids).length, 'দুটি নোটের এক নম্বর নয়'); ok(same(merge(m, m), m) && same(merge(srv, m), m), 'আবার মেলালে কিছু বদলায় না'); ok(merge({ top: 9, ids: {} }, srv).top === 9, 'মোছা নোটের নম্বর আবার দেওয়া হয় না');
ok(JSON.stringify(clean({ top: 'x', ids: { a: -1, 'b c': 2, d: 1.5, e: 7 } })) === '{"top":7,"ids":{"e":7}}', 'ভাঙা তথ্য বাদ');
ok(asked('নোট ১২') === 12 && asked('নোট নাম্বার ১২') === 12 && asked('note 12') === 12 && asked('ملاحظة ١٢') === 12 && asked('#12') === 12 && asked('১২') === 12 && !asked('২:২৫৫') && !asked('নোট') && !asked('kinder 3'), 'খোঁজার লেখা');
process.exit(bad ? 1 : 0);
