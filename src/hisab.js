// হিসাবের পর্দা: মানুষের খাতা, প্রতিদিনের আয়-খরচ, পাকা খাতার দরজা। নিয়ম hisab-rules.js-এ, লেখা hisab-words.js-এ।
// সব ফোনেই (kv 'hisab') থাকে, নেট ছাড়া চলে; লগইন থাকলে sync.js নোটের মতো মেলায়।
import * as db from './db.js';
import * as N from './native.js';
import * as Y from './sync.js';
import * as A from './account.js';
import * as Pk from './paka.js';
import * as R from './hisab-rules.js';
import { say } from './hisab-words.js';
import { t, num, lang } from './i18n.js';
import { foldText } from './search.js';
import { h, icon, btn, sheet, ask, toast, menu } from './ui.js';
const w = (k, a, b) => say(lang(), k, a, b), money = (v, c) => R.money(lang(), v, c), dayT = (d, o) => R.dayText(lang(), d, o), uid = () => crypto.randomUUID(), DAY = 864e5;
const p2 = x => String(x).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, today = () => iso(new Date()), plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); }, gap = d => Math.round((Date.parse(d) - Date.parse(today())) / DAY);
let B = {}, links = {}, host = 'notes.ilmchat.com', redraw = () => {}, X = { draw() {} };
const people = () => Object.entries(B).filter(([, b]) => b.k === 'p').map(([id, b]) => ({ id, ...b, bal: R.balance(b), last: Math.max(b.made, ...Object.values(b.lines).map(l => l.x ? 0 : l.u)) }));
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('ilm-hisab') : null;
async function load() { B = await db.get('kv', 'hisab') || {}; redraw(); X.draw(); }
// বদলানো: পড়া ও লেখা একসাথে, তাই দুই জানালায় একসাথে লিখলেও কিছু হারায় না
async function edit(id, f) {
  try { await db.edit('kv', 'hisab', all => { const o = { ...all }, old = o[id], b = f(old ? structuredClone(old) : null), c = b && R.clean(b); if (!c) throw new Error('hisab'); o[id] = { ...c, rev: (old?.rev || 0) + 1 }; return o; }); }
  catch (e) { console.error(e); toast(w('err')); return false; }
  await load(); chan?.postMessage(1); Y.schedule(); return true;
}
export async function begin(draw) { X.draw = draw; B = await db.get('kv', 'hisab') || {}; const k = await db.get('kv', 'hisablink'); if (k && k.owner === Y.account()?.id) { links = k.list; host = k.host; } if (chan) chan.onmessage = load; addEventListener('ilm-hisab', load); if (Object.keys(B).length) draw(); }
async function look() { if (!Y.account()) { links = {}; return; } try { const r = await Y.api('hisab/links'); links = r.list; host = r.host; await db.put('kv', { owner: Y.account().id, list: links, host }, 'hisablink'); redraw(); } catch {} }
const send = async text => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast(t('copied')); } } catch (e) { if (e.name !== 'AbortError') toast(String(e.message)); } };
const go = url => N.app ? N.call('openUrl', url) : window.open(url, '_blank', 'noopener');
const urlOf = id => links[id] && !links[id].no ? `https://${host}/${links[id].id}` : '';
const curNow = (k = '') => { try { const c = localStorage.getItem('hs-cur' + k); if (R.CURS.includes(c)) return c; } catch {} const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return { 'Asia/Riyadh': 'SR', 'Asia/Dubai': 'AED', 'Asia/Qatar': 'QR', 'Asia/Kuwait': 'KD', 'Asia/Muscat': 'OMR', 'Asia/Bahrain': 'BD', 'Asia/Kolkata': '₹', 'Asia/Karachi': 'Rs', 'Asia/Kuala_Lumpur': 'RM' }[z] || '৳'; }, keepCur = (c, k = '') => { try { localStorage.setItem('hs-cur' + k, c); } catch {} };
const field = (label, el, cls = 'full') => h('label', { class: cls }, h('span', {}, label), el), curs = v => h('select', { id: 'hs-cur' }, [...new Set([v, ...R.CURS])].map(c => h('option', { value: c, selected: c === v }, c)));
const side = v => v > 0 ? 'get' : v < 0 ? 'owe' : '', dueText = d => { const n = gap(d); return n < 0 ? w('late', num(-n)) : n ? w('dIn', num(n)) : w('dToday'); };
const chips = (list, on, pick) => { const box = h('div', { class: 'hschips' }, list.map(([v, l]) => h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(v === on), onclick: e => { pick(v); for (const b of box.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, l))); return box; };

/* ---------- মূল পর্দা ---------- */
// asPage: ফোনে নিচের মেনুর পাতা (app.js তালিকার জায়গায় বসায়); নইলে জানালা
let toPage = null; export const setup = o => { toPage = o.page; };
export function open(at) { if (toPage?.(at)) return; panel(at, body => { const d = sheet(w('name'), body, { class: 'full pks hsheet', onclose: () => { redraw = () => {}; } }); return () => d.querySelector('.dbody'); }); }
export const page = at => { let el; panel(at, body => { el = h('div', { class: 'pks hsheet hspage' }, body); return () => el.closest('#list'); }); return el; };
export const leavePage = () => { redraw = () => {}; };
function panel(at, mount) {
  let tab = at || 'p', mo = today().slice(0, 7), q = ''; const body = h('div', { class: 'pk hs' }), foot = h('footer', { class: 'pkbar' });
  const tabs = h('div', { class: 'seg hstab', role: 'group', 'aria-label': w('name') }, [['p', 'tP'], ['d', 'tD'], ['k', 'tK']].map(([k, l]) => h('button', { type: 'button', 'data-k': k, onclick: () => { tab = k; draw(); const x = scr(); if (x) x.scrollTop = 0; } }, w(l), k === 'k' && Pk.waiting() ? h('b', { class: 'pkdot' }, num(Pk.waiting())) : null)));
  // নিচের খোঁজার ঘর: শুধু হিসাবের মানুষের নাম (বা ফোন নম্বর); নোট বা অন্য কিছু নয়। একই ঘর বারবার বসে, তাই লিখতে লিখতে ছুটে যায় না
  const clear = h('button', { type: 'button', class: 'ib', hidden: true, 'aria-label': w('clear'), onclick: () => { inp.value = q = ''; rows(); inp.focus(); } }, icon('x')), inp = h('input', { type: 'search', class: 'hsq', dir: 'auto', autocomplete: 'off', enterkeyhint: 'search', placeholder: w('find'), 'aria-label': w('find'), oninput: e => { q = e.target.value; rows(); const x = scr(); if (x && q) x.scrollTop = Math.max(0, list.offsetTop - 70); }, onkeydown: e => { if (e.key === 'Enter') inp.blur(); } }), seek = h('div', { class: 'hsfind' }, icon('search'), inp, clear);
  const list = h('div', { class: 'pkl' }), rows = () => {
    const f = foldText(q.trim().toLowerCase()), dg = q.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, ''); clear.hidden = !q; const l = people().filter(b => !b.del && (!f || foldText(b.name.toLowerCase()).includes(f) || dg.length > 2 && String(b.tel || '').replace(/\D/g, '').includes(dg))).sort((a, b) => b.last - a.last);
    list.replaceChildren(...l.map(b => h('button', { type: 'button', class: 'pkb', 'data-id': b.id, onclick: () => person(b.id) }, h('i', { class: 'pkav' }, [...b.name][0]), h('span', { class: 'pkn' }, h('strong', { dir: 'auto' }, b.name), h('small', { class: b.due && b.bal > 0 && gap(b.due) <= 0 ? 'hslate' : '' }, b.due && b.bal > 0 ? dueText(b.due) : urlOf(b.id) ? w('linkOn') : dayT(iso(new Date(b.last))))), h('span', { class: 'pkv ' + side(b.bal) }, h('b', {}, b.bal ? money(b.bal, b.cur) : w('bEven')), b.bal ? h('small', {}, w(b.bal > 0 ? 'get' : 'owe')) : null)))); if (f && !l.length) list.replaceChildren(h('p', { class: 'none' }, w('noName')));
  };
  const pList = () => {
    const all = people(), l = all.filter(b => !b.del), gone = all.filter(b => b.del).sort((a, b) => b.del - a.del), sum = {}; for (const b of l) if (b.bal) { const s = sum[b.cur] ||= [0, 0]; s[b.bal > 0 ? 0 : 1] += b.bal; }
    const box = (k, c, i) => h('div', { class: c }, h('small', {}, w(k)), ...(Object.values(sum).some(s => s[i]) ? Object.entries(sum).filter(([, s]) => s[i]).map(([cur, s]) => h('strong', {}, money(s[i], cur))) : [h('strong', {}, num(0))])); rows();
    return [l.length ? h('section', { class: 'hssum' }, box('get', 'get', 0), box('owe', 'owe', 1)) : h('section', { class: 'pkin hsno' }, h('h3', {}, w('eT')), h('p', {}, w('eW'))),
      list, h('button', { type: 'button', class: 'plain wide2 hsim', onclick: bring }, w('im')),
      gone.length ? h('details', { class: 'pkh' }, h('summary', {}, w('bin', num(gone.length))), h('div', { class: 'pkl' }, gone.map(b => h('div', { class: 'hsbin' }, h('span', { dir: 'auto' }, b.name), h('button', { type: 'button', class: 'plain', onclick: () => edit(b.id, x => ({ ...x, del: 0, mu: Date.now() })) }, w('back')))))) : null];
  };
  const step = n => { const x = new Date(mo + '-15T12:00:00Z'); x.setUTCMonth(x.getUTCMonth() + n); mo = x.toISOString().slice(0, 7); draw(); };
  const daily = () => {
    const b = B['d-' + mo] || { lines: {} }, l = R.list(b).reverse(), sum = {}, cats = {}; for (const e of l) { const s = sum[e.cur] ||= [0, 0]; s[e.d > 0 ? 0 : 1] += e.a; if (e.d < 0) { const c = cats[e.cur] ||= {}; c[e.c || 'oth'] = (c[e.c || 'oth'] || 0) + e.a; } }
    const nav = (n, k, off) => h('button', { type: 'button', class: 'ib', 'aria-label': w(k), disabled: off, onclick: () => step(n) }, icon(n < 0 ? 'chevl' : 'chevr')), cur = Object.keys(sum).length ? Object.entries(sum) : [[curNow('-d'), [0, 0]]]; let day = '';
    return [h('section', { class: 'pkmo hsmo' }, h('div', { class: 'pkmn' }, nav(-1, 'mPrev'), h('strong', { class: 'pkmt' }, dayT(mo + '-01', { day: undefined })), nav(1, 'mNext', mo >= today().slice(0, 7))), ...cur.map(([c, [i, o]]) => h('div', { class: 'hs3' }, h('p', { class: 'get' }, h('small', {}, w('inn')), h('b', {}, money(i, c))), h('p', { class: 'owe' }, h('small', {}, w('out')), h('b', {}, money(o, c))), h('p', {}, h('small', {}, w(i < o ? 'short' : 'left')), h('b', {}, money(i - o, c)))))),
      ...Object.entries(cats).map(([c, m]) => { const top = Object.entries(m).sort((x, y) => y[1] - x[1]), max = top[0][1]; return h('section', { class: 'hscat' }, h('h3', {}, w('where')), top.map(([k, v]) => h('div', {}, h('span', {}, w('c_' + k)), h('i', {}, (() => { const e = h('u'); e.style.width = Math.max(3, v / max * 100) + '%'; return e; })()), h('b', {}, money(v, c))))); }),
      ...l.flatMap(e => [e.day !== day ? h('h3', { class: 'hsday' }, dayT(day = e.day, { weekday: 'long', year: undefined })) : null, row(e, 'd-' + mo, { t: w('c_' + (e.c || 'oth')), cur: e.cur })]), l.length ? null : h('p', { class: 'none' }, w('dNone')), h('p', { class: 'pkf' }, w('dOnly'))];
  };
  const seal = () => [h('section', { class: 'pkin hsno' }, h('h3', {}, w('kSeal')), h('p', {}, w('kSealW')), h('button', { type: 'button', class: 'main hsk', onclick: () => Pk.open() }, icon('handshake'), h('span', {}, w('kGo')))), h('p', { class: 'pkf' }, w('kMine'))];
  const fb = (k, ic, l, f) => h('button', { type: 'button', class: 'pk-' + k, onclick: f }, icon(ic), h('span', {}, w(l)));
  const draw = () => {
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.k === tab)); body.replaceChildren(tabs, ...(tab === 'p' ? pList() : tab === 'd' ? daily() : seal()).flat().filter(Boolean));
    foot.hidden = tab === 'k'; foot.replaceChildren(...tab === 'p' ? [...(people().some(b => !b.del) ? [seek] : []), fb('new', 'plus', 'addP', () => who())] : [fb('gave', 'moneyout', 'out', () => write('d', null, -1)), fb('got', 'moneyin', 'inn', () => write('d', null, 1))].filter(Boolean));
  };
  redraw = draw; const scr = mount([body, foot]); draw(); look(); prune();
}
// ৩০ দিন আগে মোছা খাতা চিরতরে যায়
async function prune() { const old = Object.entries(B).filter(([, b]) => b.del && Date.now() - b.del > 30 * DAY).map(x => x[0]); if (!old.length) return; for (const id of old) { await db.edit('kv', 'hisab', all => { const o = { ...all }; delete o[id]; return o; }); const s = await db.get('sync', 'hisab:' + id); if (s && !s.gone) await db.put('sync', { ...s, gone: 1, done: 0 }); } await load(); Y.schedule(); }
// টাকা হাতে এল না গেল: দিনের খাতায় আয় আসে, মানুষের খাতায় "পেলাম" আসে
const row = (e, id, o) => h('button', { type: 'button', class: 'hsr', 'data-id': e.id, onclick: () => detail(e, id) }, h('span', {}, h('strong', { dir: 'auto' }, o.t), e.n ? h('p', { dir: 'auto' }, e.n) : null, o.sub ? h('small', {}, o.sub, e.e ? `, ${w('edited')}` : '') : null), h('b', { class: (e.d > 0) === (B[id].k === 'd') ? 'in' : 'out' }, money(e.a, o.cur)));

/* ---------- একজনের খাতা ---------- */
export function person(id) {
  if (!B[id] || B[id].del) return; const was = redraw, box = h('div', { class: 'pk pkk hsk1' }), foot = h('footer', { class: 'pkbar' }); let show = 120;
  const draw = () => {
    was(); const b = B[id]; if (!b || b.del) return d.close(); const bal = R.balance(b), l = R.running(b).reverse(), top = box.scrollTop; title.textContent = b.name; let day = '';
    const act = (k, ic, l, f) => h('button', { type: 'button', 'data-k': k, onclick: f }, h('i', {}, icon(ic)), h('span', {}, l));
    box.replaceChildren(h('section', { class: 'pkhd ' + side(bal) }, h('p', { dir: 'auto' }, bal > 0 ? w('hGet', b.name) : bal < 0 ? w('hOwe', b.name) : w(l.length ? 'even' : 'hNew')), h('strong', { class: money(bal, b.cur).length > 13 ? 'lng' : '' }, money(bal, b.cur)), b.due && bal > 0 ? h('button', { type: 'button', class: 'hsdue' + (gap(b.due) <= 0 ? ' hslate' : ''), onclick: () => dueOf(id) }, icon('calendar'), `${dayT(b.due)}, ${dueText(b.due)}`) : null, b.note ? h('small', { dir: 'auto' }, b.note) : null,
      h('div', { class: 'hsact' }, act('wa', 'megaphone', w('wa'), () => tell(id)), act('link', 'link', w(urlOf(id) ? 'linkOn' : 'link'), () => link(id)), act('due', 'calendar', w('dueT'), () => dueOf(id)), act('more', 'dots', w('more'), e => menu(e.currentTarget, [{ icon: 'pencil', label: w('editP'), do: () => who(id) }, { icon: 'trash', label: w('rmP'), danger: true, do: async () => { if (await ask(w('rmP'), w('rmQ'), w('del'))) { await edit(id, x => ({ ...x, del: Date.now(), mu: Date.now() })); toast(w('deld'), w('undo'), () => edit(id, x => ({ ...x, del: 0, mu: Date.now() })), 9000); } } }])))),
      ...l.slice(0, show).flatMap(e => [e.day !== day ? h('h3', { class: 'hsday' }, dayT(day = e.day, { weekday: 'long' })) : null, row(e, id, { t: w(e.d > 0 ? 'gave' : 'got'), cur: b.cur, sub: w('after', e.run ? w(e.run > 0 ? 'bGet' : 'bOwe', money(e.run, b.cur)) : w('bEven')) })]).filter(Boolean),
      ...(l.length > show ? [h('button', { type: 'button', class: 'plain wide2', onclick: () => { show += 300; draw(); } }, w('pubOld'))] : l.length ? [] : [h('p', { class: 'none' }, w('none'))])); box.scrollTop = top;
  };
  const fb = (k, ic, dd) => h('button', { type: 'button', class: 'pk-' + k, onclick: () => write(id, null, dd) }, icon(ic), h('span', {}, w(k))); foot.replaceChildren(fb('gave', 'moneyout', 1), fb('got', 'moneyin', -1));
  const d = sheet('', [box, foot], { class: 'full pks pkone hsone', onclose: () => { redraw = was; } }), title = d.querySelector('header h2'); title.dir = 'auto'; redraw = draw; draw(); look();
}
// কন্ট্যাক্ট থেকে একজন: অ্যাপে ফোনের নিজের তালিকা (MainActivity.contact), Android-এর Chrome-এ ব্রাউজারেরটি; অন্য কোথাও বোতামই থাকে না
const canPick = () => !!N.app || !!navigator.contacts?.select;
async function pick() {
  if (N.app) { if (typeof N.app.contact !== 'function') { toast(w('pickUp'), null, null, 8000); return null; } const c = await N.wait('contact', 'contact'); if (c?.no) toast(w('pickNo')); return c && !c.no ? c : null; }
  try { const [c] = await navigator.contacts.select(['name', 'tel'], { multiple: false }); return c ? { name: c.name?.[0] || '', tel: c.tel?.[0] || '' } : null; } catch (e) { console.warn(e); toast(w('pickNo')); return null; }
}
function who(id) {
  const b = id && B[id], I = { name: h('input', { id: 'hs-name', dir: 'auto', autocomplete: 'off', maxlength: '80', value: b?.name || '' }), tel: h('input', { id: 'hs-tel', type: 'tel', inputmode: 'tel', dir: 'ltr', autocomplete: 'off', maxlength: '30', value: b?.tel || '' }), note: h('input', { id: 'hs-note', dir: 'auto', autocomplete: 'off', maxlength: '300', value: b?.note || '' }) }, cur = curs(b?.cur || curNow()), err = h('p', { class: 'err', role: 'alert' });
  const d = sheet(w(id ? 'editP' : 'addP'), h('form', { class: 'hsform', onsubmit: async e => {
    e.preventDefault(); const v = k => I[k].value.trim(); if (!v('name')) { err.textContent = w('needName'); return I.name.focus(); } const n = id || uid(), now = Date.now(); keepCur(cur.value);
    if (await edit(n, x => ({ ...(x || { k: 'p', due: '', del: 0, made: now, lines: {} }), name: v('name'), tel: v('tel'), note: v('note'), cur: cur.value, mu: now }))) { d.close(); if (!id) person(n); }
  } }, canPick() ? h('button', { type: 'button', class: 'plain hspick', onclick: async () => { const c = await pick(); if (!c) return; if (c.name) I.name.value = c.name.trim().slice(0, 80); I.tel.value = c.tel.split(/[;,]/)[0].replace(/[^\d০-৯٠-٩+ -]/g, '').trim().slice(0, 30); err.textContent = ''; } }, icon('contact'), h('span', {}, w('pick'))) : null, h('div', { class: 'fields' }, field(w('fName'), I.name), field(w('fTel'), I.tel), field(w('fCur'), cur), field(w('fNote'), I.note)), err, h('div', { class: 'acts' }, h('button', { class: 'main' }, w('save'))))); (canPick() ? d.querySelector('.hspick') : I.name).focus(); // কিবোর্ড উঠে বোতামটি ঢেকে না দেয়
}
// লেখা: id মানুষের খাতা বা 'd' (দিনের খাতা); dd দিলাম/পেলাম বা আয়/খরচ; e থাকলে সংশোধন
function write(id, e, dd) {
  const D = id === 'd' || e?.book?.startsWith('d-'), b = D ? null : B[id], amt = h('input', { id: 'hs-amt', class: 'hsamt', inputmode: 'decimal', dir: 'ltr', autocomplete: 'off', placeholder: num(0), value: e ? String(e.a / 100) : '', oninput: () => { err.textContent = ''; const v = R.parse(amt.value); tip.textContent = v && /\+/.test(amt.value) ? money(v, cur?.value || b.cur) : ''; } }), tip = h('p', { class: 'pktip', 'aria-live': 'polite' }), err = h('p', { class: 'err', role: 'alert' });
  const note = h('textarea', { id: 'hs-what', rows: '2', maxlength: '500', dir: 'auto', placeholder: w('whatP') }), day = h('input', { id: 'hs-day', type: 'date', min: '1950-01-01', max: today(), value: e?.day || today() }), cur = D ? curs(e?.cur || curNow('-d')) : null; note.value = e?.n || ''; let c = e?.c || '', due = !D && dd > 0 && !e ? b.due : null;
  const dates = !D && dd > 0 && !e ? h('div', { class: 'full' }, h('span', { class: 'hsl' }, w('due')), chips([[plus(7), w('d7')], [plus(15), w('d15')], [plus(30), w('d30')], ['', b.due && ![7, 15, 30].some(n => plus(n) === b.due) ? dayT(b.due) : w('noDue')]].map(([v, l], i) => [i === 3 && b.due && ![7, 15, 30].some(n => plus(n) === b.due) ? b.due : v, l]), due, v => { due = v; })) : null;
  const d = sheet(w(D ? dd > 0 ? 'inn' : 'out' : dd > 0 ? 'gave' : 'got'), h('form', { class: 'hsform ' + (dd > 0 === D ? 'in' : 'out'), onsubmit: async ev => {
    ev.preventDefault(); const a = R.parse(amt.value), day_ = day.value; err.textContent = !a ? w('badAmt') : !R.okDay(day_) || day_ > today() ? w('badDay') : ''; if (err.textContent) return; const now = Date.now(), lid = e?.id || uid(), to = D ? 'd-' + day_.slice(0, 7) : id; if (D) keepCur(cur.value, '-d');
    const n = note.value.normalize('NFC').trim(), moved = !!e && (e.a !== a || e.day !== day_ || e.n !== n || D && (e.c !== c || e.cur !== cur.value)), l = { d: dd, a, n, day: day_, at: e?.at || now, u: now, ...(e?.e || moved && now - e.at > 6e5 ? { e: moved && now - e.at > 6e5 ? now : e.e } : {}), ...(D && { c: c || 'oth', cur: cur.value }) };
    go_.disabled = true; const ok = await edit(to, x => { x ||= { k: 'd', lines: {} }; x.lines[lid] = l; if (!D) { if (due !== null && due !== x.due) { x.due = due; x.mu = now; } if (x.due && R.balance(x) <= 0) { x.due = ''; x.mu = now; } } return x; }); if (!ok) { go_.disabled = false; return; }
    if (e && e.book !== to) await drop(e.book, lid); d.close(); toast(w('saved'), e ? null : w('undo'), () => drop(to, lid), 7000);
  } }, h('p', { class: 'hswhy' }, D ? '' : w(dd > 0 ? 'gaveW' : 'gotW')), h('div', { class: 'fields' }, field(w('amt') + (b ? ` (${b.cur})` : ''), h('div', { class: 'hsa' }, amt, h('button', { type: 'button', class: 'hsplus', 'aria-label': '+', onclick: () => { if (/\d$/.test(amt.value.trim()) || /[০-৯٠-٩]$/.test(amt.value.trim())) amt.value = amt.value.trim() + '+'; amt.focus(); } }, icon('plus')), tip)), D ? h('div', { class: 'full' }, h('span', { class: 'hsl' }, w('cat')), chips((dd > 0 ? R.INN : R.OUT).map(k => [k, w('c_' + k)]), c, v => { c = v; })) : null, field(w('what'), note), field(w('day'), day, D ? '' : 'full'), D ? field(w('fCur'), cur, '') : null, dates), err, h('div', { class: 'acts' }, h('button', { class: 'main', id: 'hs-go' }, w('save')))), { class: 'big' }), go_ = d.querySelector('#hs-go'); amt.focus();
}
const drop = (id, lid) => edit(id, x => { x.lines[lid] = { x: 1, u: Date.now() }; return x; });
function detail(e, id) {
  const D = id.startsWith('d-') && B[id].k === 'd', cur = D ? e.cur : B[id].cur, d = sheet(w(D ? e.d > 0 ? 'inn' : 'out' : e.d > 0 ? 'gave' : 'got'), [h('div', { class: 'pksure hsd' }, h('strong', {}, money(e.a, cur)), D ? h('p', {}, w('c_' + (e.c || 'oth'))) : null, e.n ? h('p', { dir: 'auto', class: 'pknt' }, e.n) : null, h('small', {}, dayT(e.day, { weekday: 'long' }), e.e ? `, ${w('edited')}` : '')),
    h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain rd', onclick: async () => { d.close(); await drop(id, e.id); toast(w('deld'), w('undo'), () => edit(id, x => { const { id: _, run, ...l } = e; x.lines[e.id] = { ...l, u: Date.now() }; return x; }), 9000); } }, w('del')), h('button', { type: 'button', class: 'main', onclick: () => { d.close(); write(D ? 'd' : id, { ...e, book: id }, e.d); } }, w('edit')))]);
}
function dueOf(id) {
  const set = v => edit(id, x => ({ ...x, due: v, mu: Date.now() })).then(() => d.close()), inp = h('input', { type: 'date', id: 'hs-due', min: today(), value: B[id].due || '', onchange: () => { if (R.okDay(inp.value)) set(inp.value); } });
  const d = sheet(w('dueT'), [chips([[plus(7), w('d7')], [plus(15), w('d15')], [plus(30), w('d30')], ['', w('noDue')]], B[id].due, set), h('div', { class: 'fields' }, field(w('day'), inp))]);
}
/* ---------- জানানো ও লিঙ্ক ---------- */
const msg = id => { const b = B[id], v = R.balance(b), u = urlOf(id); return [w(v > 0 ? 'mGet' : v < 0 ? 'mOwe' : R.list(b).length ? 'mEven' : 'mNew', b.name, money(v, b.cur)), v > 0 && b.due ? w('mDue', dayT(b.due)) : '', u ? `${w('mLink')}\n${u}` : ''].filter(Boolean).join('\n\n'); };
const tell = id => { const p = R.phone(B[id].tel, B[id].cur); go(`https://wa.me/${p}?text=${encodeURIComponent(msg(id))}`); };
async function link(id) {
  if (!Y.account()) { await A.signIn({ title: t('signIn'), why: w('login') }); if (!Y.account()) return; await look(); }
  const box = h('div', { class: 'hslink' }), err = h('p', { class: 'err', role: 'alert' }), name = h('input', { id: 'hs-who', dir: 'auto', maxlength: '60', value: links[id]?.who || Y.account().me?.name || '' });
  const make = async () => {
    const v = name.value.trim(); if (!v) { err.textContent = w('needName'); return name.focus(); } err.textContent = ''; for (const b of box.querySelectorAll('button')) b.disabled = true;
    const run = () => Y.api('hisab/link', { book: id, who: v, lang: lang() });
    try { let r; try { await Y.sync(); r = await run(); } catch (e) { if (e.code !== 'none') throw e; await Y.sync(); r = await run(); } links[id] = r.link; host = r.host; await look(); redraw(); draw(); } catch (e) { draw(); err.textContent = e.code === 'none' || e.code === 'offline' ? w('lWait') : A.why(e); }
  };
  const off = async then => { try { await Y.api('hisab/unlink', { book: id }); delete links[id]; await look(); redraw(); if (then) await make(); else { d.close(); toast(w('lOffd')); } } catch (e) { err.textContent = A.why(e); } };
  const draw = () => { const u = urlOf(id); box.replaceChildren(...(links[id]?.no ? [h('p', {}, w('lNo'))] : u ? [h('p', {}, w('lW', B[id].name)), h('button', { type: 'button', class: 'clink', dir: 'ltr', onclick: async () => { await navigator.clipboard.writeText(u); toast(t('copied')); } }, h('span', {}, u.slice(8)), icon('copy')), h('button', { type: 'button', class: 'main csend', onclick: () => send(msg(id)) }, icon('sharebox'), w('lSend')), h('div', { class: 'hs2' }, h('button', { type: 'button', class: 'plain', onclick: () => go(u) }, w('lSee')), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await ask(w('lNew'), w('lNewQ'), w('lNew'), false)) off(true); } }, w('lNew')), h('button', { type: 'button', class: 'plain rd', onclick: async () => { if (await ask(w('lOff'), w('lOffQ'), w('lOff'))) off(); } }, w('lOff'))), h('p', { class: 'pkf' }, w('lW2'))]
    : [h('p', {}, w('lW', B[id].name)), h('div', { class: 'fields' }, field(w('lWho'), name)), h('p', { class: 'pkf' }, w('lW2')), h('button', { type: 'button', class: 'main csend', id: 'hs-link', onclick: make }, icon('link'), w('lGo'))]), err); };
  const d = sheet(w('link'), box, { class: 'csheet' }); draw();
}
/* ---------- "আমার হিসাব" থেকে আনা ----------
   একই ফাইল আবার দিলে শুধু নতুন লেনদেন যোগ হয়; এখানে যা বদলানো বা মোছা হয়েছে তা যেমন আছে তেমনই থাকে */
function bring() {
  const box = h('div', { class: 'hsbring' }), say_ = h('p', { class: 'sy', role: 'status' }), f = h('input', { type: 'file', id: 'hs-file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const file = f.files[0]; f.value = ''; if (!file) return; let r = null; try { r = R.fromAzcb(JSON.parse(await file.text()), x => iso(new Date(x))); } catch {} if (!r) { say_.textContent = w('imBad'); return; }
    const L = Object.entries(r.books).map(([id, b]) => ({ id, ...b, bal: R.balance(b) })), sum = {}; for (const b of L) if (b.bal) { const s = sum[b.cur] ||= [0, 0]; s[b.bal > 0 ? 0 : 1] += b.bal; }
    box.replaceChildren(...[h('h3', {}, w('imSee', num(L.length), num(r.lines))), h('p', {}, w('imCheck')), ...Object.entries(sum).map(([c, s]) => h('section', { class: 'hssum' }, h('div', { class: 'get' }, h('small', {}, w('get')), h('strong', {}, money(s[0], c))), h('div', { class: 'owe' }, h('small', {}, w('owe')), h('strong', {}, money(s[1], c))))),
      h('div', { class: 'hsprev' }, L.slice(0, 200).map(b => h('p', {}, h('span', { dir: 'auto' }, b.name), h('b', { class: side(b.bal) }, b.bal ? w(b.bal > 0 ? 'bGet' : 'bOwe', money(b.bal, b.cur)) : w('bEven'))))), r.skipped ? h('p', { class: 'ilwarn' }, w('imSkip', num(r.skipped))) : null, r.files ? h('p', { class: 'pkf' }, w('imFiles', num(r.files))) : null, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', id: 'hs-bring', onclick: async e => {
        e.currentTarget.disabled = true; try { await db.edit('kv', 'hisab', all => { const o = { ...all }; for (const [id, b] of Object.entries(r.books)) { const c = o[id], m = R.clean(c ? { ...c, lines: { ...b.lines, ...c.lines } } : b); if (!c || !R.same(m, c)) o[id] = { ...m, rev: (c?.rev || 0) + 1 }; } return o; }); } catch (x) { console.error(x); return toast(w('err')); }
        await load(); chan?.postMessage(1); Y.schedule(); d.close(); toast(w('imOk', num(L.length)), null, null, 8000);
      } }, w('imGo')))].filter(Boolean));
  } }), d = sheet(w('im'), box, { class: 'big' });
  box.append(h('p', {}, w('imW')), say_, f, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', onclick: () => f.click() }, w('imPick'))));
}
// হোমে মনে করানো: আজ বা গত এক সপ্তাহে যাদের ফেরতের তারিখ গেছে
export const card = () => { const l = people().filter(b => !b.del && b.due && b.bal > 0 && gap(b.due) <= 0 && gap(b.due) >= -7).sort((a, b) => a.due < b.due ? -1 : 1); return l.length ? h('button', { type: 'button', class: 'kcard pkn1', onclick: () => { open(); if (l.length === 1) person(l[0].id); } }, h('i', {}, icon('wallet')), h('span', {}, h('strong', {}, w('cardT')), h('p', { dir: 'auto' }, l.slice(0, 3).map(b => `${b.name}: ${dueText(b.due)}`).join(', ')))) : null; };
