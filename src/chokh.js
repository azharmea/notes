// চোখ: হিসাবের অঙ্ক ব্যাংকের অ্যাপের মতো ঢাকা থাকে, চোখে চাপলে দেখায়। অ্যাপ থেকে বেরোলে বা পর্দা নিভলে আবার ঢাকে।
// এটি পাশের মানুষের নজর আটকায়, তালা নয়: ফোন যার হাতে সে চোখে চাপতে পারে। তাই কোথাও "তালাবদ্ধ" লেখা যাবে না।
import { icon, h } from './ui.js';
import { lang } from './i18n.js';
let open = !!window.__chokh; const subs = new Set(); // __chokh শুধু পরীক্ষার জন্য
const L = { show: ['অঙ্ক দেখান', 'Show amounts', 'إظهار المبالغ'], hide: ['অঙ্ক ঢাকুন', 'Hide amounts', 'إخفاء المبالغ'] }, say = k => L[k][Math.max(0, ['bn', 'en', 'ar'].indexOf(lang()))];
export const on = () => open;
export const veil = (s, cur = '') => open ? s : (cur ? cur + ' ' : '') + '••••';
export const watch = f => { subs.add(f); return () => subs.delete(f); };
const face = b => { const k = say(open ? 'hide' : 'show'); b.replaceChildren(icon(open ? 'eye' : 'eyeoff')); b.title = k; b.setAttribute('aria-label', k); return b; };
export const eye = () => face(h('button', { type: 'button', class: 'ib chokh', onclick: () => set(!open) }));
export function set(v) { if (v === open) return; open = v; document.querySelectorAll('.chokh').forEach(face); for (const f of [...subs]) f(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) set(false); });
