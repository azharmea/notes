// নোটের নিজের লেখায় চলতি আয়াত ও শব্দ রঙিন করা। CSS Custom Highlight দিয়ে, তাই নোটের লেখা বা গঠনে কোনো ছোঁয়া লাগে না।
// ব্রাউজারে সুবিধাটি না থাকলে, বা নোটের শব্দ গোনায় না মিললে চুপচাপ বাদ; নিচের ঘরে সব ঠিকই চলে।
const can = typeof Highlight === 'function' && !!CSS.highlights; let N = null;
const clean = ar => ar.replace(/۞/g, '').trim().split(/\s+/);
function ranges(el, xs) {
  const T = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.cite') ? 2 : 1 }); let text = '', last = null;
  for (let n; n = w.nextNode();) { const p = n.parentElement.closest('p,div,blockquote'); if (last && p !== last) text += ' '; last = p; T.push([text.length, n]); text += n.data; }
  const raw = text.replace(/﴿[^﴾]*﴾|۞/g, m => ' '.repeat(m.length)), W = [...raw.matchAll(/\S+/g)], need = xs.map(x => clean(x.ar).length); if (!T.length || W.length !== need.reduce((a, b) => a + b, 0)) return null;
  const spot = (i, end) => { let k = T.length - 1; while (k && (end ? T[k][0] >= i : T[k][0] > i)) k--; return [T[k][1], Math.min(i - T[k][0], T[k][1].data.length)]; };
  const R = W.map(m => { const r = new Range(); r.setStart(...spot(m.index)); r.setEnd(...spot(m.index + m[0].length, true)); return r; }); let i = 0; return need.map(n => R.slice(i, i += n));
}
// এক চাপে বহু আয়াতের উদ্ধৃতি: আঙুল কোন আয়াতে
export function hitOf(el, xs, e) { const R = xs.length > 1 && ranges(el, xs); if (!R) return 0; let best = 0, d = 1e9; R.forEach((a, i) => a.forEach(r => { for (const c of r.getClientRects()) { const y = Math.max(c.top - e.clientY, e.clientY - c.bottom, 0) * 4 + Math.max(c.left - e.clientX, e.clientX - c.right, 0); if (y < d) { d = y; best = i; } } })); return best; }
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const roll = el => { for (let e = el.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return document.scrollingElement; };
// যা চলছে তা নিচের ঘরের আড়ালে পড়লে নোটটি ততটুকু সরে
function show(r, low) { if (N.off) return; const b = r.getBoundingClientRect(), top = Math.max(0, N.box === document.scrollingElement ? 0 : N.box.getBoundingClientRect().top) + 70; if (!b.height || low - top < 60) return; if (b.bottom > low - 14 || b.top < top) N.box.scrollBy({ top: b.top - top - Math.min(40, (low - top) / 4), behavior: calm() }); }
const rest = () => { if (N) N.off = true; }; // নিজে সরিয়ে অন্য জায়গা পড়লে আর টানাটানি নয়; আবার আয়াতে চাপলে সঙ্গে চলে
export const along = () => { if (N) N.off = false; };
export const bottom = () => N && N.box !== document.scrollingElement ? N.box.getBoundingClientRect().bottom : innerHeight;
export function trace(el, xs, low) { wipe(); const R = ranges(el, xs); N = R && { xs, R, low, box: roll(el) }; if (N) for (const e of ['wheel', 'touchmove']) N.box.addEventListener(e, rest, { passive: true }); if (N) requestAnimationFrame(() => N && N.R[0][0] && show(el, low() ?? innerHeight)); }
export function ink(x) { if (!N || !can) return; const R = x && N.R[N.xs.indexOf(x)]; if (!R) { CSS.highlights.delete('ilm-aya'); return; } const r = new Range(); r.setStart(R[0].startContainer, R[0].startOffset); r.setEnd(R.at(-1).endContainer, R.at(-1).endOffset); CSS.highlights.set('ilm-aya', new Highlight(r)); if (N.last !== x) { N.last = x; show(R[0], N.low() ?? innerHeight); } }
export function glow(x, a, b, low) { if (!N || !can) return; const R = x && N.R[N.xs.indexOf(x)]?.slice(a, b + 1); if (!R?.length) { CSS.highlights.delete('ilm-word'); return; } const H = new Highlight(...R); H.priority = 1; CSS.highlights.set('ilm-word', H); show(R[0], low); }
export function wipe() { if (N) for (const e of ['wheel', 'touchmove']) N.box.removeEventListener(e, rest); N = null; if (can) for (const k of ['ilm-aya', 'ilm-word']) CSS.highlights.delete(k); }
