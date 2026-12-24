// static/quran-1.json বানায়। উৎস (হাতে নামানো, নিচের চারটি ফাইল এক ফোল্ডারে): node data/make-quran.mjs <ফোল্ডার>
//   src-ar.json: npm quran-json@3.1.2-এর dist/quran.json (আরবি, QuranEnc.com-এর মুসহাফ)
//   ben-abubakrzakaria.json, ara-quransimple.json, ara-quranuthmanihaf.json: github.com/fawazahmed0/quran-api (editions)
// আরবি পাঠ বাদশাহ ফাহাদ কমপ্লেক্সের হাফস পাঠের সঙ্গে প্রতি আয়াতে মিলিয়ে তবেই লেখা হয়; একটিও না মিললে থেমে যায়।
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import names from './surah.mjs';
const J = f => JSON.parse(fs.readFileSync(path.join(process.argv[2], f))), ar = J('src-ar.json'), bn = J('ben-abubakrzakaria.json').quran, simple = J('ara-quransimple.json').quran, kf = J('ara-quranuthmanihaf.json').quran;
const same = x => { const t = x.normalize('NFC').replace(/ی/g, 'ي'); return [...t.replace(/\u08f0/g, '\u0657').replace(/\u08f1/g, '\u065e').replace(/\u08f2/g, '\u0656').replace(/[\s\u0640\u200c-\u200f\u2009\u00a0]/g, '')].sort().join('') + '|' + t.replace(/[^\u0621-\u063a\u0641-\u064a\u0671]/g, ''); };
let i = 0; const s = [], a = [], b = [], k = [];
for (const x of ar) {
  const A = [], B = [], K = [];
  for (const v of x.verses) {
    if (same(v.text) !== same(kf[i].text) || bn[i].chapter !== x.id || bn[i].verse !== v.id || simple[i].verse !== v.id) throw new Error(`মেলেনি ${x.id}:${v.id}`);
    A.push(v.text.trim().replace(/\u2009/g, '\u0640')); /* শুধু ২:৭২: সরু ফাঁকের বদলে কাশিদা, যাতে আলিফ ও হামযা ঠিক জায়গায় বসে */ B.push(bn[i].text.replace(/\s*\[\u200c?[০-৯0-9,\s]+।?(\]|(?=।))/g, '').replace(/\s+/g, ' ').trim()); // শুধু টীকার নম্বর বাদ, অনুবাদের একটি শব্দও নয়
    let t = simple[i].text.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/\s+/g, ' ').trim(); if (v.id === 1 && x.id !== 1 && x.id !== 9) t = t.replace(/^\S+ \S+ \S+ \S+ /, ''); // সূরার শুরুর বিসমিল্লাহ
    K.push(t); i++;
  }
  s.push([x.name, ...names[x.id - 1]]); a.push(A); b.push(B); k.push(K);
}
if (i !== 6236 || s.length !== 114) throw new Error('আয়াত সংখ্যা ভুল');
const out = JSON.stringify({ s, a, b, k }); fs.writeFileSync('static/quran-1.json', out);
console.log(i, 'আয়াত', (out.length / 1e6).toFixed(2), 'M', 'আরবি ছাপ', crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex').slice(0, 16));
