// ocr (ছবি থেকে লেখার ভাণ্ডার) বড় বলে নেওয়া হয় না, দরকারে নেট থেকে একবার নামে।
// বিল্ড করা অ্যাপ (public/) APK-র ভেতরে নেয়, আর _headers থেকে নিরাপত্তার নিয়মটি (CSP) Java-তে তোলে
import fs from 'node:fs';
const D = 'android/app/src/main/assets/www', skip = /^(ocr|ip|aya|og\.png|tf|sw\.js|_headers|ilm-daftar\.apk|apk\.json|\.well-known|privacy.*|_redirects|robots.*)$/;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); for (const f of fs.readdirSync('public')) if (!skip.test(f)) fs.cpSync('public/' + f, D + '/' + f, { recursive: true });
const csp = /Content-Security-Policy: (.+)/.exec(fs.readFileSync('static/_headers', 'utf8'))[1].trim();
fs.writeFileSync('android/app/src/main/java/com/azharmea/ilmdaftar/BuildInfo.java', `package com.azharmea.ilmdaftar;\n\n/** android/bundle.mjs নিজে লেখে, হাতে বদলাবেন না */\nfinal class BuildInfo { static final String CSP = ${JSON.stringify(csp)}; }\n`);
if (!fs.existsSync(D + '/index.html')) throw new Error('index.html নেই'); console.log('APK-র ভেতরে', fs.readdirSync(D).length, 'টি ফাইল/ফোল্ডার');
