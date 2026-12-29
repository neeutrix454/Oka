# Okazje

Aplikacja na Androida (8.0 i nowsze), która szuka naraz na OLX, Allegro Lokalnie i Vinted.
Pokazuje tylko dostępne oferty „kup teraz”, od najniższej ceny.

## Pobieranie

[Okazje.apk](https://github.com/neeutrix454/Oka/releases/download/najnowsza/Okazje.apk)

Przy pierwszej instalacji Android zapyta o zgodę na instalowanie aplikacji z przeglądarki.

## Kategorie

Można szukać nazwy w wybranej kategorii albo przeglądać samą kategorię, najlepiej z ceną „Od zł”.
Każda kategoria główna ma podkategorie. Lista i adresy działów są w `Category.java`.
W części podkategorii (oraz w Motoryzacji) numer działu Vinted jest nieznany i tam trzeba wpisać nazwę.
„Gry” na Allegro Lokalnie to gry na konsole, a ubranka dziewczęce i chłopięce są tam w jednym dziale.

## Konsole i zakres cen

W kategorii „Konsole” aplikacja odrzuca po tytule gry i akcesoria (`Consoles.java`). Sama nazwa konsoli wpisana bez kategorii
też szuka tylko konsol. „PlayStation 4” i „PS4” znaczą to samo i aplikacja szuka obu nazw.
Z podaną ceną „Do zł” czyta cały zakres cen, a bez niej najtańsze oferty i kolejne po przewinięciu na dół (`Pages.java`).

## Co trafia na listę

- **OLX:** oferty z zakupem z przesyłką. Filtr „OLX: kup z przesyłką” można wyłączyć.
- **Allegro Lokalnie:** tylko „Kup teraz”, bez licytacji i ogłoszeń.
- **Vinted:** bez sprzedanych i zarezerwowanych.

Cena na liście nie zawiera dostawy. Jeśli serwis podaje opłatę ochronną, widać ją pod ceną.
Filtr „Licz z opłatą serwisu” sortuje według ceny z tą opłatą.

## Powiadomienia

„Powiadom o nowych” zapisuje wyszukiwanie z ceną maksymalną (najwyżej 5 alertów). Aplikacja sprawdza je w tle
mniej więcej co 30 minut, gdy telefon ma internet. Android może to opóźniać, żeby oszczędzać baterię.
Oferty zastane przy pierwszym sprawdzeniu są pomijane.

## Jak to działa

Aplikacja otwiera zwykłe strony wyników w przeglądarce telefonu (WebView) i czyta z nich oferty
(`app/src/main/assets/extract.js`). Nie loguje się i niczego nie kupuje. Dotknięcie oferty otwiera ją w serwisie.
Jeśli serwis poprosi o potwierdzenie, że jesteś człowiekiem, robisz to sam na jego stronie.

Gdy serwis zmieni budowę strony, trzeba poprawić `extract.js`. Test: `node tests/extract.test.js`. Test całej aplikacji na emulatorze (`tests/emulator.sh`) uruchamia GitHub.
