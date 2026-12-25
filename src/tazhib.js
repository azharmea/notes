// মুসহাফের অলংকরণ: পান্না-সবুজ জমিনে সোনালি সূক্ষ্ম রেখার বুনন (গিলোশ)। পর্দার মাপ ধরে একবার আঁকা হয়, সব পাতা সেই একটি ছবিই ব্যবহার করে।
// লতাপাতা বা তারা নেই; সবই ঢেউ আর বৃত্তের রেখা।
const f = n => +n.toFixed(2), uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-opacity="${o}"/>`;
// এক দিকে চলা ঢেউয়ের বুনন। L দৈর্ঘ্য, A উচ্চতার অর্ধেক, n পূর্ণ ঢেউ, k কয়টি রেখা
const wave = (L, A, n, ph, at) => { let d = ''; const N = Math.max(24, n * 26); for (let i = 0; i <= N; i++) { const x = L * i / N, [a, b] = at(x, A * Math.sin(2 * Math.PI * n * i / N + ph)); d += (i ? 'L' : 'M') + f(a) + ' ' + f(b); } return d; };
const weave = (L, A, n, k, at, c, w) => { let s = ''; for (let j = 0; j < k; j++) for (const g of [1, -1]) s += line(wave(L, A * g * (1 - j * .8 / k), n, 0, at), c, w, f(1 - j * .5 / k)); return s; };
const rose = (x, y, R, n, c, w) => { let s = ''; for (let j = 0; j < 4; j++) { let d = ''; for (let i = 0; i <= 180; i++) { const t = i / 180 * 2 * Math.PI, r = R * (.68 + .3 * Math.cos(n * t + j * Math.PI / 2)); d += (i ? 'L' : 'M') + f(x + r * Math.cos(t)) + ' ' + f(y + r * Math.sin(t)); } s += line(d + 'Z', c, w, .85); } return s; };
const disc = (x, y, R, P, w) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}" fill="${P.field}" stroke="${P.gold}" stroke-width="${f(w * 1.6)}"/>` + rose(x, y, R * .84, 12, P.gold, w * .8) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * .2)}" fill="${P.gold}"/>`;
const box = (x, y, w, h, r, c, sw, fill = 'none', o = 1) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}" fill="${fill}" stroke="${c}" stroke-width="${f(sw)}" stroke-opacity="${o}"/>`;

// W×H পাতা; s পাশের পাড়, b উপর-নিচের পাড়
export function frame(W, H, s, b, P) {
  const u = Math.max(.55, W / 640), mid = (s - 2) / 2, my = b / 2, nx = Math.max(6, Math.round((W - 2 * s) / Math.max(20, b * 1.25))), ny = Math.max(12, Math.round((H - 2 * b) / (s * 2.1))), R = Math.min(b * .43, W * .06), half = (W - 2 * s) / 2 - R - 2;
  let g = `<rect width="${W}" height="${H}" fill="${P.field}"/>`;
  const n2 = Math.max(2, Math.round(nx / 2)); for (const y of [my, H - my]) { g += weave(half, b * .3, n2, 3, (x, v) => [s + x, y + v], P.gold, u) + weave(half, b * .3, n2, 3, (x, v) => [W - s - x, y + v], P.gold, u); if (b > 9) g += disc(W / 2, y, R, P, u); }
  for (const x of [mid + 1, W - mid - 1]) g += weave(H - 2 * b, s * .25, ny, 2, (y, v) => [x + v, b + y], P.gold, u);
  const c = Math.min(s, b) * .4; if (b > 9) for (const x of [mid + 1, W - mid - 1]) for (const y of [my, H - my]) g += disc(x, y, c, P, u * .9);
  g += box(1.2, 1.2, W - 2.4, H - 2.4, 0, P.gold, u * 1.4, 'none', .8);
  g += box(s - 1, b - 1, W - 2 * s + 2, H - 2 * b + 2, 5 * u, P.gold, u * 2.6, P.paper) + box(s + 3.2 * u, b + 3.2 * u, W - 2 * s - 6.4 * u, H - 2 * b - 6.4 * u, 3 * u, P.gold, u * .8, 'none', .75);
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`);
}
// সূরার নামের ফলক
export function plate(W, H, P) {
  const u = Math.max(.55, W / 600), e = H * .5, p = 1.5 * u, a = p, z = H - p, m = H / 2, cut = H * .2, w0 = W * .27, n = Math.max(3, Math.round((w0 - e) / (H * .75)));
  const lobed = (i, o) => { const L = i, Rr = W - i, t = a + o, d = z - o; return `M${f(L + cut)} ${f(t)}H${f(Rr - cut)}Q${f(Rr - cut)} ${f(t + cut)} ${f(Rr)} ${f(t + cut)}V${f(d - cut)}Q${f(Rr - cut)} ${f(d - cut)} ${f(Rr - cut)} ${f(d)}H${f(L + cut)}Q${f(L + cut)} ${f(d - cut)} ${f(L)} ${f(d - cut)}V${f(t + cut)}Q${f(L + cut)} ${f(t + cut)} ${f(L + cut)} ${f(t)}Z`; };
  let g = `<path d="${lobed(p, 0)}" fill="${P.field}" stroke="${P.gold}" stroke-width="${f(1.8 * u)}"/>` + line(lobed(p + 3 * u, 3 * u), P.gold, .7 * u, .8);
  for (const at of [(x, v) => [e * 1.25 + x, m + v], (x, v) => [W - e * 1.25 - x, m + v]]) g += weave(w0 - e, H * .2, n, 3, at, P.gold, .8 * u);
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`);
}
