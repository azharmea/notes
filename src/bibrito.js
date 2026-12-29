// হিসাবের বিবরণী (স্টেটমেন্ট) PDF: অ্যাপ আর লিঙ্কের পাতা (statement.html) একই জিনিস বানায়। ফোনেই তৈরি হয়, কোথাও পাঠানো হয় না।
// লেখা সবসময় textContent দিয়ে বসে, তাই নাম বা বিবরণে কোড থাকলেও চলে না
import { draw, CW, X } from './pdf-core.js';
import * as R from './hisab-rules.js';
import { say } from './hisab-words.js';
const CSS = `.pdfdoc{--ink:#12151f;--dim:#5a6070;--line:#dde0ea;--neel:#1d2b78;position:relative;width:${CW}px;color:var(--ink);background:#fff;font:400 14px/1.55 "Q UI",sans-serif;font-variant-numeric:tabular-nums}.pdfdoc *{box-sizing:border-box;margin:0}[dir=rtl] .au{text-align:right}[dir=ltr] .au{text-align:left}
.sh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:30px;align-items:end;padding-bottom:16px;border-bottom:3px solid var(--neel)}.sh h1{font:400 33px/1.3 "Q Head","Q UI",serif;color:var(--neel);overflow-wrap:anywhere}.sh div{text-align:end}.sh b{display:block;font:600 17px/1.5 "Q UI",sans-serif}.sh small,.sp small{font-size:13px;color:var(--dim)}
.sp{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:30px;padding:20px 0 18px}.sp strong{display:block;font:600 21px/1.45 "Q UI",sans-serif;overflow-wrap:anywhere}.sp div+div{text-align:end}.sp div+div strong{font-size:16px;line-height:1.9}
.ss{display:grid;grid-template-columns:1fr 1fr 1fr 1.25fr;border:1px solid var(--line);border-radius:12px;overflow:hidden}.ss>div{padding:13px 15px;min-width:0}.ss>div+div{border-inline-start:1px solid var(--line)}.ss small{display:block;font-size:12.5px;color:var(--dim)}.ss b{display:block;font:600 16px/1.6 "Q UI",sans-serif;overflow-wrap:anywhere}.ss .z{background:var(--neel);color:#fff;border-color:var(--neel)!important}.ss .z small{color:#cfd6ff}
.pr,.pt{display:grid;grid-template-columns:100px minmax(0,1fr) 106px 106px 113px;gap:9px;padding:7px 4px;border-bottom:1px solid var(--line)}.pr>:nth-child(n+3),.pt>:nth-child(n+3){text-align:end;overflow-wrap:anywhere}.pt{padding-top:28px;padding-bottom:7px;border-bottom:1.6px solid var(--ink);font-weight:600;font-size:13px}.pr>:nth-child(n+3){font-size:13.4px}.pr p{white-space:pre-line;overflow-wrap:anywhere}.pr>:first-child{color:var(--dim)}.pr>:last-child{font-weight:600}.pr.o{color:var(--dim)}.pr.t{border-bottom:3px double var(--ink);font-weight:600}
.sx{padding-top:24px;font:600 19px/1.6 "Q UI",sans-serif;color:var(--neel)}.sn{padding-top:7px;font-size:12.5px;line-height:1.7;color:var(--dim)}
.foot{position:absolute;left:${X}px;right:${X}px;bottom:30px;text-align:center;font:400 12px/1.4 "Q UI",sans-serif;color:#7b8090}`;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(x => x != null)); return e; }, auto = (tag, s) => { const e = el(tag, 'au', s); e.dir = 'auto'; return e; }, iso_ = s => `\u2068${s}\u2069`; // আরবি লেখার ভেতরে বাংলা নাম এলেও ক্রম ঠিক থাকে
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
// এই মাস, গত মাস, সব
export const span = (k, d = new Date()) => k === 'now' ? [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(d)] : k === 'last' ? [iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))] : ['', ''];
// সময়ের ভেতরের লেখা, আগের জের আর যোগফল। আগের জের + দেওয়া − পাওয়া = শেষ জের, সবসময়
export function slice(b, from = '', to = '') { const all = R.running(b), rows = all.filter(l => (!from || l.day >= from) && (!to || l.day <= to)), open = from ? all.filter(l => l.day < from).reduce((n, l) => n + l.d * l.a, 0) : 0, gave = rows.reduce((n, l) => n + (l.d > 0 ? l.a : 0), 0), got = rows.reduce((n, l) => n + (l.d < 0 ? l.a : 0), 0); return { rows, open, gave, got, end: open + gave - got }; }
export const fileName = (lang, name) => `${say(lang, 'stT')} - ${name} - ${iso(new Date())}`;
export async function statement({ lang, who, name, cur, book, from = '', to = '', step }) {
  const t = (k, a, c) => say(lang, k, a, c), day = (d, o) => R.dayText(lang, d, o), n = v => R.money(lang, v, '').trim(), sg = v => (v < 0 ? '−' : '') + n(v), m = v => (v < 0 ? '− ' : '') + R.money(lang, v, cur), S = slice(book, from, to), first = R.list(book)[0]?.day;
  const short = { month: 'short' }, per = from && to ? `${day(from)} – ${day(to)}` : first ? `${day(first)} – ${day(to || iso(new Date()))}` : t('stAll'), box = (k, v, c) => el('div', c, el('small', '', t(k)), el('b', '', m(v)));
  const line = (c, ...x) => el('div', c, ...x.map(v => v instanceof Node ? v : el('span', '', v ?? ''))), what = l => { const p = auto('p', l.n || t(l.d > 0 ? 'stGave' : 'stGot')); if (l.e) p.append(` (${t('edited')})`); return p; };
  const root = el('div', 'pdfdoc',
    el('div', 'sh', auto('h1', who), el('div', '', el('b', '', t('stT')), el('small', '', per))),
    el('div', 'sp', el('div', '', el('small', '', t('stFor')), auto('strong', name)), el('div', '', el('small', '', t('fCur')), el('strong', '', cur))),
    el('div', 'ss', box('stOpen', S.open), box('stGave', S.gave), box('stGot', S.got), box('stEnd', S.end, 'z')),
    line('pt', t('day'), t('what'), t('stGave'), t('stGot'), t('stBal')),
    S.open ? line('pr o', from ? day(from, short) : '', t('stOpen'), '', '', sg(S.open)) : null,
    ...S.rows.map(l => line('pr', day(l.day, short), what(l), l.d > 0 ? n(l.a) : '', l.d < 0 ? n(l.a) : '', sg(l.run))),
    S.rows.length ? null : line('pr', '', t('stNone'), '', '', ''),
    line('pr t', '', t('stEnd'), n(S.gave), n(S.got), sg(S.end)),
    el('p', 'sx', S.end ? `${t('pubOwe', iso_(S.end > 0 ? who : name), iso_(S.end > 0 ? name : who))}: ${iso_(R.money(lang, S.end, cur))}` : t('even')),
    el('p', 'sn', say(lang, 'stNote').replaceAll('#', () => iso_(who))));
  for (const e of root.children) e.dir = lang === 'ar' ? 'rtl' : 'ltr'; const made = t('stMade', day(iso(new Date()))), num = v => new Intl.NumberFormat({ bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-nu-arab' }[lang]).format(v);
  return draw(root, { again: root.querySelector('.pt'), css: CSS, lang, title: fileName(lang, name), step, foot: (p, all) => `${made}  |  ${num(p)} / ${num(all)}` });
}
