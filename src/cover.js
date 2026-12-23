// কিতাবের মলাট: চামড়ার বাঁধাইয়ের রং, সোনালি জদওয়াল আর মাঝে বাদামি আকৃতির তুরঞ্জ
import { h } from './ui.js';
import { dirOf } from './editor.js';
export const HIDE = ['#6d2029', '#1e4a3a', '#1c2a6e', '#5b3a21', '#14505a', '#4a2650', '#3d4420', '#7a4a1d', '#2f3646'];
export const hash = s => { let n = 7; for (const c of s) n = (n * 31 + c.codePointAt(0)) >>> 0; return n; };
const TURANJ = 'M30 12C33 23 50 30 50 47S33 71 30 82C27 71 10 64 10 47S27 23 30 12Z';
const art = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 94" fill="none" stroke="currentColor" aria-hidden="true"><path d="${TURANJ}" stroke-width="1.300"/><path d="${TURANJ}" stroke-width=".8" transform="translate(5.400 8.460) scale(.82)" opacity=".7"/><path d="m30 1.500 2.600 3.500L30 8.500 27.400 5zM30 85.500l2.600 3.500-2.600 3.500-2.600-3.500z" fill="currentColor" stroke="none"/></svg>`, 'image/svg+xml').documentElement;
export function cover(b, count, onclick, cls = '') {
  return h('button', { type: 'button', class: 'cover ' + cls, style: `--hide:${HIDE[b.hide || 0]}`, onclick, title: b.book },
    h('span', { class: 'cin' }, h('strong', { dir: dirOf(b.book) || null }, b.book), h('span', { class: 'tj' }, document.importNode(art, true), h('b', {}, count)), h('small', { dir: dirOf(b.author) || null }, b.author || '')));
}
