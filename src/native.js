// Android অ্যাপের সঙ্গে সেতু। ব্রাউজারে app = null, তখন এই ফাইলের কিছুই কাজ করে না।
export const app = typeof window !== 'undefined' && window.IlmApp && / IlmDaftarApp\//.test(navigator.userAgent) ? window.IlmApp : null;
export const info = () => { try { return JSON.parse(app.info()); } catch { return {}; } };
// Play Store থেকে বসানো অ্যাপ: গুগলের নিয়মে এখানে দাম, bKash/Nagad বা অন্য পেমেন্টের কোনো কথা দেখানো যাবে না
let shop; export const store = () => shop ??= !!app && !!info().store;
export const call = (f, ...a) => app[f](...a);
// কুরআন পড়ার সময় পর্দা নিজে নেভে না। ফোনের উপর-নিচের বার আর লুকানো হয় না: অনেকে ফেরার বোতাম না পেয়ে অ্যাপই বন্ধ করে দিতেন (মালিকের কথা, ৩০/১২/২০২৬)
let want = false, lock = null;
export const full = async on => { want = on; if (app) { try { if (typeof app.awake === 'function') call('awake', on); else if (!on) call('full', false); } catch {} } try { if (on) lock ||= await navigator.wakeLock?.request('screen'); if (!want) { await lock?.release(); lock = null; } lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; } };
document.addEventListener?.('visibilitychange', () => { if (want && !document.hidden) full(true); });
// Android থেকে উত্তর আসে 'ilm-app' ঘটনায়: { k, v }
export const wait = (f, k, ...a) => new Promise(ok => { const on = e => { if (e.detail?.k !== k) return; removeEventListener('ilm-app', on); ok(e.detail.v); }; addEventListener('ilm-app', on); app[f](...a); });

const clean = n => n.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 90) || 'note';
let turn = Promise.resolve();
// ফাইল টুকরো করে যায়, যাতে বড় PDF-এও মেমোরি না ভরে। how: save (Download ফোল্ডার) বা share
export const send = (blob, name, how) => turn = turn.catch(() => {}).then(async () => {
  app.fileStart(clean(name), blob.type.split(';')[0] || 'application/octet-stream');
  for (let i = 0; i < blob.size; i += 393216) { const u = new Uint8Array(await blob.slice(i, i + 393216).arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode(...u.subarray(j, j + 8192)); app.filePart(btoa(s)); }
  if (!app.fileEnd(how)) throw new Error('file');
});

const rgb = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[,/ ]+/).filter(Boolean).map(Number); return a < .6 ? null : [r, g, b]; };
const base = {}; // ঘর (dialog) খোলা থাকলে পেছনের পাতা ধরা যায় না, তাই শেষ দেখা রঙটিই একটু গাঢ় করে দেওয়া হয়
function under(y) { // পর্দার কিনারায় যা আছে তার রঙ, যাতে উপর-নিচের ফোনের বার অ্যাপেরই অংশ মনে হয়
  let e = document.elementFromPoint(innerWidth / 2, y); const d = [...document.querySelectorAll('dialog[open]')].pop(), r = d?.getBoundingClientRect();
  if (d && (y < r.top || y > r.bottom)) return (base[y < 9] || [20, 30, 86]).map(x => Math.round(x * .55));
  const top = innerWidth < 760 && e?.closest('.top') && document.querySelector('.gl'); if (top && getComputedStyle(top).display !== 'none') e = top; // মাথাটি পেছনের আলাদা স্তরে আঁকা থাকলে
  for (; e; e = e.parentElement) { const c = getComputedStyle(e), g = /gradient/.test(c.backgroundImage) ? rgb(/rgba?\([^)]+\)/.exec(c.backgroundImage)?.[0]) : null, v = g || rgb(c.backgroundColor); if (v) return d ? v : base[y < 9] = v; }
  return [255, 255, 255];
}
let was = '', wait2 = 0;
const paint = () => { wait2 = 0; if (document.hidden) return; const a = under(2), b = under(innerHeight - 3), s = a + '|' + b; if (s === was) return; was = s; app.bars(...a, ...b); };
const soon = () => { if (!wait2) wait2 = setTimeout(paint, 90); };

export function begin(back) {
  if (!app) return;
  document.documentElement.classList.add('app');
  new MutationObserver(soon).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'open', 'data-theme', 'hidden', 'style'] }); addEventListener('resize', soon); addEventListener('transitionend', soon); addEventListener('animationend', soon); soon();
  window.ilmBack = () => { const L = document.querySelectorAll('dialog[open]'), d = L[L.length - 1]; if (d) { if (d.dispatchEvent(new Event('cancel', { cancelable: true })) && d.open) d.close(); return true; } return back(); };
  const share = async ({ title, text, url, files } = {}) => { if (files?.length) return send(files[0], files[0].name, 'share'); app.shareText(title || '', [text, url].filter(Boolean).join('\n')); };
  Object.defineProperty(navigator, 'share', { value: share, configurable: true }); Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
  window.print = () => app.print(document.title);
}
