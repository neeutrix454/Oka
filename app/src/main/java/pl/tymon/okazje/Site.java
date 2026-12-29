package pl.tymon.okazje;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;

/** Trzy serwisy i adresy ich zwyklych stron wynikow, od najnizszej ceny. */
enum Site {
    OLX("OLX", 0xFF00A49F) {
        @Override String url(Query q, int page) {
            String slug = q.text.replaceAll("[^\\p{L}\\p{N}.+]+", "-").replaceAll("^-+|-+$", "");
            StringBuilder s = new StringBuilder("https://www.olx.pl/oferty/q-").append(enc(slug)).append("/?");
            if (q.shippingOnly) s.append("courier=1&");
            if (page > 1) s.append("page=").append(page).append('&');
            if (q.from >= 0) s.append("search%5Bfilter_float_price%3Afrom%5D=").append(q.from).append('&');
            if (q.to >= 0) s.append("search%5Bfilter_float_price%3Ato%5D=").append(q.to).append('&');
            return s.append("search%5Border%5D=filter_float_price%3Aasc").toString();
        }
    },
    LOKALNIE("Allegro Lokalnie", 0xFFFF5A00) {
        @Override String url(Query q, int page) {
            StringBuilder s = new StringBuilder("https://allegrolokalnie.pl/oferty/q/").append(enc(q.text))
                    .append("?sort=price-asc&zrodlo=lokalnie");
            if (q.from >= 0) s.append("&price_from=").append(q.from);
            if (q.to >= 0) s.append("&price_to=").append(q.to);
            if (page > 1) s.append("&page=").append(page);
            return s.toString();
        }
    },
    VINTED("Vinted", 0xFF0A8A96) {
        @Override String url(Query q, int page) {
            StringBuilder s = new StringBuilder("https://www.vinted.pl/catalog?search_text=").append(enc(q.text))
                    .append("&order=price_low_to_high&currency=PLN");
            if (q.from >= 0) s.append("&price_from=").append(q.from);
            if (q.to >= 0) s.append("&price_to=").append(q.to);
            if (page > 1) s.append("&page=").append(page);
            return s.toString();
        }
    };

    final String label;
    final int color;

    Site(String label, int color) {
        this.label = label;
        this.color = color;
    }

    abstract String url(Query q, int page);

    static String enc(String s) {
        try {
            return URLEncoder.encode(s, "UTF-8").replace("+", "%20");
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
