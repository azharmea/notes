// শেয়ারের ফ্রি ঠিকানা (Cloudflare Pages)। নিজের কোনো ডাটা নেই: পাতা চাইলে ভেতরের পথে notes Worker-কে জিজ্ঞেস করে।
const HOST = 'ilmdaftar.pages.dev';
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (/^\/(fonts\/.+|share\.css|og\.png|icon-192\.png|robots\.txt)$/.test(u.pathname)) return env.ASSETS.fetch(req);
    const r = new Request(`https://${HOST}/_s${u.pathname}`, { method: req.method, headers: req.headers, body: req.method === 'POST' ? req.body : undefined, redirect: 'manual', ...(req.method === 'POST' && { duplex: 'half' }) });
    return env.NOTES.fetch(r);
  },
};
