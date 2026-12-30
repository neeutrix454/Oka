#!/bin/bash
# Zywe oferty. Kazdy argument to "nazwa|tylko okazje|ukryj uszkodzone|kategoria", np. "ps2 slim|true|false".
P=pl.tymon.okazje
adb shell settings put global hide_error_dialogs 1
adb install -r Okazje.apk
adb shell cmd locale set-app-locales $P --locales pl-PL
adb shell am start -W -n $P/.MainActivity > /dev/null; sleep 6
adb shell setprop log.tag.Okazje VERBOSE; adb logcat -G 8M
pokaz() { adb exec-out screencap -p > ekran.png; convert ekran.png -resize 400x -quality 45 e.jpg; base64 -w3000 e.jpg | sed "s/^/JPG_$1:/"; }
napisy() { adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb shell cat /sdcard/u.xml > u.xml; grep -o 'text="[^"]\+"' u.xml; }
n=0
for a1 in "$@"; do IFS="|" read -r co tryb ukryj kat <<< "$a1"
  n=$((n + 1)); echo "=== $co tryb=$tryb ukryj=$ukryj $kat"
  adb shell am force-stop $P; adb shell "run-as $P mkdir -p shared_prefs"
  echo "<?xml version='1.0' encoding='utf-8' standalone='yes' ?><map><string name=\"category\">${kat:-ALL}</string><string name=\"text\">$co</string><boolean name=\"deals\" value=\"$tryb\" /><boolean name=\"hideBroken\" value=\"$ukryj\" /></map>" > p.xml
  adb push p.xml /data/local/tmp/p.xml > /dev/null; adb shell chmod 644 /data/local/tmp/p.xml
  adb shell "run-as $P cp /data/local/tmp/p.xml shared_prefs/okazje.xml"
  adb logcat -c; adb shell am start -W -n $P/.MainActivity > /dev/null; sleep 5
  napisy > /dev/null; adb shell input tap $(python3 tests/find.py "Szukaj"); sleep 12; pokaz "${n}_krok1"
  a=; b=; c=
  for i in $(seq 40); do sleep 12; a=$(adb logcat -d -s Okazje:D | grep -c "strona"); [ "$a" = "$b" ] && [ "$b" = "$c" ] && break; c=$b; b=$a; done
  pokaz "${n}_koniec"; napisy | iconv -c -t ascii//TRANSLIT | head -40
  adb shell input swipe 500 1900 500 500 400; sleep 3; pokaz "${n}_lista"; napisy | grep -E "zwykle|zł" | iconv -c -t ascii//TRANSLIT | head -24
  if [ $n = 1 ] && adb logcat -d -s Okazje:W | grep -qE "ALLEGRO (prosi|odmawia)"; then # sprawdzamy tylko, czy strona potwierdzenia sie otwiera
    adb shell input swipe 500 700 500 2200 300; sleep 1; adb shell input swipe 500 700 500 2200 300; sleep 2; napisy > /dev/null
    adb shell input tap $(python3 tests/find.py "Allegro nie wpuszcza" || python3 tests/find.py "Allegro prosi"); sleep 6; pokaz "${n}_potwierdz"; adb shell input keyevent BACK; sleep 2; pokaz "${n}_powrot"
  fi
  echo "== dziennik"; adb logcat -d -s Okazje:V | iconv -c -t ascii//TRANSLIT | cut -c1-3000
done
echo "== bledy"; adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof $P
