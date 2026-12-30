package pl.tymon.okazje;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;

/** Trzy serwisy i adresy ich zwyklych stron wynikow: od najnizszej ceny albo od najnowszych. */
enum Site {
    OLX("OLX", 0xFF00A49F, 10, 3, 24, 60, 1_500, 5) {
        @Override String url(Query q, int page, boolean newest) {
            String slug = q.text.replaceAll("[^\\p{L}\\p{N}.+]+", "-").replaceAll("^-+|-+$", "");
            StringBuilder s = new StringBuilder("https://www.olx.pl/").append(q.category.olx).append('/');
            if (!slug.isEmpty()) s.append("q-").append(enc(slug)).append('/');
            s.append('?');
            if (q.shippingOnly) s.append("courier=1&");
            if (page > 1) s.append("page=").append(page).append('&');
            if (q.from >= 0) s.append("search%5Bfilter_float_price%3Afrom%5D=").append(q.from).append('&');
            if (q.to >= 0) s.append("search%5Bfilter_float_price%3Ato%5D=").append(q.to).append('&');
            return s.append("search%5Border%5D=").append(newest ? "created_at%3Adesc" : "filter_float_price%3Aasc").toString();
        }
    },
    LOKALNIE("Allegro Lokalnie", 0xFFFF5A00, 5, 1, 50, 8, 4_000, 1) {
        @Override String url(Query q, int page, boolean newest) {
            String path = q.category.lokalnie, what = q.text.isEmpty() ? q.category.word : q.text;
            String own = q.consolesOnly ? Consoles.section(q.text) : "";
            if (!own.isEmpty()) {
                int bar = own.indexOf('|');
                path = bar < 0 ? own : own.substring(0, bar);
                what = (Consoles.extra(q.text) + (bar < 0 ? "" : " " + own.substring(bar + 1))).trim();
            }
            StringBuilder s = new StringBuilder("https://allegrolokalnie.pl/oferty").append(path);
            if (!what.isEmpty()) s.append("/q/").append(enc(what));
            s.append(newest ? "?sort=startingTime-desc" : "?sort=price-asc").append("&zrodlo=lokalnie");
            if (q.from >= 0) s.append("&price_from=").append(q.from);
            if (q.to >= 0) s.append("&price_to=").append(q.to);
            if (page > 1) s.append("&page=").append(page);
            return s.toString();
        }
    },
    VINTED("Vinted", 0xFF0A8A96, 5, 1, 9, 20, 1_500, 1) {
        @Override String url(Query q, int page, boolean newest) {
            StringBuilder s = new StringBuilder("https://www.vinted.pl/catalog?search_text=")
                    .append(enc(q.text));
            for (int id : q.category.vintedForName()) s.append("&catalog%5B%5D=").append(id);
            s.append(newest ? "&order=newest_first" : "&order=price_low_to_high").append("&currency=PLN");
            if (q.from >= 0) s.append("&price_from=").append(q.from);
            if (q.to >= 0) s.append("&price_to=").append(q.to);
            if (page > 1) s.append("&page=").append(page);
            return s.toString();
        }

        @Override boolean supports(Query q) {
            return !q.text.isEmpty() || q.category.vinted.length > 0;
        }
    };

    final String label;
    final int color;
    /** Ile stron najwyzej czytamy za jednym razem (OLX na telefonie ma tylko 10 ofert na stronie). */
    final int pages;
    /** Ile stron z najnowszymi ofertami sprawdza alert. */
    final int recent;
    /** Ile stron wynikow serwis w ogole pokazuje (z zapasem). */
    final int cap;
    /** Ile stron najwyzej czytamy za jednym razem, gdy podano cene "do" i chcemy calego zakresu. */
    final int full;
    /** Przerwa miedzy stronami w milisekundach. Allegro Lokalnie przy szybkim czytaniu prosi o weryfikacje. */
    final int pause;
    /** Ile stron najnowszych ofert wystarczy, zeby policzyc zwykla cene. */
    final int sample;

    Site(String label, int color, int pages, int recent, int cap, int full, int pause, int sample) {
        this.label = label;
        this.color = color;
        this.pages = pages;
        this.recent = recent;
        this.cap = cap;
        this.full = full;
        this.pause = pause;
        this.sample = sample;
    }

    abstract String url(Query q, int page, boolean newest);

    /** Czy serwis potrafi pokazac te kategorie bez wpisanej nazwy. */
    boolean supports(Query q) {
        return true;
    }

    static String enc(String s) {
        try {
            return URLEncoder.encode(s, "UTF-8").replace("+", "%20");
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
