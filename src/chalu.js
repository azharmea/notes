// এখন কী বাজছে: একসঙ্গে দুটি আওয়াজ চলে না, আর ফোনের নোটিফিকেশন, লক-পর্দা ও হেডফোনের বোতাম থেকে থামানো-চালানো যায়।
// ব্রাউজারে navigator.mediaSession; নিজের Android অ্যাপে WebView এটি দেখায় না, তাই সেতুর media() দিয়ে নিজের নোটিফিকেশন (Chalu.java)
import * as N from './native.js';
let who = '', act = {}, last = '';
const native = () => N.app && typeof N.app.media === 'function', MS = () => navigator.mediaSession;
const run = k => { const f = k === 'play' || k === 'pause' ? act.toggle : act[k]; if (!f || k === 'play' && act.on() || k === 'pause' && !act.on()) return; f(); };
addEventListener('ilm-app', e => { if (e.detail?.k === 'media') run(e.detail.v); });
// a: { on(), toggle, next, prev, stop }। অন্য কিছু আগে চলতে থাকলে সেটি থামে
export function take(w, a) {
  if (who && who !== w) { const s = act.stop; who = ''; s?.(); } who = w; act = a; if (native()) return;
  const m = MS(); if (m) for (const [k, f] of [['play', 'play'], ['pause', 'pause'], ['nexttrack', 'next'], ['previoustrack', 'prev'], ['stop', 'stop']]) try { m.setActionHandler(k, act[f] || f === 'play' || f === 'pause' ? () => run(f) : null); } catch {}
}
export function show(w, title, sub) {
  if (w !== who) return; const on = act.on(), k = [title, sub, on].join('|'); if (k === last) return; last = k;
  if (native()) { try { if (on && w === 'quran' && typeof N.app.park === 'function') N.call('park', title, sub); N.call('media', title, sub, on); } catch {} return; } // park: থামলেও নোটিফিকেশনে কুরআনের ঘরটি থেকে যায়
  const m = MS(); if (!m) return; try { m.metadata = new MediaMetadata({ title, artist: sub, album: 'ইলম দফতর', artwork: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }); m.playbackState = on ? 'playing' : 'paused'; } catch {}
}
export function off(w) { if (w !== who) return; who = last = ''; act = {}; if (native()) { try { N.call('mediaOff'); } catch {} return; } const m = MS(); if (m) try { m.metadata = null; m.playbackState = 'none'; } catch {} }
