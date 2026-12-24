// ফোনের ছবিকে পড়ার যোগ্য করা: ছায়া সমান করে, দানা কমিয়ে, কাগজ সাদা ও কালি কালো করা
export function clean(g, w, h) { // g: ধূসর Uint8Array; নতুন Uint8Array ফেরত
  const s = new Float32Array(w * h), t = new Float32Array(w * h), K = [1, 4, 6, 4, 1]; // হালকা ঝাপসা করলে দানা মরে, অক্ষর থাকে
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -2; k <= 2; k++) v += K[k + 2] * g[y * w + Math.min(w - 1, Math.max(0, x + k))]; t[y * w + x] = v / 16; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -2; k <= 2; k++) v += K[k + 2] * t[Math.min(h - 1, Math.max(0, y + k)) * w + x]; s[y * w + x] = v / 16; }
  const W = w + 1, I = new Float64Array(W * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += s[y * w + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + r; } }
  const R = Math.max(12, Math.round(Math.min(w, h) / 24)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const a = Math.max(0, y - R), b = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) { const c = Math.max(0, x - R), d = Math.min(w, x + R + 1), m = (I[b * W + d] - I[a * W + d] - I[b * W + c] + I[a * W + c]) / ((b - a) * (d - c)), q = s[y * w + x] / (m || 1); out[y * w + x] = q >= .9 ? 255 : q <= .62 ? 0 : Math.round((q - .62) / .28 * 255); } }
  return out;
}
// লেখার সারি কত ডিগ্রি বাঁকা: যে কোণে সারি-মাঝের ফাঁক সবচেয়ে পরিষ্কার, সেটিই ঠিক কোণ
export function skew(b, w, h) {
  const st = Math.max(1, Math.round(w / 700)), pts = []; for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) if (b[y * w + x] < 110) pts.push(x, y);
  if (pts.length < 400) return 0; const score = deg => { const k = Math.tan(deg * Math.PI / 180), n = new Float64Array(Math.ceil((h + w * .2) / st) + 2), o = w * .1; for (let i = 0; i < pts.length; i += 2) { const r = Math.round((pts[i + 1] - pts[i] * k + o) / st); if (r >= 0 && r < n.length) n[r]++; } let s = 0; for (let i = 1; i < n.length; i++) s += (n[i] - n[i - 1]) ** 2; return s; };
  let best = 0, top = score(0) * 1.03; for (let d = -5; d <= 5; d += .5) { const s = score(d); if (s > top) { top = s; best = d; } } for (let d = best - .4; d <= best + .41; d += .1) { const s = score(d); if (s > top) { top = s; best = d; } } return Math.round(best * 10) / 10;
}
