package pl.tymon.okazje;

import java.util.Locale;

/** Jedna oferta "kup teraz". Ceny w groszach. */
final class Offer {
    final Site site;
    final String id, url, title, match, place, condition, image;
    final long price;
    /** Cena z oplata ochronna serwisu (bez dostawy); rowna price, gdy serwis jej nie podaje. */
    final long total;

    Offer(Site site, String id, String url, String title, String match, String place,
          String condition, String image, long price, long total) {
        this.site = site;
        this.id = id;
        this.url = url;
        this.title = title;
        this.match = match;
        this.place = place;
        this.condition = condition;
        this.image = image;
        this.price = price;
        this.total = Math.max(price, total);
    }

    static String money(long grosze) {
        String zl = String.format(Locale.ROOT, "%,d", grosze / 100).replace(',', '\u00a0');
        return zl + (grosze % 100 == 0 ? "" : String.format(Locale.ROOT, ",%02d", grosze % 100)) + "\u00a0zł";
    }
}
