// শেয়ারের ফ্রি ঠিকানা (Cloudflare Pages)। নিজের কোনো ডাটা নেই: পাতা চাইলে ভেতরের পথে notes Worker-কে জিজ্ঞেস করে।
const HOST = 'ilmdaftar.pages.dev';
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (/^\/(fonts\/.+|share\.css|og\.png|icon-192\.png|robots\.txt)$/.test(u.pathname)) return env.ASSETS.fetch(req);
    const H = new Headers(req.headers); for (const [k, v] of [['x-tz', req.cf?.timezone], ['x-land', req.cf?.country]]) if (v) H.set(k, v); // পাঠকের দেশের ঘড়ির জন্য; কোথাও জমা থাকে না
    const r = new Request(`https://${HOST}/_s${u.pathname}${u.search}`, { method: req.method, headers: H, body: req.method === 'POST' ? req.body : undefined, redirect: 'manual', ...(req.method === 'POST' && { duplex: 'half' }) });
    return env.NOTES.fetch(r);
  },
};
