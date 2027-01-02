// আমানাহ ভল্টের দরজা (amanah.ilmchat.com)। ভল্টের সার্ভার, লগইন ও তথ্য সম্পূর্ণ আলাদা; এখান থেকে কিছু যায় না, ওখান থেকে কিছু আসে না।
// কখনো iframe-এ খোলা যাবে না: তালার পাতা অন্য পাতার ভেতরে ঢুকলে ঠকানোর সুযোগ তৈরি হয়। Android অ্যাপে আলাদা জানালা (Vault.java), ব্রাউজারে আলাদা ট্যাব।
import { h, icon, sheet, toast } from './ui.js';
import { t } from './i18n.js';
import * as N from './native.js';
const URL_ = 'https://amanah.ilmchat.com/', SEEN = 'ilm-vault-seen';
const go = () => {
  if (N.store()) return N.call('openUrl', URL_); // ভল্টের ভেতরে নিজের পেইড প্ল্যান আছে, তাই Play-এর অ্যাপের ভেতরে খোলে না
  if (N.app && typeof N.app.vault === 'function') return N.call('vault', t('back'), t('vltFull'), t('vltOff'));
  if (N.app) toast(t('vltOld'), null, null, 7000); // পুরনো APK: ব্রাউজারে খোলে
  window.open(URL_, '_blank', 'noopener,noreferrer');
};
const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } };
export function open() {
  if (seen()) return go();
  const line = (ic, a, b) => h('li', {}, icon(ic), h('span', {}, h('strong', {}, t(a)), h('small', {}, t(b))));
  const d = sheet(t('vlt'), h('div', { class: 'dbody vlt' }, h('p', {}, t('vltWhat')), h('ul', {}, line('user', 'vltA', 'vltA2'), line('lock', 'vltB', 'vltB2'), line('download', 'vltC', 'vltC2'), N.store() ? null : line('tick', 'vltD', 'vltD2')),
    h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, t('cancel')), h('button', { type: 'button', class: 'main', onclick: () => { try { localStorage.setItem(SEEN, '1'); } catch {} d.close(); go(); } }, t('vltGo')))), { class: 'small' });
}
