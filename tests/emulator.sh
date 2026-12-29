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
# Drugie szukanie: z cena od 300 zl
python3 - <<'P'
import re, subprocess
x = subprocess.run(["adb", "shell", "cat", "/sdcard/u.xml"], capture_output=True).stdout.decode("utf-8", "replace")
print("bez tytulu:", [n[:400] for n in re.findall(r"<node[^>]*TextView[^>]*>", x) if 'text=""' in n][:6])
f = [m for m in re.findall(r'<node[^>]*EditText[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)]
a, b, c, d = map(int, f[1])
open("od.txt", "w").write(f"{(a + c) // 2} {(b + d) // 2}")
P
adb shell input tap $(cat od.txt)
sleep 2
adb shell input text 300
adb shell input keyevent 66
sleep 45
adb exec-out screencap -p > ekran4.png
echo "== od 300 zl"; dump
for n in 2 4; do
  convert ekran$n.png -resize 420x -quality 60 e.jpg && echo "JPG$n:$(base64 -w0 e.jpg)"
done
echo "== bledy"
adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof pl.tymon.okazje
