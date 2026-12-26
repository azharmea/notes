// নড়াচড়া: একটি নিয়ম, যা চাপা হলো সেটাই বড় হয়ে পাতা হয়, আর বন্ধ করলে সেখানেই ফিরে যায়।
// ব্রাউজারের View Transition দিয়ে; না থাকলে বা মানুষ নড়াচড়া কমাতে বললে সব সঙ্গে সঙ্গেই হয়।
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let live = null;
const name = (e, n) => { if (e) e.style.viewTransitionName = n; };
export const inside = e => { if (!e?.isConnected) return null; const r = e.getBoundingClientRect(); return r.width && r.bottom > 40 && r.top < innerHeight - 40 ? e : null; };
// from: এখনকার যে জিনিসটি বদলাবে; to(): বদলের পর সেটি কোথায়। f চলার পর ফেরত আসে, নড়াচড়া শেষ হওয়ার জন্য বসে থাকে না
export async function morph(kind, from, f, to) {
  from = inside(from); if (calm() || !document.startViewTransition || document.hidden || kind !== 'tab' && !from) return f();
  live?.skipTransition(); const R = document.documentElement; name(from, 'patra'); R.dataset.go = kind; let end = null, bad = null;
  const v = live = document.startViewTransition(async () => { name(from, ''); try { await f(); } catch (e) { bad = e; } end = inside(to?.()); if (live === v) name(end, 'patra'); });
  v.ready.catch(() => {}); v.finished.catch(() => {}).finally(() => { name(end, ''); if (live === v) { live = null; delete R.dataset.go; } }); await v.updateCallbackDone.catch(() => {}); if (bad) throw bad;
}
// ঘর বন্ধ হলে হঠাৎ উবে না গিয়ে নেমে যায়। আসল ঘরটি সঙ্গে সঙ্গেই বন্ধ; এটি তার ছায়া, কোনো চাপ ধরে না
export function bye(d, r) {
  if (calm() || document.hidden || !r?.width) return; const g = document.createElement('div'), b = d.querySelector('.dbody'), y = b?.scrollTop || 0; g.className = d.className + ' bye'; g.dir = document.dir; g.inert = true; g.setAttribute('aria-hidden', 'true'); Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', translate: d.style.translate });
  g.append(...[...d.childNodes].map(x => x.cloneNode(true))); for (const e of g.querySelectorAll('[id]')) e.removeAttribute('id'); document.body.append(g); if (y) g.querySelector('.dbody').scrollTop = y; setTimeout(() => g.remove(), 190);
}
// টেনে বন্ধ: axis 'y' নিচে, 'x' পাশে। hold: যেখানে ধরলে টানা যায়
export function pull(el, hold, axis, sign, done) {
  let a = 0, b = 0, at = 0, d = 0, on = false, id = null; const end = ok => { if (id == null) return; id = null; if (!on) return; on = false; el.classList.remove('drag'); const v = d / Math.max(1, performance.now() - at); if (ok && (d > (axis === 'y' ? 110 : 90) || d > 30 && v > .55)) done(); else el.style.translate = ''; };
  hold.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || e.target.closest('input,textarea,select,button.sw')) return; id = e.pointerId; a = e.clientX; b = e.clientY; at = performance.now(); d = 0; on = false; });
  hold.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const x = e.clientX - a, y = e.clientY - b, m = axis === 'y' ? y : x * sign, o = axis === 'y' ? Math.abs(x) : Math.abs(y); if (!on) { if (Math.max(Math.abs(m), o) < 9) return; if (m < 9 || o > m) { id = null; return; } on = true; el.classList.add('drag'); try { hold.setPointerCapture(id); } catch {} } d = Math.max(0, m); el.style.translate = axis === 'y' ? `0 ${d}px` : `${d * sign}px 0`; });
  hold.addEventListener('pointerup', () => end(true)); hold.addEventListener('pointercancel', () => end(false));
}
