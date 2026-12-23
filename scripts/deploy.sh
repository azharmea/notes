#!/bin/bash
# প্রথমবার ডাটাবেস ও ফাইল-ভাণ্ডার বানায়, পরে শুধু বদলটুকু বসায়। কোনো ডাটা মোছে না।
set -euo pipefail
DB=az-notes-db; W="npx wrangler"; CFG=wrangler.deploy.jsonc
id() { $W d1 list --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const x=JSON.parse(s.slice(s.indexOf('['))).find(d=>d.name==='$DB');process.stdout.write(x?x.uuid:'')})"; }
ID=$(id); if [ -z "$ID" ]; then $W d1 create "$DB"; ID=$(id); fi
[ -n "$ID" ] || { echo "ডাটাবেস পাওয়া যায়নি"; exit 1; }
sed "s/\"LOCAL\"/\"$ID\"/" wrangler.jsonc > $CFG
if ! $W r2 bucket list | grep -qw az-notes-files; then $W r2 bucket create az-notes-files; fi
$W d1 migrations apply "$DB" --remote -c $CFG
$W deploy -c $CFG
if [ -n "${GOOGLE_CLIENT_ID:-}" ] && [ -n "${GOOGLE_CLIENT_SECRET:-}" ]; then
  node -e 'process.stdout.write(JSON.stringify({GOOGLE_CLIENT_ID:process.env.GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET:process.env.GOOGLE_CLIENT_SECRET}))' | $W secret bulk -c $CFG
fi
