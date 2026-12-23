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
# লাইভ সাইট সত্যিই উত্তর দিচ্ছে কি না
U=https://notes.ilmchat-com.workers.dev
for i in $(seq 20); do R=$(curl -s "$U/api/me" || true); case "$R" in '{"me":null'*) break;; esac; sleep 5; done
echo "api: $R"; case "$R" in '{"me":null'*) ;; *) echo "সার্ভার ঠিকমতো উত্তর দেয়নি"; exit 1;; esac
curl -sf "$U/" | grep -q 'ইলম দফতর' && echo "লাইভ: $U"
