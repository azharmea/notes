#!/bin/bash
P=com.azharmea.ilmdaftar; A=$1; S(){ adb exec-out screencap -p > $A-$1.png; }
T(){ for i in 1 2 3 4 5 6; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml u.xml >/dev/null 2>&1; XY=$(python3 - "$1" <<'P'
import re,sys
for m in re.finditer(r'<node [^>]*>',open('u.xml',encoding='utf8').read()):
    n=m.group(0)
    if sys.argv[1] in n:
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
P
); [ -n "$XY" ] && { adb shell input tap $XY; echo "TRY tap $1 $XY"; return; }; sleep 3; done; echo "TRY missing $1"; }
I(){ adb shell dumpsys window | grep -iE "mAwake|keepScreen|KEEP_SCREEN_ON" | head -2 | sed 's/^/TRY '$1' /'; adb shell dumpsys window | grep -E "statusBars|navigationBars|STATUS_BAR.*visible|ITYPE_STATUS_BAR" | grep -iE "visible" | head -3 | sed 's/^/TRY '$1' /'; }
sleep 45; adb shell settings put secure immersive_mode_confirmations confirmed; adb install android/app/build/outputs/apk/release/*.apk | sed 's/^/TRY /'; adb shell svc wifi disable; adb shell svc data disable; sleep 3
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 40; S 1; adb shell input tap 744 2222; sleep 6; S 2; T "শুধু কুরআন"; sleep 6; S 3; I on
adb shell input swipe 200 1100 900 1110 200; sleep 2; adb shell input swipe 200 1100 900 1110 200; sleep 3; S 4; adb shell input tap 540 1100; sleep 1; S 5; sleep 5; adb shell input keyevent BACK; sleep 3; S 6; I off
T "শুধু কুরআন"; sleep 4; S 7; adb shell input keyevent HOME; sleep 2; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 4; S 8
adb logcat -d -b crash | grep -A6 ilmdaftar | head -20 | sed 's/^/TRY crash /'; echo "TRY END"
