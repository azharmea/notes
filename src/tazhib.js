// মুসহাফের অলংকরণ: কালো জমিনে চিকন সোনালি রেখার ফিতা (গিলোশ)। পর্দার মাপ ধরে একবার আঁকা হয়, সব পাতা সেই একটি ছবিই ব্যবহার করে।
// লতাপাতা বা তারা নেই; সবই মসৃণ ঢেউ আর বৃত্তের রেখা।
const f = n => +n.toFixed(2), uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const line = (d, w, o, c = 'url(#g)') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-opacity="${f(o)}" stroke-linecap="round" stroke-linejoin="round"/>`;
// বিন্দুগুলোর ভেতর দিয়ে মসৃণ বাঁক (Catmull-Rom থেকে Bézier), তাই যত বড় পর্দাই হোক রেখা ভাঙা লাগে না
const curve = P => { let d = `M${f(P[0][0])} ${f(P[0][1])}`; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; } return d; };
// ফিতা: k টি রেখা একই ঢেউয়ে, একটু একটু সরে; দুই মাথায় মিলিয়ে সরু হয়ে যায়
function ribbon(L, A, n, k, at, w) {
  let s = ''; const N = Math.max(16, Math.round(n * 8)); for (const g of [1, -1]) for (let j = 0; j < k; j++) { const P = []; for (let i = 0; i <= N; i++) { const t = i / N, e = Math.min(1, Math.sin(Math.PI * t) * 2.2) ** .8; P.push(at(L * t, g * A * e * (1 - j * .62 / k) * Math.sin(2 * Math.PI * n * t + j * .16))); } s += line(curve(P), w, 1 - j * .6 / k); } return s;
}
const ring = (x, y, r, w, o = 1, fill = 'none') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="url(#g)" stroke-width="${f(w)}" stroke-opacity="${o}"/>`;
function seal(x, y, R, w) { // মাঝের গোল: দুই বলয়ের ভেতরে সূক্ষ্ম বুনন
  let s = ring(x, y, R, w * 1.5, 1, '#0b0b0c') + ring(x, y, R * .88, w * .6, .7); for (let j = 0; j < 3; j++) { const P = []; for (let i = 0; i <= 144; i++) { const t = i / 144 * 2 * Math.PI, r = R * (.56 + .24 * Math.cos(16 * t + j * 2 * Math.PI / 3)); P.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } s += line(curve(P), w * .55, .85); }
  return s + ring(x, y, R * .24, w * .8) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * .1)}" fill="${GOLD[1]}"/>`;
}
const GOLD = ['#b98d3e', '#f0d798', '#a87c30'];
const defs = `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100%" y2="100%"><stop offset="0" stop-color="${GOLD[0]}"/><stop offset=".22" stop-color="${GOLD[1]}"/><stop offset=".5" stop-color="${GOLD[2]}"/><stop offset=".78" stop-color="${GOLD[1]}"/><stop offset="1" stop-color="${GOLD[0]}"/></linearGradient></defs>`;
const box = (x, y, w, h, r, sw, fill, o) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}" fill="${fill}" stroke="url(#g)" stroke-width="${f(sw)}" stroke-opacity="${o}"/>`;
const svg = (W, H, g) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}${g}</svg>`);

// W×H পাতা; s পাশের পাড়, b উপর-নিচের পাড়
export function frame(W, H, s, b, P) {
  const u = Math.max(.6, W / 620), R = Math.min(b * .4, W * .055), half = W / 2 - R - s - 5 * u, n = Math.max(3, Math.round(half / Math.max(26, b * 1.5))), ny = Math.max(9, Math.round((H - 2 * b) / (s * 4.6))), mx = (s - 1) / 2;
  let g = `<rect width="${W}" height="${H}" fill="${P.field}"/>`;
  for (const y of [b / 2, H - b / 2]) { if (b > 9) { g += ribbon(half, b * .27, n, 4, (x, v) => [s + x, y + v], u * .75) + ribbon(half, b * .27, n, 4, (x, v) => [W - s - x, y + v], u * .75) + seal(W / 2, y, R, u); } }
  for (const x of [mx, W - mx]) g += ribbon(H - 2 * b, s * .23, ny, 2, (y, v) => [x + v, b + y], u * .75);
  g += box(s - 1.2 * u, b - 1.2 * u, W - 2 * s + 2.4 * u, H - 2 * b + 2.4 * u, 7 * u, u * 2, P.paper, 1) + box(s + 2.6 * u, b + 2.6 * u, W - 2 * s - 5.2 * u, H - 2 * b - 5.2 * u, 4.5 * u, u * .7, 'none', .8);
  return svg(W, H, g);
}
// সূরার নামের ফলক: দুই মাথা গোল, ভেতরে চিকন দ্বিতীয় রেখা
export function plate(W, H, P) {
  const u = Math.max(.6, W / 580), p = 1.4 * u, m = H / 2, r = (H - 2 * p) / 2, w0 = W * .25;
  let g = box(p, p, W - 2 * p, H - 2 * p, r, 1.7 * u, P.field, 1) + box(p + 3.2 * u, p + 3.2 * u, W - 2 * p - 6.4 * u, H - 2 * p - 6.4 * u, r - 3.2 * u, .6 * u, 'none', .75);
  for (const at of [(x, v) => [r * 1.15 + x, m + v], (x, v) => [W - r * 1.15 - x, m + v]]) g += ribbon(w0 - r * .4, H * .17, 3, 3, at, .75 * u); return svg(W, H, g);
}
