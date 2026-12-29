package pl.tymon.okazje;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Czego szukamy i ktore oferty pasuja. */
final class Query {
    private static final String[] BROKEN = {"uszkodz", "na czesci", "niesprawn", "zepsut", "nie dziala",
            "niedzialaj", "do naprawy", "dawca", "for parts", "broken", "damaged"};

    final Category category;
    final String text, skipText;
    /** Zlotowki; -1 = bez ograniczenia. */
    final int from, to;
    final boolean allWords, hideBroken, shippingOnly;
    private final List<String> words, skip;

    Query(Category category, String text, int from, int to, String skip, boolean allWords, boolean hideBroken, boolean shippingOnly) {
        this.category = category;
        this.text = text.trim().replaceAll("\\s+", " ");
        this.skipText = skip.trim();
        this.from = from;
        this.to = to;
        this.allWords = allWords;
        this.hideBroken = hideBroken;
        this.shippingOnly = shippingOnly;
        this.words = split(this.text);
        this.skip = split(skip);
    }

    /** Nazwa do pokazania: "thinkpad (Laptopy)" albo sama kategoria. */
    String name() {
        if (text.isEmpty()) return category.label;
        return category == Category.ALL ? text : text + " (" + category.label + ")";
    }

    boolean accepts(Offer o) {
        if (o.price <= 0) return false;
        if (from >= 0 && o.price < from * 100L) return false;
        if (to >= 0 && o.price > to * 100L) return false;
        String s = plain(o.match);
        if (!s.contains(category.mustHave(o.site))) return false;
        if (allWords) for (String w : words) if (!s.contains(stem(w))) return false;
        for (String w : skip) if (s.contains(stem(w))) return false;
        if (hideBroken) {
            String b = (s + " " + plain(o.condition)).replace("nieuszkodz", "").replace("bez uszkodz", "");
            for (String w : BROKEN) if (b.contains(w)) return false;
        }
        return true;
    }

    /** Male litery bez polskich znakow. */
    static String plain(String s) {
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT).replace('ł', 'l'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
    }

    /** Dlugie slowa porownujemy bez koncowki: "sluchawki" pasuje do "sluchawek". */
    private static String stem(String w) {
        return w.length() >= 6 && w.chars().allMatch(Character::isLetter) ? w.substring(0, w.length() - 2) : w;
    }

    private static List<String> split(String s) {
        List<String> out = new ArrayList<>();
        for (String w : plain(s).split("[^\\p{L}\\p{N}]+")) if (!w.isEmpty()) out.add(w);
        return out;
    }
}
