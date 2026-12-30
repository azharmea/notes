// তারিখের একটাই নিয়ম, সব জায়গায়: দিন/মাস/সাল (৩০/১২/২০২৬)। অ্যাপ, লিঙ্কের পাতা, PDF আর সার্ভার সবাই এখান থেকে নেয়।
// v: সময় (ms), Date বা 'YYYY-MM-DD'; tz না দিলে ফোনের নিজের সময়, 'YYYY-MM-DD' হলে সেটিই; wk = আগে বারের নাম। হিজরি তারিখ এখানে নেই, তা মাসের নামেই থাকে (salat.js)
const LOC = { bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' }, ZERO = { bn: 0x9e6, ar: 0x660 };
const digits = (l, s) => ZERO[l] ? s.replace(/\d/g, d => String.fromCharCode(ZERO[l] + +d)) : s;
export function dmy(l, v, { tz, wk } = {}) {
  const plain = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v), at = plain ? Date.parse(v) : +new Date(v), timeZone = plain ? 'UTC' : tz;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone }).formatToParts(at).map(x => [x.type, x.value])), s = digits(l, `${p.day}/${p.month}/${p.year}`);
  return wk ? `${new Intl.DateTimeFormat(LOC[l], { weekday: 'long', timeZone }).format(at)}${l === 'ar' ? '،' : ','} ${s}` : s;
}
// তারিখের ঘর: ব্রাউজার নিজের ঘরে ফোনের ভাষার ক্রমে দেখায় (12/30/2026), সেটা বদলানো যায় না। তাই আসল ঘরটি স্বচ্ছ, উপরে আমাদের লেখা; চাপলে ফোনের নিজের ক্যালেন্ডারই খোলে
export function dateBox(inp, l) {
  const box = document.createElement('span'), txt = document.createElement('b'), show = () => { const [d, t] = inp.value.split('T'); txt.textContent = d ? dmy(l, d) + (t ? ', ' + new Intl.DateTimeFormat(LOC[l], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(Date.parse(d + 'T' + t.slice(0, 5) + 'Z')) : '') : digits(l, '--/--/----'); };
  box.className = 'dbx'; txt.setAttribute('aria-hidden', 'true'); box.append(inp, txt); for (const k of ['input', 'change']) inp.addEventListener(k, show); show(); return box;
}
