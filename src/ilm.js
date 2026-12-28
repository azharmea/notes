// ইলমের বাক্স: পাঠ খোলা, নিজের নোটে রাখা, শেয়ার; আর অ্যাডমিনের পাঠানো।
// পাঠ লেখা হয় সাধারণ নোটের সম্পাদকেই (নোটে ilm দাগ থাকে: 'new' বা পাঠের নম্বর), তাই খসড়া নিজে জমে ও সব যন্ত্রে মেলে।
import { api } from './sync.js';
import * as Reader from './reader.js';
import { digest, dirOf, mapImages, assetBlob } from './editor.js';
import { t, num, lang, when } from './i18n.js';
import { h, icon, sheet, ask, toast } from './ui.js';
export const LINK = /\/?ilm-(\d{1,9})\/?$/;
let go = { keep: async () => {}, note: async () => {}, write: async () => {}, mark: async () => {} };
export const setup = x => { go = { ...go, ...x }; };
/* ---------- জমানো: একবার খোলা পাঠ নেট ছাড়াও খোলে ---------- */
const SHELF = 'ilm-path-1';
async function pull(path) {
  const c = await caches.open(SHELF).catch(() => null);
  try { const r = await fetch('/api/' + path); if (r.status === 404) { await c?.delete('/' + path); return null; } if (!r.ok) throw new Error('http ' + r.status); if (c) await c.put('/' + path, r.clone()); return await r.json(); }
  catch (e) { const old = await c?.match('/' + path); if (old) return old.json(); throw e; }
}
export const list = before => before ? fetch('/api/ilm?before=' + before).then(r => r.ok ? r.json() : Promise.reject(new Error('net'))) : pull('ilm');
export const seen = () => { try { return JSON.parse(localStorage.getItem('ilm-read') || '[]'); } catch { return []; } };
const read = id => { try { localStorage.setItem('ilm-read', JSON.stringify([...new Set([...seen(), id])].slice(-2000))); } catch {} };
const mins = n => t('ilMins').replace('#', num(n)), day = at => new Intl.DateTimeFormat({ bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' }[lang()], { day: 'numeric', month: 'long', year: 'numeric' }).format(at);
// শব্দ গুনে আন্দাজ: মিনিটে ১৪০ শব্দ, ধীরে পড়ার হিসাবে
export const long = text => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 140));
export const url = id => `${location.protocol === 'https:' ? location.origin : 'https://notes.ilmchat.com'}/ilm-${id}`;
async function share(x) { const text = `${x.t}\n${url(x.id)}`; try { if (navigator.share) await navigator.share({ title: x.t, text }); else { await navigator.clipboard.writeText(text); toast(t('copied')); } } catch (e) { if (e.name !== 'AbortError') toast(String(e.message)); } }
export async function open(id) {
  let x; try { x = await pull('ilm/one?id=' + id); } catch { toast(t('ilNet')); return false; } if (!x) { toast(t('ilGone')); return false; }
  document.querySelectorAll('dialog[open]').forEach(d => d.close()); read(x.id); dispatchEvent(new Event('ilm-lesson'));
  const more = h('div', { class: 'ilmore' }), hold = h('button', { type: 'button', class: 'main', onclick: async () => { hold.disabled = true; if (await go.keep(x)) { hold.replaceChildren(icon('tick'), h('span', {}, t('ilKept'))); } else hold.disabled = false; } }, icon('notebook'), h('span', {}, t('ilKeep')));
  await view(x, { sub: [day(x.at), mins(x.mins), x.edited && t('ilFixed').replace('#', day(x.edited))], foot: [h('div', { class: 'ilend' }, hold, h('button', { type: 'button', class: 'plain', onclick: () => share(x) }, icon('share'), h('span', {}, t('ilSend')))), more], onShare: () => share(x), onKeep: () => hold.click() });
  list().then(r => { const l = r?.list.filter(y => y.id !== x.id).slice(0, 3) || []; if (l.length) more.append(h('h2', {}, t('ilMore')), ...l.map(y => h('button', { type: 'button', onclick: () => open(y.id) }, h('strong', { dir: 'auto' }, y.t), h('small', {}, `${day(y.at)}, ${mins(y.mins)}`)))); }).catch(() => {});
  return true;
}
const view = (x, o) => Reader.open({ title: x.t, doc: x.doc, sub: '', tags: [] }, { ...o, lesson: true, label: t('ilm') });
export async function fromLink(p) { const m = LINK.exec(p); if (m) return open(+m[1]); }

/* ---------- পাঠানো: নোটের উপরের "পাঠাও" বোতাম থেকে ---------- */
const kids = n => n.content || [], every = function* (n) { yield n; for (const x of kids(n)) yield* every(x); };
const say = n => n.type === 'text' ? n.text : kids(n).map(say).join(''), AYAH = /﴿\s*[٠-٩]+\s*﴾/;
// পাঠানোর আগে যা না থাকলে চলবে না, আর যা মনে করানো দরকার
export function check(title, doc) {
  const text = digest(doc).text.trim(), bad = [], mind = [], q = [...every(doc)].filter(n => n.type === 'blockquote'), bare = q.filter(n => !AYAH.test(say(n)) && say(n).trim() && ![...every(n)].some(x => x.type === 'cite'));
  if (!title) bad.push('শিরোনাম লিখুন।'); if (text.length < 40) bad.push('পাঠটি খুব ছোট। ছোট কথার জন্য "খবর পাঠান" আছে।'); if (text.length > 1e5) bad.push(`লেখা ${num(text.length)} অক্ষর, এক পাঠে সর্বোচ্চ ${num(1e5)}। দুই পাঠে ভাগ করুন।`); if (title.length > 200) bad.push('শিরোনাম ২০০ অক্ষরের মধ্যে রাখুন।');
  for (const n of bare) bad.push(`উৎস ছাড়া উদ্ধৃতি: "${say(n).trim().slice(0, 50)}…" এর শেষে কার্সর রেখে "কিতাবের উৎস" বসান।`);
  if (/হাদিস|হাদীস|রাসূল|রাসুল|নবীজি|ﷺ/.test(text) && ![...every(doc)].some(n => n.type === 'cite' && !/সূরা|Surah|سورة/.test(n.attrs?.note || ''))) mind.push('লেখায় হাদিস বা নবীজির কথা আছে, কিন্তু কোনো কিতাবের উৎস নেই। "বসাও" থেকে "হাদিস" ঘর ব্যবহার করলে উৎসসহ বসে।');
  return { bad, mind, text };
}
// নোটিফিকেশনের দুই লাইন: প্রথম বাংলা অনুচ্ছেদ থেকে, আরবি আয়াত দিয়ে শুরু হলেও
const lead = doc => { const ps = [...every({ content: kids(doc).filter(n => n.type === 'paragraph' || /List$/.test(n.type)) })].filter(n => n.type === 'paragraph').map(n => say(n).trim()).filter(s => s && dirOf(s) !== 'rtl').map(s => s.replace(/^অর্থ:\s*/, '')), s = (ps[0] || say(doc)).replace(/\s+/g, ' '); return s.length > 160 ? s.slice(0, s.lastIndexOf(' ', 160) > 80 ? s.lastIndexOf(' ', 160) : 160) + '…' : s; };
const local = ms => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
export const why = e => ({ due: 'সময়টি অন্তত ৫ মিনিট পরের হতে হবে।', slow: 'আজ ১০টি পাঠ হয়ে গেছে, কাল আবার পারবেন।', long: 'লেখা এক লাখ অক্ষরের বেশি।', big: 'ছবি বেশি বড়। কয়েকটি ছবি কমান।', offline: 'ইন্টারনেট নেই। লেখা জমা আছে, পরে পাঠান।', none: 'এই পাঠটি আর নেই, বা আপনার অনুমতি নেই।' })[e.code] || String(e.message || e);
export async function push(khobor, st = () => {}) { let app = false; for (;;) { const r = await api('admin/khobor/push', { id: khobor }); app ||= r.app; st(r, app); if (r.done) return { sent: r.sent, app }; } }
export async function send(note, { title, doc }) {
  const c = check(title, doc); if (c.bad.length) return sheet('আগে এটুকু ঠিক করুন', h('ul', { class: 'illist' }, c.bad.map(x => h('li', { dir: 'auto' }, x))));
  const id = Number.isInteger(note.ilm) ? note.ilm : null; let was = null; if (id) try { was = await api('admin/ilm/one?id=' + id); } catch (e) { if (e.code !== 'none') return toast(why(e), null, null, 8000); }
  const sent = was?.st === 'sent', len = long(c.text), err = h('p', { class: 'err', role: 'alert' }), st = h('p', { class: 'sy', role: 'status' }), n = h('small', {}), pb = h('span', { dir: 'auto' });
  const ex = h('textarea', { id: 'il-ex', rows: '3', maxlength: '200', dir: 'auto', oninput: () => { n.textContent = `${num(ex.value.length)}/${num(200)}`; pb.textContent = ex.value; err.textContent = ''; } }); ex.value = was?.x || lead(doc);
  const time = h('input', { id: 'il-due', type: 'datetime-local', min: local(Date.now() + 6e5), value: local(was?.due || new Date(Date.now() + 864e5).setHours(6, 0, 0, 0)) }), box = h('label', { class: 'full', hidden: !was?.due }, h('span', {}, 'কখন যাবে (আপনার ফোনের সময়)'), time); let late = !!was?.due;
  const pick = h('div', { class: 'seg', role: 'group', 'aria-label': 'কখন' }, [['এখনই', false], ['সময় বেঁধে', true]].map(([l, v]) => h('button', { type: 'button', 'aria-pressed': String(v === late), onclick: e => { late = v; box.hidden = !v; for (const b of pick.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); go_.lastChild.textContent = label(); } }, l)));
  const label = () => sent ? 'সংশোধন প্রকাশ করো' : late ? 'সময় বেঁধে রাখো' : 'সবাইকে পাঠাও';
  const go_ = h('button', { type: 'button', class: 'main', id: 'il-go', onclick: async () => {
    const x = ex.value.trim(); if (!x) { err.textContent = 'নোটিফিকেশনের লেখাটি দিন।'; return; } const due = !sent && late ? new Date(time.value).getTime() : null; if (!sent && late && !(due > Date.now() + 5 * 6e4)) { err.textContent = why({ code: 'due' }); return; }
    if (!sent && !late && !await ask('সবাইকে পাঠাবেন?', `"${title}" এখনই সবার ফোনে নোটিফিকেশন হয়ে যাবে। পরে লেখা সংশোধন করা যাবে, কিন্তু ফোনে উঠে যাওয়া নোটিফিকেশন ফেরানো যায় না।`, 'পাঠাও', false)) return;
    go_.disabled = true; err.textContent = ''; try {
      const pics = await mapImages(doc, async s => { if (s?.startsWith('data:')) return s; const b = await assetBlob(s); if (!b) throw new Error('একটি ছবি পাওয়া যায়নি। ছবিটি মুছে আবার বসান।'); return new Promise((ok, no) => { const f = new FileReader; f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); });
      const r = await api('admin/ilm', { ...(was && { id }), title, doc: pics, excerpt: x, mins: len, due }); await go.mark(note.id, r.id);
      if (r.khobor) { st.textContent = 'পাঠ প্রকাশ হয়েছে, ফোনে ফোনে যাচ্ছে…'; try { await push(r.khobor); } catch (e) { console.error(e); /* বাকিটুকু সার্ভারের ঘড়ি নিজে পাঠায় */ } }
      d.close(); toast(sent ? 'সংশোধন প্রকাশ হয়েছে। সবাই এখন নতুনটিই দেখবেন।' : due ? `রাখা হলো। ${when(due, true)} নিজে থেকেই যাবে, ইনশাআল্লাহ।` : 'আলহামদুলিল্লাহ, পাঠ সবার কাছে পাঠানো হয়েছে।', 'পাঠটি দেখুন', () => sent || !due ? open(r.id) : peek(), 9000);
    } catch (e) { console.error(e); err.textContent = why(e); go_.disabled = false; }
  } }, icon('megaphone'), h('span', {}, label()));
  const peek = () => { d.close(); view({ t: title, doc }, { sub: [day(late && time.value ? new Date(time.value) : Date.now()), mins(len)], foot: h('p', { class: 'ilpeek' }, 'এটি শুধু আপনার দেখার জন্য, এখনো পাঠানো হয়নি।'), onEnd: () => send(note, { title, doc }) }); };
  const d = sheet(sent ? 'পাঠ সংশোধন' : 'ইলমের বাক্সে পাঠান', h('div', { class: 'sets ilsend' },
    h('div', { class: 'kprev', 'aria-hidden': 'true' }, h('i', {}, icon('logo')), h('div', {}, h('small', {}, 'ইলম দফতর, এখন'), h('strong', { dir: 'auto' }, title), pb)),
    h('div', { class: 'fields' }, h('label', { class: 'full' }, h('span', {}, 'নোটিফিকেশনে নামের নিচে যা দেখাবে', n), ex)),
    h('button', { type: 'button', class: 'plain ilpv', onclick: peek }, icon('mushaf'), h('span', {}, `পুরো পাতাটি দেখে নিন (${mins(len)})`)),
    c.mind.map(x => h('p', { class: 'ilwarn' }, x)), sent ? h('p', {}, 'নতুন করে নোটিফিকেশন যাবে না; পাঠটি যিনিই খুলবেন সংশোধিত লেখা দেখবেন।') : [pick, h('div', { class: 'fields' }, box)], err, st, h('div', { class: 'acts' }, go_)), { class: 'big' });
  ex.dispatchEvent(new Event('input'));
}
/* ---------- অ্যাডমিন পাতার ঘর ---------- */
export function desk(shut) {
  const box = h('div', { class: 'olds' });
  const row = x => h('div', { class: 'pay' }, h('p', {}, h('strong', { dir: 'auto' }, x.t)), h('small', {}, x.st === 'wait' ? `যাবে: ${when(x.due, true)}` : `${when(x.at, true)}, নোটিফিকেশন উঠেছে ${num(x.shown)}টি ফোনে${x.edited ? ', সংশোধিত' : ''}`),
    h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: async () => { if (!await ask(x.st === 'wait' ? 'পাঠটি বাতিল করবেন?' : 'পাঠটি তুলে নেবেন?', x.st === 'wait' ? 'নির্ধারিত সময়ে আর যাবে না। আপনার নোটে লেখাটি থেকে যাবে।' : 'ইলমের বাক্স থেকে সরে যাবে, শেয়ার করা লিঙ্কও খুলবে না। আপনার নোটে লেখাটি থেকে যাবে।', x.st === 'wait' ? 'বাতিল করো' : 'তুলে নাও')) return; try { await api('admin/ilm/del', { id: x.id }); load(); } catch (e) { toast(why(e)); } } }, x.st === 'wait' ? 'বাতিল' : 'তুলে নাও'),
      x.st === 'sent' ? h('button', { type: 'button', class: 'plain', onclick: () => { shut(); open(x.id); } }, 'দেখুন') : null, h('button', { type: 'button', class: 'main', onclick: async () => { try { const f = await api('admin/ilm/one?id=' + x.id); shut(); await go.write(x.id, f); } catch (e) { toast(why(e)); } } }, x.st === 'wait' ? 'লেখা বা সময় বদলান' : 'সংশোধন')));
  const load = async () => { let r; try { r = await api('admin/ilm'); } catch (e) { return toast(why(e)); } const w = r.list.filter(x => x.st === 'wait'), s = r.list.filter(x => x.st === 'sent'); box.replaceChildren(...[w.length ? h('h3', {}, 'সময় বাঁধা') : null, ...w.map(row), s.length ? h('h3', {}, 'পাঠানো পাঠ') : null, ...s.map(row), r.list.length ? null : h('p', {}, 'এখনো কোনো পাঠ যায়নি। প্রথমটি লিখে ফেলুন।')].filter(Boolean)); };
  load(); return h('section', { class: 'ildesk' }, h('h3', {}, 'নতুন পাঠ'), h('p', {}, 'পুরো পর্দার লেখার পাতা খুলবে। আয়াত ও হাদিস "বসাও" বোতাম থেকে সাজিয়ে বসে, লেখা নিজে জমে। শেষ হলে উপরের "পাঠাও" চাপুন। দিনে একটির বেশি না পাঠানোই ভালো, নইলে মানুষ নোটিফিকেশন বন্ধ করে দেন।'), h('button', { type: 'button', class: 'main ilnew', onclick: async () => { shut(); await go.write('new'); } }, icon('pencil'), h('span', {}, 'পাঠ লেখা শুরু করুন')), box);
}
