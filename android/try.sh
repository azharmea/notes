#!/bin/bash
# এমুলেটরে বসিয়ে অ্যাপ খোলে; ভেঙে পড়লে বা না খুললে ব্যর্থ
set -e
P=com.azharmea.ilmdaftar
adb install -r android/app/build/outputs/apk/debug/*.apk
adb logcat -c; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1; sleep 25
adb shell dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity|Hist " | head -8
if adb logcat -d | grep -A12 "FATAL EXCEPTION" | grep -A12 $P; then echo "অ্যাপ ভেঙে পড়েছে"; exit 1; fi
adb shell dumpsys package $P | grep -E "versionName|targetSdk|minSdk" | head -3
adb shell dumpsys activity activities | grep -q "$P" && echo "TRY OK"
