mkdir -p shots; P=com.azharmea.ilmdaftar; S() { adb exec-out screencap -p > shots/$1.png; }
cat > news.mjs <<'J'
import http from 'node:http'; let list = [{ id: 3, at: Date.now(), t: { bn: 'পুরনো', en: '', ar: '' }, b: { bn: 'পুরনো', en: '', ar: '' }, link: '' }], shown = [];
http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { if (q.url === '/add') list.unshift({ id: 4, at: Date.now(), t: { bn: 'আয়াতের কার্ড এসেছে', en: '', ar: '' }, b: { bn: 'যেকোনো আয়াতে শেয়ার চাপুন, সুন্দর কার্ড হবে।', en: '', ar: '' }, link: '' }); if (q.url.endsWith('/shown')) shown.push(b); console.log(q.method, q.url, b); s.end(q.url === '/seen' ? JSON.stringify(shown) : JSON.stringify({ every: 30, list })); }); }).listen(8799);
J
(node news.mjs > shots/news.log 2>&1 &); sleep 1
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb shell am start -W -n $P/.MainActivity; sleep 25; S home
adb shell dumpsys jobscheduler | grep -A12 "$P/.Khobor" | head -20
adb shell cmd jobscheduler run -f $P 77; sleep 8; echo "OLD: $(adb shell dumpsys notification --noredact | grep -c 'পুরনো')"
curl -s localhost:8799/add >/dev/null; adb shell input keyevent HOME; adb shell cmd jobscheduler run -f $P 77; sleep 8; echo "NEW: $(adb shell dumpsys notification --noredact | grep -c 'আয়াতের কার্ড')"; echo "SHOWN: $(curl -s localhost:8799/seen)"
adb shell cmd jobscheduler run -f $P 77; sleep 5; echo "SHOWN2: $(curl -s localhost:8799/seen)"
adb shell cmd statusbar expand-notifications; sleep 3; S notif; adb shell cmd statusbar collapse; sleep 1
adb shell am start -W -a android.intent.action.VIEW -d "https://notes.ilmchat.com/2.255" $P; sleep 12; S aya
adb shell am force-stop $P; adb shell am start -W -a android.intent.action.VIEW -d "https://notes.ilmchat.com/112.1" $P; sleep 20; S aya2
adb logcat -d | grep -iE "IlmDaftar|AndroidRuntime|chromium.*(Error|Uncaught)" | tail -30
