// নামাজের সময় ও হিজরি তারিখ। সব হিসাব ডিভাইসেই হয়; জায়গার তথ্য কোথাও পাঠানো হয় না।
import { Coordinates, CalculationMethod, PrayerTimes, Madhab, HighLatitudeRule } from 'adhan';
import { CITIES } from './cities.js';
import { t, num as fmt } from './i18n.js';
import { h, icon, sheet, toast } from './ui.js';
import * as N from './native.js';

export const KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const METHODS = ['UmmAlQura', 'Karachi', 'Egyptian', 'MuslimWorldLeague', 'Dubai', 'Kuwait', 'Qatar', 'Singapore', 'Turkey', 'NorthAmerica'];
const SOUTH = ['BD', 'IN', 'PK', 'LK', 'NP', 'MV', 'AF'], ZONES = { SA: /Riyadh|Aden/, BD: /Dhaka/, IN: /Kolkata|Calcutta/, PK: /Karachi/, AE: /Dubai/, OM: /Muscat/, QA: /Qatar/, BH: /Bahrain/, KW: /Kuwait/, EG: /Cairo|Khartoum|Tripoli/, TR: /Istanbul/, MY: /Kuala_Lumpur|Brunei/, SG: /Singapore/, ID: /Jakarta|Makassar|Jayapura/, US: /^America\// };
export const zoneCountry = z => Object.keys(ZONES).find(k => ZONES[k].test(z)) || '';
const byCountry = c => SOUTH.includes(c) ? 'Karachi' : { SA: 'UmmAlQura', BH: 'UmmAlQura', OM: 'UmmAlQura', AE: 'Dubai', QA: 'Qatar', KW: 'Kuwait', EG: 'Egyptian', JO: 'Egyptian', IQ: 'Egyptian', PS: 'Egyptian', TR: 'Turkey', MY: 'Singapore', SG: 'Singapore', ID: 'Singapore', US: 'NorthAmerica', CA: 'NorthAmerica' }[c] || 'MuslimWorldLeague';
// বাংলাদেশের প্রকাশিত সূচিতে সতর্কতার জন্য কয়েক মিনিট বাড়ানো থাকে; সেটাই ধরা হয়
const CARE = { BD: [3, 3, 0, 3, 3] }, NONE = [0, 0, 0, 0, 0];
const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';

const P = { city: null, method: '', asr: '', adj: [...NONE], on: [true, true, true, true, true], notify: false, hij: 0, show: true };
try { const x = JSON.parse(localStorage.getItem('ilm-salat') || '{}'); for (const k in P) if (k in x) P[k] = x[k]; } catch {}
let shift = {}; try { shift = JSON.parse(localStorage.getItem('ilm-hijri') || '{}'); } catch {}
const keep = () => { try { localStorage.setItem('ilm-salat', JSON.stringify(P)); } catch {} draw(); plan(); };
export const shown = () => P.show;

// জায়গা না বাছা পর্যন্ত ফোনের সময়-অঞ্চল দেখে শহর আন্দাজ করা হয়, আর সেটা যে আন্দাজ তা লেখাও থাকে
export function place(p = P, zone = here()) {
  if (p.city) return p.city; const c = zoneCountry(zone), x = CITIES.find(c => c[6] === zone) || CITIES.find(x => x[3] === c) || CITIES[0];
  return { n: [x[1], x[2], x[0]], c: x[3], lat: x[4], lon: x[5], z: x[6], guess: true };
}
const dayIn = (d, z) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(x => [x.type, x.value])); return new Date(+p.year, p.month - 1, +p.day, 12); };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

const HM = [['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জুমাদাল উলা', 'জুমাদাল উখরা', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'], ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'], ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah']];
export const offset = (c, sh = shift) => Number.isInteger(sh[c]) ? sh[c] : SOUTH.includes(c) ? -1 : 0;
export function hijri(day, c, own = P.hij, sh = shift) {
  const x = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(plus(day, offset(c, sh) + own)).map(x => [x.type, parseInt(x.value)]));
  return { d: x.day, m: x.month, y: x.year || x.relatedYear };
}
const li = () => ({ ar: 1, en: 2 })[document.documentElement.lang] || 0, num = n => String(n).replace(/\d/g, d => fmt(+d)); // সাল ও সময়ে কমা বসে না
export const hijriText = (day, c) => { const x = hijri(day, c); return `${num(x.d)} ${HM[li()][x.m - 1]} ${num(x.y)}`; };

// একদিনের পাঁচ ওয়াক্ত (আর সূর্যোদয়)। day: ঐ শহরের তারিখ
export function times(day, pl = place(), p = P) {
  const at = new Coordinates(pl.lat, pl.lon), c = pl.c || zoneCountry(pl.z), m = p.method || byCountry(c), k = CalculationMethod[m]();
  k.madhab = (p.asr || (SOUTH.includes(c) ? 'hanafi' : 'shafi')) === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi; k.highLatitudeRule = HighLatitudeRule.recommended(at);
  if (m === 'UmmAlQura' && hijri(day, c, 0).m === 9) k.ishaInterval = 120; // রমজানে উম্মুল কুরায় এশা মাগরিবের দুই ঘণ্টা পর
  const x = new PrayerTimes(at, day, k), care = CARE[c] || NONE, o = { sunrise: x.sunrise };
  KEYS.forEach((key, i) => { o[key] = new Date(x[key].getTime() + (care[i] + (p.adj[i] || 0)) * 6e4); }); return o;
}
export const clock = (d, z) => new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(d).filter(x => /hour|minute|literal/.test(x.type)).map(x => x.value).join('').trim().replace(/\d/g, num);
const label = (k, d) => k === 'dhuhr' && d.getDay() === 5 ? t('jumua') : t(k);
export function next(now = new Date(), pl = place(), p = P) {
  const day = dayIn(now, pl.z);
  for (let i = 0; i < 2; i++) { const d = plus(day, i), x = times(d, pl, p); for (const k of KEYS) if (x[k] > now) return { k, at: x[k], day: d }; }
}
const left = ms => { const m = Math.ceil(ms / 6e4), a = Math.floor(m / 60), b = m % 60; return [a && `${num(a)} ${t('hrS')}`, (b || !a) && `${num(b)} ${t('mnS')}`].filter(Boolean).join(' '); };

/* ---------- উপরের এক লাইন ---------- */
const strips = new Set();
export function strip(cls = '') { const e = h('button', { type: 'button', class: 'nmz ' + cls, onclick: open }); strips.add(e); fill(e); return e; }
function fill(e) {
  e.hidden = !P.show; if (!P.show) return; const pl = place(), now = new Date();
  try { const n = next(now, pl), a = hijriText(dayIn(now, pl.z), pl.c || zoneCountry(pl.z)), b = `${label(n.k, n.day)} ${clock(n.at, pl.z)}`, c = left(n.at - now) + ' ' + t('leftS'); if (e.dataset.v === a + b + c) return; e.dataset.v = a + b + c; e.replaceChildren(h('i', {}, icon('moon')), h('span', {}, a), h('b', {}, b), h('small', {}, c)); e.setAttribute('aria-label', `${a}. ${b}, ${c}`); } catch (x) { console.error(x); e.hidden = true; }
}
export function draw() { for (const e of strips) e.isConnected || !e.dataset.v ? fill(e) : strips.delete(e); }
setInterval(() => document.hidden || draw(), 15000); document.addEventListener('visibilitychange', () => document.hidden || draw());

/* ---------- পুরো পাতা ---------- */
let repaint = null;
export function open() {
  if (repaint) return; const box = h('div', { class: 'nmzs' }); let day = 0;
  const paint = () => {
    const pl = place(), now = new Date(), d = plus(dayIn(now, pl.z), day), x = times(d, pl), n = next(now, pl), c = pl.c || zoneCountry(pl.z), who = pl.n ? pl.n[li()] : t('myPlace');
    const nav = (dir, l) => h('button', { type: 'button', class: 'ib' + (dir < 0 ? '' : ' fwd'), 'aria-label': l, title: l, onclick: () => { day += dir; paint(); } }, icon('back'));
    const row = k => { const i = KEYS.indexOf(k), nx = n.k === k && +n.day === +d; return h('li', { class: nx ? 'nx' : null }, h('span', {}, label(k, d), nx ? h('small', {}, left(n.at - now) + ' ' + t('leftS')) : null), h('b', {}, clock(x[k], pl.z)), P.notify && i >= 0 ? h('button', { type: 'button', class: 'bell', 'aria-pressed': String(P.on[i]), 'aria-label': `${t(k)}: ${t('nmzNote')}`, onclick: () => { P.on[i] = !P.on[i]; keep(); paint(); } }, icon(P.on[i] ? 'bell' : 'belloff')) : null); };
    box.replaceChildren(h('div', { class: 'nday' }, nav(-1, t('dayBack')), h('div', {}, h('strong', {}, hijriText(d, c)), h('span', {}, new Intl.DateTimeFormat({ bn: 'bn-BD', ar: 'ar-SA-u-ca-gregory', en: 'en-GB' }[document.documentElement.lang], { weekday: 'long', day: 'numeric', month: 'long' }).format(d))), nav(1, t('dayNext'))),
      h('button', { type: 'button', class: 'nplace', onclick: pick }, icon('pinmap'), h('span', {}, who, pl.guess ? h('small', {}, t('guess')) : null), h('em', {}, t('cityCh'))),
      h('ul', { class: 'ntab' }, ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(row)), bells(), tune(paint, c));
  };
  const bells = () => !N.app ? h('p', { class: 'nhint' }, t(/iPhone|iPad/.test(navigator.userAgent) ? 'nmzIos' : 'nmzWeb')) : h('div', { class: 'nbell' }, h('div', {}, h('strong', {}, t('nmzNote')), h('p', {}, t('nmzWhy'))), h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': String(P.notify), 'aria-label': t('nmzNote'), onclick: async () => { if (P.notify) P.notify = false; else if (await allow()) P.notify = true; else toast(t('nmzNo')); keep(); paint(); } }), P.notify ? trouble() : null);
  const trouble = () => { const s = N.info(), go = (k, f) => h('div', { class: 'nfix' }, h('p', {}, t(k)), h('button', { type: 'button', class: 'plain', onclick: () => N.call(f) }, t('fixIt'))); return [s.notif ? null : go('fixNotif', 'askNotif'), s.exact ? null : go('fixExact', 'askExact'), s.battery ? null : go('fixBatt', 'askBattery'), h('button', { type: 'button', class: 'lk', onclick: () => { N.call('test', t('testT'), t('testB')); toast(t('testSoon')); } }, t('testN'))]; };
  sheet(t('nmz'), box, { class: 'side-sheet nmzd', onclose: () => { repaint = null; removeEventListener('ilm-app', paint); } }); repaint = paint; addEventListener('ilm-app', paint); paint();
}
const allow = async () => { if (N.info().notif) return true; return N.wait('askNotif', 'notif'); };
function tune(paint, c) {
  const set = (k, v) => { P[k] = v; keep(); paint(); }, seg = (l, cur, opts, f) => h('div', { class: 'seg', role: 'group', 'aria-label': l }, opts.map(([v, x]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: () => f(v) }, x)));
  const step = (l, v, f, lo, hi) => h('div', { class: 'nstep' }, h('span', {}, l), h('button', { type: 'button', 'aria-label': l + ' −', disabled: v <= lo, onclick: () => f(v - 1) }, '−'), h('b', { dir: 'ltr' }, (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v))), h('button', { type: 'button', 'aria-label': l + ' +', disabled: v >= hi, onclick: () => f(v + 1) }, '+'));
  const open = document.querySelector('.ntune')?.open;
  return h('details', { class: 'ntune', open: open || null }, h('summary', {}, t('nmzSet')),
    h('h3', {}, t('asrT')), seg(t('asrT'), P.asr || (SOUTH.includes(c) ? 'hanafi' : 'shafi'), [['shafi', t('asrS')], ['hanafi', t('asrH')]], v => set('asr', v)),
    h('h3', {}, t('methT')), h('select', { 'aria-label': t('methT'), onchange: e => set('method', e.target.value) }, h('option', { value: '', selected: !P.method }, `${t('autoM')} (${t('m_' + byCountry(c))})`), METHODS.map(m => h('option', { value: m, selected: P.method === m }, t('m_' + m)))),
    h('h3', {}, t('adjT')), h('p', {}, t('adjWhy')), KEYS.map((k, i) => step(t(k), P.adj[i] || 0, v => { P.adj[i] = v; keep(); paint(); }, -30, 30)),
    h('h3', {}, t('hijT')), h('p', {}, t('hijWhy')), step(t('hijDay'), P.hij, v => set('hij', v), -2, 2),
    h('label', { class: 'nshow' }, h('input', { type: 'checkbox', checked: P.show || null, onchange: e => set('show', e.target.checked) }), h('span', {}, t('nmzShow'))));
}
function pick() {
  const list = h('ul', { class: 'ncity' }), q = h('input', { type: 'search', dir: 'auto', autocomplete: 'off', placeholder: t('cityFind'), 'aria-label': t('cityFind'), oninput: () => show() }), say = h('p', { class: 'nhint', role: 'status' });
  const choose = city => { P.city = city; keep(); d.close(); repaint?.(); }, L = li(), near = place().c;
  const show = () => { const w = q.value.trim().toLowerCase(), R = CITIES.filter(x => !w || x.slice(0, 3).some(n => n.toLowerCase().includes(w))).sort((a, b) => (b[3] === near) - (a[3] === near)); list.replaceChildren(...R.map(x => h('li', {}, h('button', { type: 'button', onclick: () => choose({ n: [x[1], x[2], x[0]], c: x[3], lat: x[4], lon: x[5], z: x[6] }) }, [x[1], x[2], x[0]][L])))); if (!R.length) list.replaceChildren(h('li', { class: 'none' }, t('cityNone'))); };
  const gps = h('button', { type: 'button', class: 'plain ngps', onclick: () => { gps.disabled = true; say.textContent = t('gpsing'); navigator.geolocation.getCurrentPosition(p => { const lat = +p.coords.latitude.toFixed(2), lon = +p.coords.longitude.toFixed(2), z = here(), n = CITIES.map(x => [x, Math.hypot(x[4] - lat, (x[5] - lon) * Math.cos(lat / 57.3)) * 111]).sort((a, b) => a[1] - b[1])[0], x = n[0]; choose(n[1] < 25 ? { n: [x[1], x[2], x[0]], c: x[3], lat, lon, z } : { n: null, c: zoneCountry(z) || (n[1] < 400 ? x[3] : ''), lat, lon, z }); }, () => { gps.disabled = false; say.textContent = t('gpsNo'); }, { timeout: 20000, maximumAge: 36e5 }); } }, icon('pinmap'), h('span', {}, t('gpsUse')));
  const d = sheet(t('cityT'), h('div', { class: 'ncit' }, 'geolocation' in navigator ? gps : null, h('p', { class: 'nhint' }, t('gpsWhy')), say, q, list), { class: 'side-sheet' }); show();
}

/* ---------- নোটিফিকেশন: ৯০ দিনের সময় ফোনে জমা থাকে, অ্যাপ বন্ধ থাকলেও আসে ---------- */
// যিক্‌র মনে করানো: ফজর ও আসরের ২০ মিনিট পরে, নামাজের নোটিফিকেশন বন্ধ থাকলেও আসে
const Z = 'ilm-zikr-bell'; export const zikrOn = () => { try { return localStorage.getItem(Z) === '1'; } catch { return false; } };
export async function zikrTurn(on) { if (on && !await allow()) { toast(t('nmzNo')); return false; } try { localStorage.setItem(Z, on ? '1' : '0'); } catch {} plan(); return on; }
export function alarms(now = new Date(), pl = place(), p = P, days = 90, zk = zikrOn()) {
  const out = [], d0 = dayIn(now, pl.z); if (zk) for (let i = 0; i < days; i++) { const x = times(plus(d0, i), pl, p); for (const [k, a] of [['fajr', 'zkM'], ['asr', 'zkE']]) { const at = +x[k] + 12e5; if (at > +now) out.push([at, t(a), t('zkGo')]); } }
  if (!p.notify) return out;
  for (let i = 0; i < days; i++) { const d = plus(d0, i), x = times(d, pl, p); KEYS.forEach((k, j) => { if (p.on[j] && x[k] > now) out.push([+x[k], label(k, d), t('nmzNow').replace('#', label(k, d)) + ' · ' + clock(x[k], pl.z)]); }); }
  return out.sort((a, b) => a[0] - b[0]);
}
export function plan() { if (N.app) try { N.call('schedule', JSON.stringify({ ch: t('nmz'), items: alarms() })); } catch (e) { console.error(e); } }
export async function begin(api) { // মাসের শুরুতে চাঁদ দেখা অনুযায়ী দেশভিত্তিক সংশোধন; না এলে আগেরটাই থাকে
  plan(); try { const r = await api('hijri'); shift = r.hijri || {}; localStorage.setItem('ilm-hijri', JSON.stringify(shift)); draw(); } catch {}
}
