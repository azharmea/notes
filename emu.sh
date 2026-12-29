mkdir -p shots; P=com.azharmea.ilmdaftar; S() { adb exec-out screencap -p > shots/$1.png; }; N() { adb shell dumpsys notification --noredact; }
cat > srv.mjs <<'J'
import http from 'node:http'; import fs from 'node:fs'; import crypto from 'node:crypto'; let f = 'two.apk', bad = false; const shown = [];
http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { console.log(q.method, q.url, b); const a = fs.readFileSync(f);
  if (q.url === '/bad') { bad = !bad; return s.end(String(bad)); } if (q.url === '/rel') { f = 'rel.apk'; return s.end('ok'); }
  if (q.url === '/apk.json') return s.end(JSON.stringify({ code: f === 'rel.apk' ? 103 : 102, name: 'x', sha: bad ? '00' : crypto.createHash('sha256').update(a).digest('hex'), size: a.length })); if (q.url === '/ilm-daftar.apk') { s.writeHead(200, { 'content-length': a.length }); return s.end(a); }
  if (q.url.endsWith('/shown')) shown.push(b); s.end(q.url === '/seen' ? JSON.stringify(shown) : JSON.stringify({ every: 30, list: [] })); }); }).listen(8799);
J
cat > js.mjs <<'J'
import { execSync } from 'node:child_process'; const sh = c => execSync(c).toString().trim(), pid = sh('adb shell pidof com.azharmea.ilmdaftar'); sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
const l = await (await fetch('http://127.0.0.1:9222/json')).json(), w = new WebSocket(l.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(k => w.onopen = k);
w.onmessage = e => { const r = JSON.parse(e.data).result; console.log('JS:', JSON.stringify(r?.result?.value ?? r)); process.exit(0); }; w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], awaitPromise: true, returnByValue: true } })); setTimeout(() => { console.log('JS: timeout'); process.exit(1); }, 60000);
J
(node srv.mjs > shots/srv.log 2>&1 &); sleep 1; adb root; sleep 4; adb wait-for-device
push() { adb shell "am broadcast -a com.google.android.c2dm.intent.RECEIVE -n $P/com.google.firebase.iid.FirebaseInstanceIdReceiver --es google.message_id $RANDOM$RANDOM --es from 123456789012 $1" | tail -1; sleep 4; }
adb install -r one.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true; adb shell am start -W -n $P/.MainActivity; sleep 20; S home
for i in 1 2; do [ $i = 1 ] && { NM="Salman Bhai"; T=0501234567; } || { NM="Karim"; T="+8801711000000"; }
adb shell content insert --uri content://com.android.contacts/raw_contacts --bind account_type:n: --bind account_name:n:; R=$(adb shell content query --uri content://com.android.contacts/raw_contacts --projection _id | tail -1 | grep -oE '_id=[0-9]+' | cut -d= -f2)
adb shell "content insert --uri content://com.android.contacts/data --bind raw_contact_id:i:$R --bind mimetype:s:vnd.android.cursor.item/name --bind data1:s:'$NM'"; adb shell "content insert --uri content://com.android.contacts/data --bind raw_contact_id:i:$R --bind mimetype:s:vnd.android.cursor.item/phone_v2 --bind data1:s:'$T' --bind data2:i:2"; done
adb shell content query --uri content://com.android.contacts/data --projection data1
echo "perm READ_CONTACTS (0): $(adb shell dumpsys package $P | grep -c READ_CONTACTS)"
taptext() { adb shell uiautomator dump /sdcard/u.xml >/dev/null; XY=$(adb shell cat /sdcard/u.xml | grep -oE "text=\"$1\"[^>]*bounds=\"\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]\"" | head -1 | grep -oE '[0-9]+,[0-9]+' | tr ',' ' ' | tr '\n' ' '); set -- $XY; echo "xy $XY"; [ -n "$1" ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); }
run() { K=$1; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 12
node js.mjs 'window.__c=[];addEventListener("ilm-app",e=>e.detail.k=="contact"&&__c.push(e.detail.v));IlmApp.contact();1'; sleep 7; S $K-list; taptext "$2"; sleep 5; S $K-back; echo "$K PICK: "; node js.mjs 'JSON.stringify(__c)'
node js.mjs 'IlmApp.contact();1'; sleep 5; adb shell input keyevent BACK; sleep 1; [ "$(adb shell dumpsys window | grep -c "mCurrentFocus.*$P")" = 0 ] && adb shell input keyevent BACK; sleep 3; echo "$K BACK: "; node js.mjs 'JSON.stringify(__c)'; }
why() { echo "--- why $1"; adb logcat -b events -d | grep -aE "am_proc_died|am_kill|am_crash|am_proc_start|am_wtf" | grep -aE "ilmdaftar|webview" | tail -12; adb logcat -d | grep -aE "Killing .*ilmdaftar|FATAL|F DEBUG|AndroidRuntime: |libc +: Fatal|has died.*ilm|update of|webview.*(updat|replac)" | tail -40; adb shell dumpsys activity exit-info com.azharmea.ilmdaftar 2>/dev/null | head -40; echo "webview: $(adb shell dumpsys package com.google.android.webview | grep -E 'versionName|lastUpdateTime' | tr '\n' ' ')"; }
adb logcat -G 16M; adb shell settings put global hide_error_dialogs 1
run debug "Salman Bhai"; why 1
run again "Karim"; why 2
adb install -r rel.apk; run rel "Karim" || true; S rel-end; why 3
