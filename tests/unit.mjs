import { fold, foldText, search, mark, distance } from '../src/search.js';
import * as C from '../src/crypto.js';
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const n = (id, title, text) => ({ id, rev: 1, title, text, updated: +id, tags: [], cites: [] });
const N = [n('1', 'নিয়ত', 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ সব আমল নিয়তের উপর নির্ভর করে'), n('2', 'বাজার', 'চাল ৫ কেজি, ডাল, পেঁয়াজ'),
  n('3', 'ধর্ম ও শিক্ষা', 'বাড়ি থেকে দূরে শিক্ষাগ্রহণ'), n('4', 'Résumé Draft', 'Meeting with teacher on Sunday'), n('5', 'القرآن', 'الرَّحْمَٰنِ الرَّحِيمِ وَالصَّلَاة')];
const f = q => search(N, q).map(r => r.note.id).join();
ok(f('الاعمال') === '1', 'হরকত ছাড়া আরবি'); ok(f('الرحمن') === '5', 'খাড়া আলিফ'); ok(f('الصلاه') === '5', 'ة/ه');
ok(f('الأَعمالُ') === '1', 'হরকতসহ খোঁজ'); ok(f('নিওত').includes('1') || f('নীয়ত') === '1', 'ি/ী'); ok(f('পেয়াজ') === '2' || f('পেঁয়াজ') === '2', 'চন্দ্রবিন্দু');
ok(f('পেয়াজ') === '2', 'চন্দ্রবিন্দু ছাড়া'); ok(f('5 কেজি') === '2' && f('٥') === '2', 'তিন রকম সংখ্যা'); ok(f('বারি') === '3', 'ড়/র'); ok(f('সিক্ষা') === '3', 'শ/স');
ok(f('ধরম') === '3', 'যুক্তাক্ষর'); ok(f('resume') === '4', 'accent'); ok(f('techer') === '4', 'ইংরেজি ভুল বানান'); ok(f('নির্ভড়') === '1', 'বাংলা ভুল'); ok(f('xyzzy') === '', 'অমিল');
ok(fold('বাড়ি').out === fold('বাড়ি'.normalize('NFC')).out && fold('বা\u09dcি').out === fold('বাড\u09bcি').out, 'ড় দুই এনকোডিং');
{ const P = 'অআইঈঋএকখডঢণনতৎশষসযজািীুূৃেোৌ্ঁংঃ\u09bc\u09dc\u09dd\u09df০৯।,ءأإآاةهىيیكکـًٌَُِّْٰ٠٩۵ABCéÜñŁß -\n\u200c\u200d😀ﷺ'; let same = true; for (let i = 0; i < 4000; i++) { let s = ''; for (let k = 0; k < 24; k++) s += P[Math.random() * P.length | 0]; if (fold(s).out !== foldText(s)) { same = false; console.log(JSON.stringify([s, fold(s).out, foldText(s)])); break; } } ok(same, 'দ্রুত fold হুবহু একই ফল দেয়'); }
const m = mark(N[0].text, ['الاعمال']); ok(m.some(p => p[1] && p[0].startsWith('الْأَعْمَالُ')), 'হাইলাইট মূল লেখায়'); ok(m.map(p => p[0]).join('') === N[0].text, 'লেখা অক্ষত');
ok(distance('ab', 'ba', 2) === 1, 'অদলবদল');
const { vault, code, key } = await C.createVault('সোনা1234'); const e = await C.encrypt(key, { a: 'গোপন' });
ok(!JSON.stringify(e).includes('গোপন'), 'সাইফারটেক্সট'); ok((await C.decrypt(await C.openVault(vault, 'সোনা1234'), e)).a === 'গোপন', 'পাসওয়ার্ডে খোলে');
ok(await C.openVault(vault, 'ভুল') === null, 'ভুল পাসওয়ার্ড'); const r = await C.resetVault(vault, code.toLowerCase().replaceAll('-', ' '), 'new12345');
ok((await C.decrypt(r.key, e)).a === 'গোপন' && await C.openVault(r.vault, 'new12345') && !await C.openVault(r.vault, 'সোনা1234'), 'রিকভারি কোড'); ok(await C.resetVault(vault, C.newCode(), 'x') === null, 'ভুল কোড');
import { missing } from '../src/i18n.js'; ok(!missing.length, 'তিন ভাষার লেখা পূর্ণ ' + missing);
{ const { calc, answer, total, tally, isTotal } = await import('../src/calc.js'), A = (q, w) => { const g = answer(q); ok(g === w, `হিসাব ${q} ${g}${g === w ? '' : ' (চাই ' + w + ')'}`); };
  A('1+2+8+2+2=', '15'); A('১২+৮=', '২০'); A('٥×٣=', '١٥'); A('মোট 5 + 3 =', ' 8'); A('১. ৫+৩=', '৮'); A('0.1+0.2=', '0.3'); A('১০/৪=', '২.৫'); A('10/3=', '3.3333'); A('(২+৩)×৪=', '২০'); A('500-10%=', '450'); A('২০০*১৫%=', '৩০'); A('২+৩×৪=', '১৪'); A('5-8=', '-3'); A('১,২০,০০০+৫,০০০=', '১,২৫,০০০'); A('1,000,000+1=', '1,000,001'); A('5+3=8+2=', '10'); A('5x3=', '15'); A('-5+2=', '-3'); A('99999*99999=', '9999800001'); A('1/1000000=', '0.000001');
  for (const q of ['=', '5=', 'a=', 'ক+খ=', '5/0=', '5+=', '+=', '২:২৫৫=', '(5+3=', 'E=', 'x=', '5+3', '999999999999999*99=', '1..2+3=', '()=']) A(q, '');
  A('Azhar - 1+2+3+9=', '15'); A('Azhar -1+2=', '3'); A('আজহার-৫+৩=', '৮'); A('করিম – ৫০০-১০%=', '৪৫০'); A('- 5+3=', '8'); A('-5+3=', '-2'); A('ক=-৩+৫=', '২'); A('চাল 5-3=', '2'); A('১ - ৫+৩=', '-১'); A('100000000.05+0=', '100000000.05'); A('Azhar 4+1+-1+4=', '8'); A('one+2+5=', ''); A('1 000+500=', ''); A('৫ টাকা-৩+১=', ''); A('10 5+3=', ''); A('max 5+3=', '8'); A('২ কেজি চাল - ৫০+৬০=', '১১০'); A('২:২৫৫+১=', '');
  const Tt = (l, a, w) => { const g = isTotal(l) ? total(l, a) : 'মোট নয়'; ok(g === w, `মোট ${l} ${g}${g === w ? '' : ' (চাই ' + w + ')'}`); };
  Tt('Total=', ['1+1=2', '7+8=15+2=17', '6+3=9', 'Azhar - 1+2+3+9=15'], '43'); Tt('মোট =', ['চাল ৫ কেজি ৫০০ টাকা', '', 'ডাল - ১২০', 'কথা', 'তেল -৮০.৫'], ' ৭০০.৫'); Tt('মোট খরচ=', ['১. চাল', '২. ডাল ৫০', '৩) তেল ৭০'], '১২০');
  Tt('মোট=', ['৫০০', 'মোট=৫০০', '২০', '৩০'], '৫০'); Tt('সর্বমোট=', ['৫০০', 'মোট=৫০০', '২০', 'মোট=২০'], '৫২০'); Tt('Grand total=', ['5', 'Total=5', '6', 'Total=6'], '11'); Tt('المجموع=', ['٥', '٧'], '١٢'); Tt('মোট=', ['৯৯', null, '১', '২'], '৩');
  Tt('মোট=', ['১,২০,০০০', '৫,০০০'], '১,২৫,০০০'); Tt('total=', ['0.1', '0.2'], '0.3'); Tt('Total=', ['5+3=', '2'], '10'); Tt('Total=', ['লাভ=-50', '80', '-10 ফেরত'], '20'); Tt('Total=', ['24/12/2026', '3:23', 'বাকারা ২:২৫৫', '0576810112', '24-12-2026', '7'], '7'); Tt('Total=', ['কিছু নেই'], ''); Tt('Total=', ['Azhar oneplus 2 plus 5 plus equal', 'Azhar 4+1+-1+4=8', 'Imam 4+2+1+5+6+8=26+120=146'], '154');
  Tt('মোট=', ['চাল ৫ কেজি', 'ডাল ১ ২০০', 'তেল ৩x৫০', 'নুন 2-30', 'ডিম 5+5', 'মাছ ৩ @ ৫০', 'ছাড় ১০%', 'আটা ১,৫০', 'চিনি ৮০'], '৮০'); Tt('মোট=', ['চাল ৫০০ টাকা (২ কেজি)', 'ডাল ৳১২০', 'তেল ১৮০/-', 'নুন ৪০/=', 'মাছ: ৩০০।', 'গোশত ৭০০ টাকা মাত্র', 'চা=২০ টাকা'], '১৮৬০'); Tt('Total=', ['5+3=8+2', '1'], '1'); Tt('Total=', ['99999999.99', '0.01'], '100000000'); Tt('Total=', ['1234567890.25', '0.5'], '1234567890.75');
  { const r = tally('Total=', ['a 2 b', '5', 'কথা', '3:20']); ok(r.used.length === 1 && r.skipped.length === 1 && r.skipped[0][0] === 0, 'বাদ পড়া লাইন জানায়'); }
  { let good = true; for (let i = 0; i < 2000; i++) { const L = [], w = []; for (let k = 0; k < 1 + Math.floor(Math.random() * 40); k++) { const c = Math.floor(Math.random() * 1e8); w.push(c); L.push(['নাম ', 'Azhar - ', '', 'চাল ৫ কেজি '][k % 4] + (c / 100).toFixed(2) + ['', ' টাকা', '/-'][k % 3]); } const c = w.reduce((a, b) => a + b, 0), g = Math.round(+total('Total=', L).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)) * 100); if (g !== c) { good = false; console.log(L, g, c); break; } } ok(good, 'এলোমেলো ২০০০ ফর্দের মোট পয়সা পর্যন্ত মেলে'); }
  Tt('totally=', ['5'], 'মোট নয়'); Tt('মোটা=', ['5'], 'মোট নয়'); Tt('আজ মোট=', ['5'], 'মোট নয়');
  let same = true; const R = n => Math.floor(Math.random() * n); for (let i = 0; i < 5000; i++) { let e = String(R(500)); for (let k = 0; k <= R(5); k++) e += '+-*/'[R(4)] + (R(4) ? 1 + R(99) : `(${1 + R(9)}+${1 + R(9)})`); const w = Function('return ' + e)(), g = calc(e); if (Math.abs(w - g) > 1e-4 && Math.abs(w - g) > Math.abs(w) * 1e-12) { same = false; console.log(e, w, g); break; } } ok(same, 'এলোমেলো ৫০০০ হিসাব মেলে'); }
process.exit(bad ? 1 : 0);
