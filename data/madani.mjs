// সাধারণ আরবি বানান থেকে মদিনা মুসহাফের বানান ও চিহ্ন (Q Hafs হরফের জন্য)। দৈনন্দিন দোয়ার src/dua-madani.js এটি থেকে তৈরি: node data/madani.mjs
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const F = '\u064e', D = '\u064f', K = '\u0650', SH = '\u0651', SK = '\u06e1', V = '[\u064b-\u0650\u0656\u0657\u065e]', fix = [
  [/إِلَه/g, 'إِلَٰه'], [/هَذَا/g, 'هَٰذَا'], [/هَذِه/g, 'هَٰذِه'], [/س(ّ?َّ?)مَاوَات/g, 'س$1مَٰوَٰت'], [/الْآ/g, 'الْأٓ']];
export function madani(s) {
  s = s.normalize('NFC').replace(new RegExp(`(${V})${SH}`, 'g'), SH + '$1'); for (const [a, b] of fix) s = s.replace(a, b);
  const w = s.split(' ').map(x => { const m = /^(.*?)([،:]?)$/.exec(x); return { t: m[1], p: m[2] }; });
  w.forEach((x, i) => { // শব্দের ভেতরে
    let t = x.t.replace(/\u0652/g, SK);
    t = t.replace(/^((?:[وف]َ|[بل]ِ|كَ)?)ا(?=.[\u06e1\u0651]|ل[^\u064b-\u0652\u06e1]|لل)/, '$1ٱ').replace(/^آ/, 'ءَا').replace(/([وف]َ)آ/, '$1ءَا');
    t = t.replace(/ى$/, 'ىٰ').replace(new RegExp(`([اٱ]|${D}و|${K}ي)(?=[ءأؤئإ])`, 'g'), (m, a) => a === 'ٱ' ? a : m + 'ٓ').replace(/آ(?!ٓ)/g, 'ـَٔا').replace(new RegExp('ا(?=.' + SH + ')', 'g'), (m, k) => t[k - 1] === F && k > 1 && !/^(?:[وف]َ|كَ)?$/.test(t.slice(0, k)) ? 'آ' : m);
    x.t = t; });
  w.forEach((x, i) => { // পাশের শব্দ দেখে; কমায় থামা ধরা হয়, তবে নুনের মিল ও মদ্দ শুধু না থামলে
    const y = x.p ? null : w[i + 1], n = y?.t[0], halq = /[ءأإهعحغخ]/, wasl = n === 'ٱ';
    if (y && !wasl) {
      if (/نۡ$/.test(x.t)) { if (n === 'ب') x.t = x.t.replace(/نۡ$/, 'نۢ'); else if (!halq.test(n)) x.t = x.t.replace(/ۡ$/, ''); }
      if (/مۡ$/.test(x.t) && (n === 'ب' || n === 'م')) x.t = x.t.replace(/ۡ$/, '');
      const nun = /ن$/.test(x.t) || /[\u064b\u064c\u064d]ا?$/.test(x.t); if (nun && !halq.test(n)) { if (n === 'ب' && !/نۢ$/.test(x.t)) x.t = x.t.replace(/[\u064b\u064c\u064d](ا?)$/, (m, a) => ({ '\u064b': F, '\u064c': D, '\u064d': K })[m[0]] + (m[0] === '\u064d' ? 'ۭ' : 'ۢ') + a); else x.t = x.t.replace(/\u064b(ا?)$/, '\u0657$1').replace(/\u064c$/, '\u065e').replace(/\u064d$/, '\u0656'); }
      if ((nun && /[لرمن]/.test(n) || /م$/.test(x.t) && n === 'م') && y.t[1] !== SH) y.t = y.t[0] + SH + y.t.slice(1);
      if (/[أإء]/.test(n) && /[اىٰ]$|[\u0650]ي$|[\u064f]و$/.test(x.t)) x.t = x.t.replace(/ىٰ$/, 'ىٰٓ').replace(/([اوي])$/, '$1ٓ');
    } else if (wasl) x.t = x.t.replace(/ىٰ$/, 'ى').replace(/نۡ$/, 'نِ');
    if (!wasl && /[\u064e\u064f\u0650]ه[\u064f\u0650]$/.test(x.t) && !/إِلَٰه|وَجۡه|ل[\u064b-\u0651]*ل[\u064b-\u0651]*ه/.test(x.t)) x.t += (x.t.endsWith(D) ? 'ۥ' : 'ۦ') + (y && /[أإء]/.test(n) ? 'ٓ' : ''); });
  // শব্দের ভেতরের নুন
  return w.map(x => x.t.replace(/نۡ(?=ب)/g, 'نۢ').replace(/نۡ(?=[تثجدذزسشصضطظفقك])/g, 'ن') + x.p).join(' ');
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { D: X } = await import('../src/dua-lekha.js'); fs.writeFileSync('src/dua-madani.js', '// তৈরি: node data/madani.mjs. হাতে বদলাবেন না; আরবি বদলান dua-lekha.js-এ\nexport const DM = {\n' + Object.entries(X).map(([k, z]) => `${k}: '${madani(z.ar)}',`).join('\n') + '\n};\n');
}
