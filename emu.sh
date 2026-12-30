P=com.azharmea.ilmdaftar; mkdir -p shots; A=$(adb shell getprop ro.build.version.sdk | tr -d '\r'); S(){ adb exec-out screencap -p > shots/$A-$1.png; }; J(){ timeout 60 node android/cdp.mjs "$1"; }
ok(){ if [ "$1" = 0 ]; then echo "TRY ok   $2"; else echo "TRY FAIL $2"; fi; }
now(){ J "document.querySelector('#chalu strong')?.textContent+'|'+document.querySelector('.chp')?.getAttribute('aria-label')"; }
adb install -r one.apk; [ $A -ge 33 ] && adb shell pm grant $P android.permission.POST_NOTIFICATIONS; adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep TotalTime; sleep 25
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r'); sleep 1
J "JSON.stringify([navigator.userAgent.slice(-60),typeof IlmApp.media,typeof IlmApp.awake,document.querySelectorAll('.row').length])" | sed 's/^/TRY /'
J "document.querySelector('#dock [data-k=\"2\"]').click(),new Promise(r=>setTimeout(r,1500)).then(()=>{document.querySelector('.mkit').click();return new Promise(r=>setTimeout(r,9000))}).then(()=>{document.querySelector('.mbar .tplay').click();return new Promise(r=>setTimeout(r,6000))}).then(()=>document.querySelector('.tplay').getAttribute('aria-label')+' '+(document.querySelector('.mp')?'পাতা':'পাতা নেই')+' '+document.querySelector('.tsay').textContent)" | sed 's/^/TRY play /'; S 1
adb shell dumpsys window | grep -iE "InsetsSource.*(navigationBars|statusBars|ITYPE_NAV|ITYPE_STATUS)" | grep -o "visible=[a-z]*" | sort | uniq -c | sed 's/^/TRY bars /'
adb shell dumpsys media_session | grep -E "$P|state=PlaybackState|description=" | head -6 | cut -c1-200 | sed 's/^/TRY ms /'; adb shell dumpsys activity services $P | grep -E "ServiceRecord|isForeground|types" | head -6 | sed 's/^/TRY sv /'
adb shell dumpsys activity services $P | grep -A25 Chalu | grep -q "isForeground=true"; ok $? "নোটিফিকেশনের সার্ভিস চালু"
adb shell input keyevent BACK; sleep 2; X=$(now); echo "TRY $X"; echo "$X" | grep -q "থামাও"; ok $? "ব্যাকে গেলে ছোট সারি, চলছে"; S 2
adb shell input keyevent HOME; sleep 3; X=$(now); sleep 22; Y=$(now); echo "TRY home $X -> $Y"; [ "$X" != "$Y" ] && echo "$Y" | grep -q "থামাও"; ok $? "অ্যাপ ছেড়ে গেলেও আয়াত এগোয়"; adb shell dumpsys audio | grep -E "state:started|state:paused" | grep -i "$(adb shell dumpsys package $P | grep -m1 -oE 'userId=[0-9]+|appId=[0-9]+' | cut -d= -f2)" | tail -3 | cut -c1-200 | sed 's/^/TRY au /'
adb shell cmd statusbar expand-notifications; sleep 3; S 3; adb shell cmd statusbar collapse
adb shell input keyevent KEYCODE_MEDIA_PAUSE; sleep 2; X=$(now); echo "TRY pause $X"; echo "$X" | grep -q "চালাও"; ok $? "বাইরে থেকে থামানো"; adb shell cmd statusbar expand-notifications; sleep 2; S 4; adb shell cmd statusbar collapse
adb shell input keyevent KEYCODE_MEDIA_PLAY; sleep 2; X=$(now); echo "$X" | grep -q "থামাও"; ok $? "বাইরে থেকে চালানো"; adb shell input keyevent KEYCODE_MEDIA_NEXT; sleep 2; Y=$(now); echo "TRY next $X -> $Y"; [ "$X" != "$Y" ]; ok $? "পরের আয়াত"
adb shell input keyevent 26; sleep 3; X=$(now); sleep 30; Y=$(now); echo "TRY off $X -> $Y"; [ "$X" != "$Y" ]; ok $? "পর্দা নিভলেও চলে"; adb shell input keyevent 224; sleep 2; S 5; adb shell wm dismiss-keyguard; sleep 1
adb shell am start -n $P/.MainActivity >/dev/null; sleep 3; S 6; J "document.querySelector('.chx').click(),1" >/dev/null; sleep 2; ! adb shell dumpsys activity services $P | grep -q "Chalu"; ok $? "✕ দিলে নোটিফিকেশনও যায়"
adb logcat -d -b crash,main | grep -E "FATAL|IlmDaftar" | cut -c1-260 | tail -8 | sed 's/^/TRY LOG /'; echo "TRY END"
