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
# Drugie szukanie: po polsku i z cena od 300 zl
adb shell am force-stop pl.tymon.okazje
adb shell cmd locale set-app-locales pl.tymon.okazje --locales pl-PL
adb shell am start -W -n pl.tymon.okazje/.MainActivity
sleep 6
adb shell uiautomator dump /sdcard/u.xml > /dev/null
adb shell cat /sdcard/u.xml > u.xml
python3 - <<'P'
import re
x = open("u.xml", encoding="utf-8", errors="replace").read()
a, b, c, d = map(int, re.search(r'text="Od zł"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x).groups())
open("od.txt", "w").write(f"{(a + c) // 2} {(b + d) // 2}")
P
adb shell input tap $(cat od.txt)
sleep 2
adb shell input text 300
adb shell input keyevent 66
sleep 45
adb exec-out screencap -p > ekran4.png
echo "== od 300 zl"; dump
adb shell rm -f /sdcard/u.xml
echo "== opisy Vinted"; adb logcat -d -s Okazje:D | cut -c1-400 | grep VINTED | head -60
for n in 2 4; do
  convert ekran$n.png -resize 420x -quality 60 e.jpg && echo "JPG$n:$(base64 -w0 e.jpg)"
done
echo "== bledy"
adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof pl.tymon.okazje
