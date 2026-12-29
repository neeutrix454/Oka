#!/bin/bash
# Otwiera podane kategorie (nazwy stalych z Category.java) i wypisuje pierwsza strone z kazdego serwisu:
# w nawiasie [] jest nazwa dzialu, ktora pokazal serwis.
adb shell settings put global hide_error_dialogs 1
adb install -r Okazje.apk
adb shell cmd locale set-app-locales pl.tymon.okazje --locales pl-PL
# Pierwsze uruchomienie zaklada katalog ustawien.
adb shell am start -W -n pl.tymon.okazje/.MainActivity > /dev/null; sleep 6
adb shell "run-as pl.tymon.okazje mkdir -p shared_prefs"
szukaj=""
for k in $@; do
  adb shell am force-stop pl.tymon.okazje
  echo "<?xml version='1.0' encoding='utf-8' standalone='yes' ?><map><string name=\"category\">$k</string><string name=\"from\">100</string><string name=\"to\">700</string></map>" > p.xml
  adb push p.xml /data/local/tmp/p.xml > /dev/null; adb shell chmod 644 /data/local/tmp/p.xml
  adb shell "run-as pl.tymon.okazje cp /data/local/tmp/p.xml shared_prefs/okazje.xml"
  adb logcat -c
  adb shell am start -W -n pl.tymon.okazje/.MainActivity > /dev/null; sleep 5
  if [ -z "$szukaj" ]; then
    adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb shell cat /sdcard/u.xml > u.xml
    adb exec-out screencap -p > ekran_start.png
    szukaj=$(python3 tests/find.py "Szukaj")
  fi
  adb shell input tap $szukaj; sleep 20
  adb exec-out screencap -p > ekran_$k.png
  if [ $k = CONSOLES ]; then convert ekran_$k.png -resize 420x -quality 60 e.jpg; echo "JPG_$k:$(base64 -w0 e.jpg)"; fi
  echo "== kategoria $k"; adb logcat -d -s Okazje:V | grep -E "strona 1:|bez wynikow|alert" | cut -c1-900
done
convert ekran_$1.png -resize 420x -quality 60 e.jpg && echo "JPG_$1:$(base64 -w0 e.jpg)"
adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof pl.tymon.okazje
