# ইলম দফতর: হস্তান্তরের দলিল (v2.0, ২০২৬-১২-২৫)

মালিক: Azharmea (আজহারুল ইসলাম)। এই ফাইলে কোনো পাসওয়ার্ড বা চাবি লেখা নেই, লিখবেনও না।

## ঠিকানা
| কী | কোথায় |
|---|---|
| অ্যাপ | https://notes.ilmchat.com |
| পরিচিতি ও নামানোর সাইট | https://daftar.ilmchat.com (কোড: github.com/azharmea/ilmdafrar, Cloudflare Pages প্রজেক্ট `daftarilmchat`) |
| অ্যাডমিন | https://notes.ilmchat.com/admin (শুধু azharmea@gmail.com) |
| APK নামানো | https://notes.ilmchat.com/ilm-daftar.apk |
| প্রাইভেসি | https://notes.ilmchat.com/privacy |
| শেয়ার করা নোট | https://ilmdaftar.pages.dev |
| কোড | github.com/azharmea/notes (প্রাইভেট, কখনো পাবলিক করবেন না) |
| APK ও AAB-এর সব সংস্করণ | github.com/azharmea/notes/releases |
| Android প্যাকেজের নাম | `com.azharmea.ilmdaftar` (কখনো বদলাবে না) |

## কোথায় চলে
সব Cloudflare-এ, ilmchat.com যে অ্যাকাউন্টে আছে সেখানে: Worker `notes`, ডাটাবেস D1 `az-notes-db`, ফাইল R2 `az-notes-files`, শেয়ারের Pages `ilmdaftar`, ইমেইল `notes@ilmchat.com`। Google লগইনের প্রজেক্ট Google Cloud Console-এ।

## কোন অ্যাকাউন্টে কী
| অ্যাকাউন্ট | কী আছে |
|---|---|
| azgroup.apps@gmail.com | Google Cloud: "Ilm Daftar" প্রজেক্ট, Google লগইন, Publish app |
| ilmchat.com@gmail.com | Cloudflare: সাইট, ডাটাবেস, ফাইল, ব্যাকআপ (মালিক মিলিয়ে নেবেন) |
| azharmea@gmail.com | অ্যাপের অ্যাডমিন, পেমেন্ট ও অভিযোগের ইমেইল |
| GitHub: azharmea | কোড, চাবির ফাইল, APK |

## GitHub Secret (Settings → Secrets and variables → Actions)
| নাম | কাজ | হারালে |
|---|---|---|
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | সাইট লাইভ করা | Cloudflare থেকে নতুন বানানো যায় |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google লগইন | Google Cloud থেকে নতুন বানানো যায় |
| `KEYSTORE_PASSWORD` | APK সই করা | **ফেরানো যায় না।** Secret পরে আর দেখা যায় না, তাই নিজের কাছে লিখে রাখুন |

## Android চাবি
ফাইল: `android/signing/release.keystore`, নাম (alias) `ilmdaftar`। চাবি আর পাসওয়ার্ড দুটো একসঙ্গে লাগে। চাবির ফাইল নামিয়ে দুটি আলাদা জায়গায় রাখুন, পাসওয়ার্ড রাখুন অন্য জায়গায়। এর একটি হারালে পুরনো APK-র ওপর আর কখনো আপডেট বসবে না।

## হালনাগাদ
- **সাইট ও অ্যাপ:** `main`-এ কোড উঠলে GitHub নিজে পরীক্ষা করে লাইভ করে। বসানো অ্যাপও নেট পেলে নতুন পাতা নিজে নামিয়ে নেয়, APK নতুন করে লাগে না।
- **হিজরি তারিখ:** চাঁদ দেখা অনুযায়ী মাসে একবার অ্যাডমিন পাতা → "হিজরি তারিখের সংশোধন" মেলান।
- **APK নিজে:** শুধু `android/` বদলালে, বা GitHub → Actions → apk → Run workflow চাপলে।
- **আগের সংস্করণে ফেরা:** GitHub-এ খারাপ বদলটি Revert করলে আগেরটি লাইভ হয়।

## নিজের কম্পিউটারে
`npm ci`, `npm run build`, `node tests/serve.mjs` → http://localhost:8123। কোন ফাইলে কী আছে: `README.md`। প্রতিটি অংশের নিয়ম: `docs/STATE.md`।

## ব্যাকআপ
রোজ রাত ৪:১৭-তে (রিয়াদ) পুরো ডাটাবেস R2-এর `backup/`-এ যায়, ১৪ দিন থাকে। একই অ্যাকাউন্টে বলে মাসে একবার নামিয়ে অন্যত্র রাখুন। ফেরানো: `scripts/restore.mjs`।

## সবাইকে দেওয়ার আগে বাকি
1. আসল ফোনে Google লগইন, দুই ডিভাইসে সিঙ্ক, PDF ও শেয়ার লিংক পরীক্ষা।
2. Google Cloud → Audience → Publish app, না হলে বাইরের মানুষ Google দিয়ে ঢুকতে পারবে না।
3. মুসহাফের পাতার ফন্টের জন্য বাদশাহ ফাহাদ কমপ্লেক্সের অনুমতি।
4. একজন হাফেজকে দিয়ে মুসহাফের কিছু পাতা মেলানো।
5. অ্যাডমিন পাতায় প্ল্যানের দাম ও বিকাশ/নগদ নম্বর।
6. Play Store চাইলে: `ilm-daftar.aab` তোলা; Play App Signing-এর SHA-256 ছাপটিও `static/.well-known/assetlinks.json`-এ যোগ করতে হবে, নইলে উপরে ঠিকানার বার দেখাবে।
