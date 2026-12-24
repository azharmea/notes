// শেয়ার করার পর্দা: ব্যক্তিগত, লিংক দিয়ে, বা আমার পাতায়। প্রকাশিত লেখা দেখায় server/share.js।
import * as Y from './sync.js';
import * as A from './account.js';
import { api } from './sync.js';
import { t, when, lang } from './i18n.js';
import { h, icon, btn, toast, sheet, ask, form } from './ui.js';

let X; export const setup = x => { X = x; }; // {flush, note(id), text(note), open(id)}
const BNC = { ক: 'k', খ: 'kh', গ: 'g', ঘ: 'gh', ঙ: 'ng', চ: 'c', ছ: 'ch', জ: 'j', ঝ: 'jh', ঞ: 'n', ট: 't', ঠ: 'th', ড: 'd', ঢ: 'dh', ণ: 'n', ত: 't', থ: 'th', দ: 'd', ধ: 'dh', ন: 'n', প: 'p', ফ: 'f', ব: 'b', ভ: 'v', ম: 'm', য: 'j', র: 'r', ল: 'l', শ: 'sh', ষ: 'sh', স: 's', হ: 'h' };
const BNV = { অ: 'o', আ: 'a', ই: 'i', ঈ: 'i', উ: 'u', ঊ: 'u', ঋ: 'ri', এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou', 'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', 'ং': 'ng', 'ঃ': '', 'ঁ': '', 'ৎ': 't' };
const ARC = { ا: 'a', أ: 'a', إ: 'i', آ: 'a', ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'h', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 's', ض: 'd', ط: 't', ظ: 'z', ع: 'a', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', ة: 'a', و: 'w', ي: 'y', ى: 'a', ئ: 'y', ؤ: 'w' };
// শিরোনাম থেকে ইংরেজি অক্ষরের ছোট ঠিকানা; লেখক চাইলে বদলাতে পারেন
export function slugify(s) {
  // য়, ড়, ঢ় সবসময় "অক্ষর + নুকতা" হয়ে আসে (NFC-র নিয়ম), তাই জোড়া ধরে পড়া হয়
  const u = s.normalize('NFC').match(/.\u09bc|[^]/gu) || [], con = x => ({ 'য\u09bc': 'y', 'ড\u09bc': 'r', 'ঢ\u09bc': 'rh' })[x] ?? BNC[x]; let o = '';
  u.forEach((x, i) => { const k = con(x), n = u[i + 1]; if (k) o += k + (n && con(n) ? 'o' : ''); else if (x in BNV) o += BNV[x]; else if (x in ARC) o += ARC[x]; else if (/[০-৯]/.test(x)) o += x.charCodeAt(0) - 0x9e6; else if (!/\p{M}/u.test(x)) o += x; });
  return o.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}
const why = e => A.why(e);
const run = async f => { try { return await f(); } catch (e) { if (!e.code) console.error(e); toast(why(e), null, null, 8000); } };
const say = (text, label, f) => { const d = sheet(t('share'), [h('p', {}, text), label && h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', onclick: () => { d.close(); f(); } }, label))].filter(Boolean)); };
const urlOf = (host, me, s) => `https://${host}/` + (s.mode === 'page' ? `@${me.username}/${s.slug}` : s.id);
async function copy(u) { try { await navigator.clipboard.writeText(u); toast(t('linkCopied')); } catch { toast(u, null, null, 15000); } }
const linkBox = (u, title) => h('div', { class: 'linkbox' }, h('a', { href: u, target: '_blank', rel: 'noopener', dir: 'ltr' }, u.slice(8)), h('div', { class: 'acts' }, navigator.share && h('button', { type: 'button', class: 'plain', onclick: () => navigator.share({ title, url: u }).catch(() => {}) }, t('sendTo')), h('button', { type: 'button', class: 'main', onclick: () => copy(u) }, icon('copy'), t('copyLink'))));

export async function open(id) {
  const n = X.note(id); if (!n) return;
  if (n.enc) return say(t('shareSecret'));
  if (!Y.account() || Y.state() === 'login') return say(t('shareLogin'), t('signIn'), A.signIn);
  await X.flush(); const r = await run(() => api('share?note=' + encodeURIComponent(id))); if (!r) return;
  if (!r.host) return say(t('shareSoon')); if (!r.emailOk) return say(t('shareMail'), t('verifyBtn'), A.proveMail);
  const s = r.share; if (s?.blocked) return say(t('shareBlocked'));
  let mode = s ? s.mode : 'link'; const title = n.title, body = n.text.replace(/\s+/g, ' ').trim(), F = {};
  const inp = (k, label, value, a = {}) => h('label', { class: 'full' }, h('span', {}, label), F[k] = h('input', { id: 'sh-' + k, value: value || '', dir: 'auto', autocomplete: 'off', ...a }));
  const err = h('p', { class: 'err', role: 'alert' }), go = h('button', { type: 'button', class: 'main', onclick: publish });
  const urow = r.me.username ? null : inp('username', t('username'), '', { dir: 'ltr', maxlength: 30, autocapitalize: 'none' }), pre = h('small', { dir: 'ltr', class: 'pre' });
  const srow = inp('slug', t('slug'), s?.slug || slugify(title) || slugify(body.slice(0, 30)), { dir: 'ltr', maxlength: 60, autocapitalize: 'none' }), brow = inp('bio', t('bio'), r.me.bio, { maxlength: 200 });
  const paint = () => { const p = mode === 'page', off = mode === 'off'; for (const e of [urow, srow, brow]) if (e) e.hidden = !p; box.hidden = off; pre.hidden = !p; pre.textContent = p ? `${r.host}/@${r.me.username || F.username?.value.trim().toLowerCase() || '…'}/${F.slug.value.trim() || '…'}` : ''; go.className = off ? 'danger' : 'main'; go.hidden = off && !s; go.textContent = t(off ? 'unshare' : !s ? 'publish' : r.stale ? 'publishNew' : 'save'); };
  const opt = (v, ic, l, w) => h('label', { class: 'way' }, h('input', { type: 'radio', name: 'way', value: v, checked: mode === v, onchange: () => { mode = v; err.textContent = ''; paint(); } }), icon(ic), h('span', {}, h('strong', {}, l), h('small', {}, w)));
  const box = h('div', { class: 'fields' }, inp('name', t('penName'), r.me.name || r.me.username, { maxlength: 60 }), urow, srow, pre, brow);
  box.addEventListener('input', paint);
  const d = sheet(t('share'), h('div', { class: 'share' },
    s ? [linkBox(urlOf(r.host, r.me, s), title), r.stale ? h('p', { class: 'note' }, t('staleWhy')) : h('p', {}, `${t('sharedAt')} ${when(s.updated, true)}`)] : null,
    h('div', { class: 'ways', role: 'radiogroup', 'aria-label': t('share') }, opt('off', 'lock', t('wayOff'), t('wayOffW')), opt('link', 'link', t('wayLink'), t('wayLinkW')), opt('page', 'globe', t('wayPage'), t('wayPageW'))),
    box, !s && h('p', { class: 'note' }, t('beforePub')), err, h('div', { class: 'acts' }, go)));
  paint();
  async function publish() {
    if (go.disabled) return; go.disabled = true; err.textContent = '';
    try {
      if (mode === 'off') { await api('share/off', { note: id }); d.close(); toast(t('unshared')); return; }
      await X.flush(); let rev = await Y.sent(id); for (let k = 0; rev == null && k < 3; k++) { Y.include(id); await Y.sync(); rev = await Y.sent(id); } if (rev == null) { err.textContent = t('e_notyet'); return; }
      await api('share', { note: id, rev, mode, lang: lang(), name: F.name.value.trim(), bio: F.bio.value.trim(), slug: F.slug.value.trim(), ...(urow && { username: F.username.value.trim() }) });
      api('me').then(x => x.me && Y.setMe(x.me)).catch(() => {}); d.close(); toast(t('published')); open(id);
    } catch (e) { if (!e.code) console.error(e); err.textContent = why(e); } finally { go.disabled = false; }
  }
}
// আমার পাতা: সব প্রকাশিত লেখা এক জায়গায়
export async function mine() {
  const r = await run(() => api('shares')); if (!r) return; const pub = r.list.some(s => s.mode === 'page' && !s.blocked && !s.hidden), u = `https://${r.host}/@${r.me.username}`;
  const d = sheet(t('myPage'), h('div', { class: 'share' }, r.host && pub ? linkBox(u, r.me.name) : null,
    r.list.length ? h('div', { class: 'devs' }, r.list.map(s => h('div', {}, icon(s.mode === 'page' ? 'globe' : 'link'), h('span', {}, h('strong', { dir: 'auto' }, s.title || t('untitled')), h('small', {}, s.blocked ? t('blockedS') : s.hidden ? t('hiddenS') : `${t(s.mode === 'page' ? 'wayPage' : 'wayLink')}, ${when(s.updated)}`)), h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); open(s.note); } }, t('change'))))) : h('p', {}, t('noShares')),
    h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: async () => { d.close(); const v = await form(t('writer'), { fields: [{ k: 'name', label: t('penName'), value: r.me.name || r.me.username || '', maxlength: 60, required: true, w: 'full' }, { k: 'bio', label: t('bio'), value: r.me.bio || '', maxlength: 200, w: 'full' }], check: async v => { try { await api('author', v); return ''; } catch (e) { return why(e); } } }); if (v) toast(t('saved')); mine(); } }, t('writer')))));
}
