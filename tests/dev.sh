#!/bin/bash
# পরীক্ষার সার্ভার: খালি ডাটাবেস, নকল ইমেইল ও নকল Google
cd "$(dirname "$0")/.." && rm -rf .wrangler/test && export CI=1 WRANGLER_SEND_METRICS=false
npx wrangler d1 migrations apply az-notes-db --local --persist-to .wrangler/test >/dev/null 2>&1
exec npx wrangler dev --test-scheduled --port 8788 --persist-to .wrangler/test --var MAIL_LOG:1 --var SHARE_HOST:ilmdaftar.pages.dev --var ADMIN_EMAIL:boss@test.dev --var GOOGLE_CLIENT_ID:gid --var GOOGLE_CLIENT_SECRET:gs --var GOOGLE_TOKEN_URL:http://127.0.0.1:8790/token --var PUSH_URL:http://127.0.0.1:8794 --var SHOBDO_URL:http://127.0.0.1:8792 --var TILAWAT_URL:http://127.0.0.1:8792 --var QF_CLIENT_ID:qid --var QF_CLIENT_SECRET:qs --var QF_AUTH:http://127.0.0.1:8793 --var QF_API:http://127.0.0.1:8793
