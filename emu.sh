P=com.azharmea.ilmdaftar; mkdir -p shots; A=$(adb shell getprop ro.build.version.sdk | tr -d '\r'); S(){ adb exec-out screencap -p > shots/$A-$1.png; }; J(){ timeout 60 node android/cdp.mjs "$1"; }
ok(){ if [ "$1" = 0 ]; then echo "TRY ok   $2"; else echo "TRY FAIL $2"; fi; }
D(){ adb forward --remove-all; adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r'); sleep 1; }
# ঘর: নোটিফিকেশনের নম্বর 7 (চলন্ত) বা 8 (রাখা)
N(){ adb shell dumpsys notification --noredact | grep -oE "NotificationRecord\([^)]*pkg=$P[^)]*id=$1 " | head -1 | wc -l; }
now(){ J "navigator.onLine+'|'+document.querySelector('.tplay')?.getAttribute('aria-label')+'|'+localStorage.getItem('ilm-tila-last')+'|'+!!document.querySelector('#chalu')+'|'+document.body.className"; }
# নোটিফিকেশনের বোতাম চাপা: লেখা ধরে জায়গা বের করে
T(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml u.xml >/dev/null 2>&1; XY=$(python3 - "$1" <<'PY'
import re,sys
s=open('u.xml',encoding='utf8').read()
for n in re.findall(r'<node [^>]*>',s):
    if f'text="{sys.argv[1]}"' in n or f'content-desc="{sys.argv[1]}"' in n:
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
PY
); echo "TRY tap $1 @ $XY"; [ -n "$XY" ] && adb shell input tap $XY; }
adb install -r one.apk; [ $A -ge 33 ] && adb shell pm grant $P android.permission.POST_NOTIFICATIONS; adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep TotalTime; sleep 25; D
[ "$(N 7)$(N 8)" = 00 ]; ok $? "না চালালে কোনো ঘর নেই"
J "document.querySelector('#dock [data-k=\"2\"]').click(),new Promise(r=>setTimeout(r,1500)).then(()=>{document.querySelector('.mkit').click();return new Promise(r=>setTimeout(r,9000))}).then(()=>{document.querySelector('.mbar .tplay').click();return new Promise(r=>setTimeout(r,8000))}).then(()=>1)" >/dev/null; echo "TRY $(now)"; [ "$(N 7)$(N 8)" = 10 ]; ok $? "চললে চলন্ত ঘর"
adb shell input keyevent BACK; sleep 2; J "document.querySelector('.chx').click(),1" >/dev/null; sleep 1; S 1; J "document.querySelector('#dock [data-k=\"1\"]').click(),1" >/dev/null; X=$(now); sleep 14; Y=$(now); echo "TRY cut $X -> $Y"; [ "$X" != "$Y" ] && echo "$Y" | grep -q "|false|"; ok $? "✕ দিয়ে সারি সরালেও হিসাব পাতায় আয়াত এগোয়"; [ "$(N 7)" = 1 ]; ok $? "নোটিফিকেশন আছে"
adb shell input keyevent HOME; sleep 2; adb shell input keyevent KEYCODE_MEDIA_PAUSE; sleep 3; [ "$(N 7)$(N 8)" = 10 ]; ok $? "থামালেও ঘর থাকে"; adb shell cmd statusbar expand-notifications; sleep 3; S 2; adb shell cmd statusbar collapse; sleep 1
adb shell input keyevent KEYCODE_MEDIA_PLAY; sleep 3; adb shell dumpsys media_session | grep -A30 "$P" | grep -m1 -oE "state=(PLAYING|PAUSED)[^,]*|state=[23]\b" | sed 's/^/TRY /'
# অ্যাপের ভেতরে পুরো বন্ধ → রাখা ঘর
adb shell am start -n $P/.MainActivity >/dev/null; sleep 3; J "document.querySelector('#dock [data-k=\"2\"]').click(),new Promise(r=>setTimeout(r,1200)).then(()=>{document.querySelector('.chp').click();document.querySelector('.chx').click();return 1})" >/dev/null; sleep 3; [ "$(N 7)$(N 8)" = 01 ]; ok $? "অ্যাপে বন্ধ করলেও রাখা ঘর থাকে"; L=$(J "localStorage.getItem('ilm-tila-last')")
# তালিকা থেকে সরানো
adb shell input keyevent HOME; sleep 1; TID=$(adb shell am stack list 2>/dev/null | grep "$P" | grep -oE "taskId=[0-9]+" | head -1 | cut -d= -f2); echo "TRY task $TID"; adb shell input keyevent KEYCODE_APP_SWITCH; sleep 3; adb shell input swipe 540 1200 540 100 200; sleep 4; adb shell input keyevent HOME; sleep 2; echo "TRY pid after swipe: $(adb shell pidof $P)"; [ "$(N 8)" = 1 ]; ok $? "অ্যাপ সরালেও ঘর থাকে"
adb shell cmd statusbar expand-notifications; sleep 3; S 3; T "চালাও"; sleep 25; S 4; D; Z=$(now); echo "TRY play from box: last was $L now $Z"; echo "$Z" | grep -q "থামাও"; ok $? "রাখা ঘরের 'চালাও' অ্যাপ খুলে চালায়"; [ "$(N 7)$(N 8)" = 10 ]; ok $? "ঘর একটিই"
# চলতে থাকা অবস্থায় প্রক্রিয়া মারা গেলে
adb shell input keyevent HOME; sleep 1; adb shell input keyevent KEYCODE_MEDIA_PAUSE; sleep 2; PD=$(adb shell pidof $P | tr -d '\r'); adb root >/dev/null 2>&1; sleep 3; adb shell kill -9 $PD; sleep 12; echo "TRY after kill 7=$(N 7) 8=$(N 8)"; [ "$(N 8)" = 1 ]; ok $? "ফোন নিজে অ্যাপ মেরে দিলেও ঘর ফেরে"
adb reboot; adb wait-for-device; for i in $(seq 60); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 30; adb shell input keyevent 82; adb shell wm dismiss-keyguard; for i in $(seq 12); do [ "$(N 8)" = 1 ] && break; sleep 5; done; [ "$(N 8)" = 1 ]; ok $? "ফোন রিস্টার্টের পরও ঘর আসে"
adb shell cmd statusbar expand-notifications; sleep 3; S 5; T "কাটুন"; sleep 3; S 6; adb shell cmd statusbar collapse; [ "$(N 7)$(N 8)" = 00 ]; ok $? "কাটলে যায়"; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 15; [ "$(N 7)$(N 8)" = 00 ]; ok $? "কাটার পর অ্যাপ খুললেও ফেরে না"
# চলন্ত ঘর কাটা
D; J "document.querySelector('#dock [data-k=\"2\"]').click(),new Promise(r=>setTimeout(r,1500)).then(()=>{document.querySelector('.mkit').click();return new Promise(r=>setTimeout(r,6000))}).then(()=>{document.querySelector('.mbar .tplay').click();return new Promise(r=>setTimeout(r,6000))}).then(()=>1)" >/dev/null; [ "$(N 7)" = 1 ]; ok $? "আবার চালালে ঘর ফেরে"
adb shell cmd statusbar expand-notifications; sleep 3; S 7; T "কাটুন"; sleep 3; S 8; adb shell cmd statusbar collapse; sleep 1; Z=$(now); echo "TRY $Z 7=$(N 7) 8=$(N 8)"; [ "$(N 7)$(N 8)" = 00 ] && echo "$Z" | grep -q "চালাও"; ok $? "চলতে থাকা ঘর কাটলে আওয়াজ থামে, ঘর ফেরে না"
adb logcat -d -b crash,main | grep -E "FATAL|IlmDaftar" | cut -c1-260 | tail -8 | sed 's/^/TRY LOG /'; echo "TRY END"
