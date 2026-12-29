#!/bin/bash
# প্রথমবার ডাটাবেস ও ফাইল-ভাণ্ডার বানায়, পরে শুধু বদলটুকু বসায়। কোনো ডাটা মোছে না।
set -euo pipefail
DB=az-notes-db; W="npx wrangler"; CFG=wrangler.deploy.jsonc
# পাহারা: "notes" নামে অন্য কারও Worker থাকলে তার ওপর বসা যাবে না
API="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts/notes/settings"
CODE=$(curl -s -o /tmp/w.json -w '%{http_code}' -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$API")
if [ "$CODE" = 200 ]; then
  node -e 'const b=JSON.parse(require("fs").readFileSync("/tmp/w.json")).result.bindings||[];process.exit(b.some(x=>x.name==="FILES"&&x.bucket_name==="az-notes-files")?0:1)' || { echo "থামলাম: notes নামে অন্য একটি Worker আছে"; exit 1; }
  echo "notes Worker আমাদেরই, হালনাগাদ হবে"
elif [ "$CODE" = 404 ]; then echo "notes নামটি খালি, নতুন তৈরি হবে"
else echo "Cloudflare উত্তর দিল না বা চাবি ঠিক নেই ($CODE)"; cat /tmp/w.json; exit 1; fi
id() { $W d1 list --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const x=JSON.parse(s.slice(s.indexOf('['))).find(d=>d.name==='$DB');process.stdout.write(x?x.uuid:'')})"; }
ID=$(id); if [ -z "$ID" ]; then $W d1 create "$DB"; ID=$(id); fi
[ -n "$ID" ] || { echo "ডাটাবেস পাওয়া যায়নি"; exit 1; }
sed "s/\"LOCAL\"/\"$ID\"/" wrangler.jsonc > $CFG
B=$($W r2 bucket list); if ! grep -qw az-notes-files <<< "$B"; then $W r2 bucket create az-notes-files; fi
$W d1 migrations apply "$DB" --remote -c $CFG
$W deploy -c $CFG
if [ -n "${GOOGLE_CLIENT_ID:-}" ] && [ -n "${GOOGLE_CLIENT_SECRET:-}" ]; then
  node -e 'process.stdout.write(JSON.stringify({GOOGLE_CLIENT_ID:process.env.GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET:process.env.GOOGLE_CLIENT_SECRET}))' | $W secret bulk -c $CFG
fi
# শব্দার্থের চাবি (Quran Foundation): ঠিক Production জোড়া কি না আগে দেখা হয়, ভুল হলে পুরনোটিই থাকে
if [ -n "${QF_CLIENT_ID:-}" ] && [ -n "${QF_CLIENT_SECRET:-}" ]; then
  QC=$(curl -s -o /dev/null -w '%{http_code}' -u "$QF_CLIENT_ID:$QF_CLIENT_SECRET" -d 'grant_type=client_credentials&scope=content.sync.read' https://oauth2.quran.foundation/oauth2/token)
  if [ "$QC" = 200 ]; then node -e 'process.stdout.write(JSON.stringify({QF_CLIENT_ID:process.env.QF_CLIENT_ID,QF_CLIENT_SECRET:process.env.QF_CLIENT_SECRET}))' | $W secret bulk -c $CFG; echo "শব্দার্থের চাবি ঠিক আছে"; else echo "::warning::Quran Foundation-এর Production চাবি মেলেনি ($QC)"; fi
fi
# Google-এর ডাকের চাবি: আগে সত্যিই চলে কি না দেখা হয় (কাউকে কিছু না পাঠিয়ে), ভুল হলে বসানো হয় না। চাবির লেখা কোথাও ছাপা হয় না
if [ -n "${FIREBASE_KEY:-}" ]; then
  if node scripts/firebase-check.mjs; then node -e 'process.stdout.write(JSON.stringify({FIREBASE_KEY:process.env.FIREBASE_KEY}))' | $W secret bulk -c $CFG; fi
fi
# লাইভ সাইট সত্যিই উত্তর দিচ্ছে কি না
U=https://notes.ilmchat-com.workers.dev
for i in $(seq 20); do R=$(curl -s "$U/api/me" || true); case "$R" in '{"me":null'*) break;; esac; sleep 5; done
echo "api: $R"; case "$R" in '{"me":null'*) ;; *) echo "সার্ভার ঠিকমতো উত্তর দেয়নি"; exit 1;; esac
curl -sf "$U/" | grep -q 'ইলম দফতর' && echo "লাইভ: $U"
curl -s --max-time 90 "$U/api/wbw" -o /tmp/wbw.json -w "শব্দার্থ: %{http_code} %{size_download}\n" || true
for k in ik ab fm; do curl -s --max-time 150 "$U/api/tafsir/$k/2" -o /tmp/tf.json -w "তাফসির $k: %{http_code} %{size_download}\n" || true; done
R=$(curl -s "$U/AAAAAAAA" -w ' %{http_code}'); case "$R" in *'দফতর'*' 404') echo "ছোট লিঙ্কের দরজা ঠিক আছে";; *) echo "::warning::ছোট লিঙ্কের পাতা ঠিকমতো উত্তর দেয়নি";; esac
