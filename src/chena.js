// লেখা থেকে আয়াত চেনা: অ্যাপ (tilawat.js) ও শেয়ার পাতা (server/share.js) একই নিয়মে।
// লেখা হুবহু মিললে তবেই আয়াত ধরা হয়; আন্দাজে অন্য আয়াতের আওয়াজ কখনো নয়
export const flat = s => s.normalize('NFC').replace(/[\s\u0640\u200b-\u200f]/g, '');
const dig = s => +s.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660);
// find(ঘন লেখা) -> [[সূরা, আয়াত]]; names(সূরা) -> [বাংলা, আরবি, English]। ফেরত [[s, v]] (০ থেকে), একটিও না মিললে []
export function chena(text, note, find, names) {
  const out = [], parts = text.split(/﴿\s*([٠-٩]+)\s*﴾/);
  for (let i = 0; i < parts.length; i += 2) {
    const k = flat(parts[i]); if (!k) continue; let c = find(k) || []; if (parts[i + 1]) c = c.filter(x => x[1] === dig(parts[i + 1]) - 1);
    if (c.length > 1) { const p = out.at(-1), near = c.filter(x => { if (p) return x[0] === p[0] && x[1] === p[1] + 1; const [b, a, e] = names(x[0]); return [b + ',', a + '،', e + ','].some(n => (' ' + note).includes(' ' + n)); }); if (near.length !== 1) return []; c = near; }
    if (!c.length) return []; out.push(c[0]);
  }
  return out;
}
