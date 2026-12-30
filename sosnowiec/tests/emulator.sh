#!/bin/bash
# Uruchamia gre na emulatorze, przechodzi pierwsza minute dotykiem i robi zrzuty.
P=pl.tymon.zaglebie
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure immersive_mode_confirmations confirmed
adb install -r Zaglebie.apk
adb logcat -c
adb shell am start -W -n $P/.MainActivity
zrzut() { adb exec-out screencap -p > "ekran_$1.png"; convert "ekran_$1.png" -resize 1000x -quality 62 "e_$1.jpg"; echo "JPG_$1:$(base64 -w0 "e_$1.jpg")"; }
czekaj() { for _ in $(seq 1 "$2"); do adb logcat -d | grep -q "$1" && return 0; sleep 2; done; return 1; }
czekaj "GRA gotowa" 60 || echo "NIE WSTALA"
sleep 8; zrzut 1
read -r W H < <(adb shell wm size | tr -d '\r' | sed -n 's/.*: \([0-9]*\)x\([0-9]*\).*/\1 \2/p'); if [ "$W" -lt "$H" ]; then T=$W; W=$H; H=$T; fi; echo "ekran $W x $H"
adb shell input tap $((W * 7 / 100)) $((H * 88 / 100)); czekaj "GRA start" 20 || echo "NIE RUSZYLA"; sleep 6; zrzut 2
# prosto przed siebie po kij, potem panel broni i cios
adb shell input swipe $((W / 5)) $((H * 65 / 100)) $((W / 5)) $((H * 45 / 100)) 2500; sleep 2; zrzut 3
adb shell input tap $((W - 330)) $((H - 315)); sleep 2; zrzut 6
adb shell input tap $((W - 330)) $((H - 315)); sleep 1; adb shell input tap $((W - 150)) $((H - 170)); sleep 1; zrzut 7
adb shell input keyevent KEYCODE_BACK; sleep 3; zrzut 4
adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell am start -n $P/.MainActivity; sleep 5; zrzut 5
echo "=== log"; adb logcat -d | grep -E "GRA |chromium.*(CONSOLE|ERROR)|AndroidRuntime" | tail -40
adb shell pidof $P || { echo "PROCES PADL"; exit 1; }
adb logcat -d | grep -q "GRA start" || exit 1
! adb logcat -d | grep -E "chromium.*Uncaught|AndroidRuntime.*(FATAL EXCEPTION|Process: $P)" 
