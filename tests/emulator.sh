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
# Szukanie: po polsku i z cena od 300 zl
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
python3 - <<'P'
import re
x = open("u.xml", encoding="utf-8", errors="replace").read()
a, b, c, d = map(int, re.search(r'text="Czego szukasz\?"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x).groups())
open("co.txt", "w").write(f"{(a + c) // 2} {(b + d) // 2}")
P
adb shell input tap $(cat co.txt); sleep 1
adb shell input text "thinkpad%st480"
adb shell input tap $(cat od.txt)
sleep 2
adb shell input text 300
adb shell input keyevent 66
sleep 90
adb exec-out screencap -p > ekran4.png
echo "== od 300 zl"; dump

# ---- Alert: zapisanie, spis zastanych ofert, potem powiadomienie w tle ----
tap() { # dotyka widoku o podanym tekscie
  adb shell uiautomator dump /sdcard/u.xml > /dev/null
  adb shell cat /sdcard/u.xml > u.xml
  adb shell input tap $(python3 tests/find.py "$1")
}
adb shell pm grant pl.tymon.okazje android.permission.POST_NOTIFICATIONS
tap "Powiadom o nowych"; sleep 2
adb shell input text 900; sleep 1
adb exec-out screencap -p > ekran5.png
tap "Zapisz"; sleep 3
adb exec-out screencap -p > ekran6.png
for i in $(seq 30); do adb logcat -d -s Okazje:I | grep -q "alert 1 " && break; sleep 5; done
echo "== pierwszy spis"; adb logcat -d -s Okazje:V | grep -E "alert|bez wynikow" | cut -c1-900
adb shell dumpsys jobscheduler pl.tymon.okazje | grep -E "JOB #|PERIODIC|PERSISTED" | head
adb shell input keyevent HOME; sleep 4
adb shell am kill pl.tymon.okazje; sleep 3
echo "proces po zamknieciu: [$(adb shell pidof pl.tymon.okazje || true)]"
adb exec-out run-as pl.tymon.okazje cat shared_prefs/alerty.xml > alerty.xml
python3 tests/alert.py
adb push nowe.xml /data/local/tmp/nowe.xml > /dev/null
adb shell chmod 644 /data/local/tmp/nowe.xml
adb shell "run-as pl.tymon.okazje cp /data/local/tmp/nowe.xml shared_prefs/alerty.xml"
adb logcat -c
adb shell cmd jobscheduler run -f pl.tymon.okazje 1
for i in $(seq 36); do [ "$(adb logcat -d -s Okazje:I | grep -c "alert ")" -ge 2 ] && break; sleep 5; done
echo "== w tle"; adb logcat -d -s Okazje:V | grep -E "alert|strona|bez wynikow" | cut -c1-900
echo "== powiadomienia"; adb shell dumpsys notification --noredact | grep -A60 "pkg=pl.tymon.okazje" | grep -E "android.title=|android.text=|textLines|^ *\[[0-9]\]" | head -20
adb shell cmd statusbar expand-notifications; sleep 3
adb exec-out screencap -p > ekran7.png
tap "Nowe oferty"; sleep 25
adb exec-out screencap -p > ekran8.png
tap "Alerty ("; sleep 2
adb exec-out screencap -p > ekran9.png

# ---- Kategorie: lista, a potem szukanie sama kategoria ----
adb shell input keyevent BACK; sleep 1
tap "Kategoria:"; sleep 2
adb exec-out screencap -p > ekran10.png
tap "Podzesp"; sleep 2
adb exec-out screencap -p > ekran11.png
adb shell input keyevent BACK
adb shell "run-as pl.tymon.okazje rm -f shared_prefs/alerty.xml"
szukaj=""
for k in ${KATEGORIE:-TV AUDIO HEADPHONES PROJECTORS SMALL_AGD BIG_AGD WATCHES PHONES PHONE_PARTS MONITORS TABLETS PRINTERS CONSOLES GAME_PADS CAMERAS SLR MIRRORLESS LENSES PHOTO_PARTS WOMEN_CLOTHES MEN_CLOTHES WOMEN_SHOES MEN_SHOES BAGS JEWELRY CLOCKS TOYS GIRLS BOYS BABY_CLOTHES KIDS_SHOES STROLLERS CAR_SEATS BABY_CARE FURNITURE TOOLS GARDEN LIGHTING INTERIOR HEATING CAR_PARTS TIRES CAR_EXTRAS CAR_AUDIO MOTO_PARTS BIKES SCOOTERS FITNESS CAMPING FISHING WINTER WATER BOARD_GAMES BOOKS MUSIC MOVIES GUITARS ANTIQUES COINS STAMPS MODELS CRAFTS}; do
  adb shell am force-stop pl.tymon.okazje
  echo "<?xml version='1.0' encoding='utf-8' standalone='yes' ?><map><string name=\"category\">$k</string><string name=\"from\">100</string><string name=\"to\">700</string></map>" > p.xml
  adb push p.xml /data/local/tmp/p.xml > /dev/null; adb shell chmod 644 /data/local/tmp/p.xml
  adb shell "run-as pl.tymon.okazje cp /data/local/tmp/p.xml shared_prefs/okazje.xml"
  adb logcat -c
  adb shell am start -W -n pl.tymon.okazje/.MainActivity > /dev/null; sleep 3
  if [ -z "$szukaj" ]; then
    adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb shell cat /sdcard/u.xml > u.xml
    szukaj=$(python3 tests/find.py "Szukaj")
  fi
  adb shell input tap $szukaj; sleep 14
  adb exec-out screencap -p > ekran_$k.png
  echo "== kategoria $k"; adb logcat -d -s Okazje:V | grep -E "strona 1:|bez wynikow" | cut -c1-900
done
for n in 10 11 _CONSOLES _TOOLS _TIRES; do
  convert ekran$n.png -resize 420x -quality 60 e.jpg && echo "JPG$n:$(base64 -w0 e.jpg)"
done
echo "== dziennik"; adb logcat -d -s Okazje:V | grep strona
echo "== bledy"
adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof pl.tymon.okazje
