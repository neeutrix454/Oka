#!/bin/bash
# Instaluje APK, szuka "thinkpad t480" i wypisuje to, co widac na ekranie.
set -e
adb install -r Okazje.apk
adb logcat -c
adb shell am start -W -n pl.tymon.okazje/.MainActivity
sleep 6
dump() { adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb shell cat /sdcard/u.xml | grep -o 'text="[^"]\+"' || true; }
adb exec-out screencap -p > ekran1.png
echo "== start"; dump
adb shell uiautomator dump /sdcard/u.xml > /dev/null
xy=$(adb shell cat /sdcard/u.xml | grep -o '<node[^>]*class="android.widget.EditText"[^>]*>' | head -1 | sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/')
set -- $xy
adb shell input tap $((($1 + $3) / 2)) $((($2 + $4) / 2))
sleep 2
adb shell input text "thinkpad%st480"
adb shell input keyevent 66
sleep 12
adb exec-out screencap -p > ekran2.png
echo "== 12 s po szukaniu"; dump
sleep 45
adb exec-out screencap -p > ekran3.png
echo "== 60 s po szukaniu"; dump
echo "== bledy"
adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof pl.tymon.okazje
