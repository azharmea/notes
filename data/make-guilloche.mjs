// AZ Group-এর গিলোশে রোজেট (আমানাহ ভল্টের ধাঁচ): সূত্রে আঁকা, ছবি নয়। চালালে src/guilloche.css নতুন হয়।
// প্রতিটি বলয়ের একটি রেখা আঁকা হয়, বাকিগুলো সেটিরই ঘোরানো কপি (<use>), তাই ফাইল ছোট।
import fs from 'node:fs';
const T = Math.PI * 2, C = 500; let id = 0;
const band = (R, amp, n, k, amp2, w, o) => { // n ঢেউ, k রেখা
  const S = n * 10, g = 'g' + id++; let d = '';
  for (let i = 0; i < S; i++) { const a = T * i / S, r = R + amp * Math.sin(n * a) + amp2 * Math.sin(n / 2 * a); d += (i ? 'L' : 'M') + (C + r * Math.sin(a)).toFixed(0) + ' ' + (C - r * Math.cos(a)).toFixed(0); }
  return `<g stroke-width='${w}' opacity='${o}'><path id='${g}' d='${d}Z'/>` + Array.from({ length: k - 1 }, (_, j) => `<use href='#${g}' transform='rotate(${(360 / n * 2 * (j + 1) / k).toFixed(2)} 500 500)'/>`).join('') + '</g>';
};
const ring = (r, w = 1.4) => `<circle cx='500' cy='500' r='${r}' stroke-width='${w}'/>`;
const art = c => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 1000' fill='none' stroke='${c}'>${ring(492)}${ring(484, .8)}${band(436, 40, 24, 8, 8, 1.3, .95)}${ring(386, .8)}${band(306, 66, 12, 12, 14, 1.2, .85)}${ring(228)}${ring(222, .8)}${band(152, 58, 12, 10, 10, 1.2, .95)}${ring(82, .8)}${band(56, 22, 12, 6, 0, 1.2, 1)}</svg>`;
const url = c => `url("data:image/svg+xml,${art(c).replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
fs.writeFileSync('src/guilloche.css', `/* data/make-guilloche.mjs বানায়; হাতে বদলাবেন না */\n:root{--ros:${url('#e2bd66')};--ros2:${url('#a97a1f')}}\n`);
console.log((fs.statSync('src/guilloche.css').size / 1024).toFixed(1), 'KB');
