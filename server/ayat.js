// notes.ilmchat.com/2.255: অ্যাপই খোলে, তবে মাথায় ওই আয়াতের নাম ও অর্থ থাকে, যাতে WhatsApp ও Facebook-এ লিঙ্কের সঙ্গে দেখা যায়
export const AYAH = /^\/(\d{1,3})[.:](\d{1,3})(?:-(\d{1,3}))?\/?$/;
const bnNum = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
export async function ayat(env, req, url) {
  const [, s, a, b] = AYAH.exec(url.pathname), home = new Response(null, { status: 302, headers: { location: '/', 'cache-control': 'no-store' } }); if (+s < 1 || +s > 114) return home;
  const r = await env.ASSETS.fetch(new Request(`${url.origin}/aya/${+s}.json`)); if (!r.ok) return home; const d = await r.json(), to = Math.min(b ? +b : +a, d.b.length); if (+a < 1 || +a > d.b.length || to < +a) return home;
  const name = `সূরা ${d.n}, আয়াত ${bnNum(+a)}${to > +a ? '-' + bnNum(to) : ''}`, long = d.b.slice(a - 1, to).join(' '), desc = long.length > 280 ? long.slice(0, long.lastIndexOf(' ', 280)) + '…' : long, here = `${url.origin}/${+s}.${+a}${to > +a ? '-' + to : ''}`;
  return dress(env, url, name, desc, here);
}
// পাকা নোটের আমন্ত্রণ বা খাতার লিঙ্ক: notes.ilmchat.com/p-…; কার খাতা বা কত টাকা, তা প্রিভিউতে কখনো দেখানো হয় না
export const INVITE = /^\/p-[\w-]{16,64}$/;
export const invited = (env, url) => dress(env, url, 'পাকা নোট', 'দুজনের লেনদেনের খাতা, যা চুপচাপ মোছা যায় না। খুলতে লগইন করুন।', url.origin + '/', true);
export async function dress(env, url, name, desc, here, hush) {
  const page = await env.ASSETS.fetch(new Request(url.origin + '/', { headers: { accept: 'text/html' } })), meta = { 'og:type': 'article', 'og:site_name': 'ইলম দফতর', 'og:title': name, 'og:description': desc, 'og:url': here, 'og:image': url.origin + '/og.png', 'og:image:width': '1200', 'og:image:height': '630', 'og:locale': 'bn_BD' };
  const out = new HTMLRewriter().on('title', { element(e) { e.setInnerContent(name + ' · ইলম দফতর'); } }).on('meta[name=description]', { element(e) { e.setAttribute('content', desc); } })
    .on('head', { element(e) { const q = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); e.append(Object.entries(meta).map(([k, v]) => `<meta property="${k}" content="${q(v)}">`).join('') + `<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${here}">`, { html: true }); } }).transform(page);
  const H = new Headers(out.headers); H.delete('etag'); H.set('cache-control', 'public, max-age=300'); if (hush) { H.set('x-robots-tag', 'noindex'); H.set('cache-control', 'no-store'); } return new Response(out.body, { status: 200, headers: H });
}
