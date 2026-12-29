#!/bin/bash
# Szuka "Playstation 4" do 250 zl, bez ceny "od" i z uszkodzonymi, bez wybranej kategorii. Aplikacja ma sama przejsc na konsole
# i doczytac caly zakres cen. W dzienniku "+" to oferta pokazana, a "-" odrzucona.
adb shell settings put global hide_error_dialogs 1
adb install -r Okazje.apk
adb shell cmd locale set-app-locales pl.tymon.okazje --locales pl-PL
adb shell am start -W -n pl.tymon.okazje/.MainActivity > /dev/null; sleep 6
adb shell am force-stop pl.tymon.okazje
adb shell "run-as pl.tymon.okazje mkdir -p shared_prefs"
# KATEGORIA i NAZWA mozna podac z zewnatrz.
echo "<?xml version='1.0' encoding='utf-8' standalone='yes' ?><map><string name=\"category\">${KATEGORIA:-ALL}</string><string name=\"text\">${NAZWA-Playstation 4}</string><string name=\"from\"></string><boolean name=\"hideBroken\" value=\"false\" /><string name=\"to\">250</string></map>" > p.xml
adb push p.xml /data/local/tmp/p.xml > /dev/null; adb shell chmod 644 /data/local/tmp/p.xml
adb shell "run-as pl.tymon.okazje cp /data/local/tmp/p.xml shared_prefs/okazje.xml"
adb shell setprop log.tag.Okazje VERBOSE
adb logcat -G 8M; adb logcat -c
adb shell am start -W -n pl.tymon.okazje/.MainActivity > /dev/null; sleep 5
pokaz() { adb exec-out screencap -p > ekran.png; convert ekran.png -resize 420x -quality 60 e.jpg; echo "JPG_$1:$(base64 -w0 e.jpg)"; }
adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb shell cat /sdcard/u.xml > u.xml
adb shell input tap $(python3 tests/find.py "Szukaj"); sleep 25
pokaz w_trakcie
for i in $(seq 40); do
  sleep 12
  a=$(adb logcat -d -s Okazje:D | grep -c "strona")
  [ "$a" = "$b" ] && [ "$b" = "$c" ] && break
  c=$b
  b=$a
done
pokaz koniec
adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb shell cat /sdcard/u.xml | grep -o 'text="[^"]\+"' | head -60
for i in $(seq 14); do adb shell input swipe 500 1900 500 700 400; done; sleep 3
pokaz dol
echo "== dziennik"; adb logcat -d -s Okazje:V
echo "== bledy"; adb logcat -d -s AndroidRuntime:E | tail -40
adb shell pidof pl.tymon.okazje
