# ইলম দফতর (Ilm Daftar): বাংলা, আরবি ও ইংরেজি নোট

নেট ছাড়াই চলা নোট অ্যাপ (PWA)। ডাটা ডিভাইসে থাকে, লগইন করলে সব ডিভাইসে সিঙ্ক হয়।

```
npm ci          # একবার
npm test        # সার্চ ও এনক্রিপশনের পরীক্ষা
npm run build   # src/ থেকে public/
node tests/serve.mjs   # http://localhost:8123
python3 tests/e2e.py   # পুরো অ্যাপের ব্রাউজার পরীক্ষা (Playwright + Chrome)
```

## কোন ফাইলে কী (শেখার ক্রম)

1. `static/index.html`: খালি খোলস, এখান থেকে সব শুরু
2. `src/i18n.js`: তিন ভাষার সব লেখা। অ্যাপের নাম বদলাতে `app` লাইন আর `static/` ফোল্ডারের দুটি ফাইল
3. `src/style.css`: রং ও সাজ। উপরের `:root` লাইনেই সব রং
4. `src/db.js`: নোট জমা ও আগের ভার্সন
5. `src/search.js`: স্মার্ট সার্চ
6. `src/editor.js`: লেখার পাতা, ডান-বাম দিক, কিতাবের উৎস
7. `src/crypto.js`: গোপন নোট
8. `src/export.js`: PDF, Word, ব্যাকআপ
9. `src/sync.js`: সিঙ্ক ইঞ্জিন, আর `src/account.js`: লগইন, ডিভাইস, প্ল্যান ও অ্যাডমিনের পর্দা
10. `server/`: সার্ভার (`auth.js`, `sync.js`, `pay.js`, `mail.js`), আর `migrations/`: ডাটাবেসের গঠন
11. `src/app.js`: সব জোড়া লাগিয়ে পুরো পর্দা

বর্তমান অবস্থা ও পরের কাজ: `docs/STATE.md`
