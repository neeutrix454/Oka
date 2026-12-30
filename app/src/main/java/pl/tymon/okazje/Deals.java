package pl.tymon.okazje;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Ocenia, co jest okazja: z probki aktualnych ofert liczy zwykla cene i mowi, o ile procent dana oferta jest tansza.
 * Porownuje to samo z tym samym: "iPhone 13 Pro 256 GB" z innymi Pro 256 GB, a nie ze zwyklym iPhone'em 13.
 */
final class Deals {
    /** Od ilu procent ponizej zwyklej ceny mowimy o okazji i o duzej okazji. */
    static final int GOOD = 15, GREAT = 30;
    /** Taniej niz ta czesc zwyklej ceny to prawie zawsze czesc, pudelko albo oszustwo. */
    static final int FLOOR = 35;
    /** Ponizej tylu ofert nie ma czego porownywac. */
    static final int ENOUGH = 6;
    private static final int GROUP = 5;

    /** Czesci i dodatki, ktore maja w tytule nazwe szukanej rzeczy. */
    private static final String[] EXTRAS = {"etui", "pokrow", "case", "cover", "futeral", "plecki", "klapk", "szkl", "szybk", "foli", "ladowark",
            "kabel", "kabl", "przewod", "pudelk", "karton", "opakowan", "bateri", "akumulator", "klawiatur", "matryc", "wyswietlacz", "ekran",
            "zawias", "obudow", "plyta", "dock", "stacja", "zasilacz", "uchwyt", "adapter", "przejsciowk", "pasek", "bransolet", "naklejk",
            "skin", "tasm", "tack", "rysik", "instrukcj", "ramk", "palmrest", "touchpad", "wentylator", "chlodzeni", "radiator", "gniazd",
            "przycisk", "stojak", "podstawk", "pad", "kontroler", "glosnik", "kamer", "aparat", "torb", "plecak", "nakladk", "oslon",
            "filtr", "worki", "szczotk", "czesci", "czesc", "backplate", "riser", "sluchawk", "korpus", "plecy", "lcd", "mikrofon", "sensor",
            // Vinted pokazuje tez ogloszenia z innych krajow.
            "display", "digitizer", "housing", "motherboard", "mount", "lens", "battery", "charger", "bundle", "maskic", "huse", "husa", "carcas",
            "cutie", "cutii", "kryt", "obal", "skarm", "skal", "hoes", "coque", "hulle", "schutz", "funda", "custodia", "tokok", "acumulator",
            "akkumul", "akku", "baterij", "baterk", "programator", "port", "napaja", "manual", "instruction", "leiras", "alimentat", "netzteil", "zakladni", "deska", "incarcator", "nabijeck", "toltő", "tolto", "ekranas"};
    private static final String[] SERVICES = {"skup", "kupie", "napraw", "serwis", "wymian", "wynaj", "wypozycz", "uslug", "zamieni", "odblokow", "zamian", "vymen"},
            AFTER = {"wymian", "napraw", "serwis"};
    private static final Pattern ONLY = Pattern.compile("(puste|samo|sam|sama|tylko)\\s+(pudelk|opakowan|karton|obudow|etui|plyt)|pudelko po|box only|empty box|atrapa|makieta|replika|podrobka"),
            DAMAGED = Pattern.compile("bez\\s+(pamieci |kosci )?(ram|dysku|matrycy|ekranu|procesora|plyty|karty)|\\b0\\s?gb|barebone|icloud|simlock|zablokowan|blokad|(?<!bez )(?<!nie )(pekni|zbit|rozbit|stluczon)|\\bpiese\\b|dezmembr|\\b(pieces|ricambi)\\b|(?<!bez )\\bwad[ay]\\b"),
            FOR = Pattern.compile("do|dla|for|pod|fur|pour|per|na|za|til|pentru|pre|pro|voor"),
            JOIN = Pattern.compile("\\+|z|ze|i|oraz|plus|w|and|with|gratis|komplet|zestaw|dodatkowo|&"),
            VARIANT = Pattern.compile("pro|max|mini|ultra|lite|oled|air|fe"),
            AFTER_NUMBER = Pattern.compile("plus|xl|se|super|ti|s|e|xt|xtx|gre|x|k|kf|f"),
            AFTER_LONG = Pattern.compile("super|ti|s|e|xt|xtx|gre|x|k|kf|f"),
            GLUED = Pattern.compile("([a-z]*\\d+)(ti|super|s|e|xt|x|k|kf|f|xl|mini|promax|pro|plus|ultra)"),
            SIZE = Pattern.compile("(?<![\\p{L}\\d])(\\d{1,4})\\s*(gb|tb)(?!\\p{L})");

    private static final int USED = 0, NEW = 1, BROKEN = 2;

    /** Ceny rzeczy w jednym stanie: uzywane porownujemy z uzywanymi, nowe z nowymi, uszkodzone z uszkodzonymi. */
    private final class Side {
        final int count;
        final long usual, low, high;
        final Map<String, Long> groups = new HashMap<>();

        Side(List<Offer> good) {
            count = good.size();
            Map<String, List<Offer>> by = new HashMap<>();
            for (Offer o : good) {
                String v = variant(o.title), s = v + "|" + size(o.title);
                by.computeIfAbsent(v, k -> new ArrayList<>()).add(o);
                if (!s.endsWith("|0")) by.computeIfAbsent(s, k -> new ArrayList<>()).add(o);
            }
            for (Map.Entry<String, List<Offer>> e : by.entrySet()) {
                if (e.getValue().size() >= GROUP) groups.put(e.getKey(), at(prices(e.getValue()), 50));
            }
            List<Long> main = prices(groups.containsKey("") ? by.get("") : good);
            usual = at(main, 50);
            low = at(main, 25);
            high = at(main, 75);
        }

        long reference(String title) {
            String v = variant(title);
            Long same = groups.get(v + "|" + size(title));
            if (same == null) same = groups.get(v);
            if (same != null) return same;
            return v.isEmpty() ? usual : 0; // rzadka odmiana: lepiej nie zgadywac
        }

        /** Im bardziej zblizone sa zwykle ceny, tym mniej wiarygodna jest oferta bardzo od nich odlegla. */
        int floor() { return usual <= 0 ? FLOOR : (int) Math.max(FLOOR, Math.min(50, 55 * low / usual)); }

        long cheapest() {
            long m = usual;
            for (long g : groups.values()) m = Math.min(m, g);
            return m * floor() / 100;
        }

        long dearest() {
            long m = usual;
            for (long g : groups.values()) m = Math.max(m, g);
            return m * (100 - GOOD) / 100;
        }
    }

    /** Zwykla cena i zakres, w ktorym miesci sie srodkowa polowa ofert (grosze); uzywane, a gdy ich brak, wszystkie. */
    final long usual, low, high;
    /** Z ilu ofert liczone. */
    final int count;
    private final Query query;
    private final Set<String> asked;
    /** Cena podana recznie; 0 = liczona. */
    private final long own;
    private final Side main;
    /** null, gdy za malo takich ofert. */
    private final Side fresh, broken;

    Deals(Query query, List<Offer> sample, long own) {
        this.query = query;
        this.own = own;
        asked = new HashSet<>(tokens(query.text));
        List<Offer> good = new ArrayList<>(), bad = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (Offer o : sample) {
            // To samo ogloszenie wystawione kilka razy liczy sie raz.
            if (o.price > 0 && !junk(o) && seen.add(Query.norm(o.title) + o.price)) (state(o) == BROKEN ? bad : good).add(o);
        }
        long floor = split(prices(good));
        good.removeIf(o -> o.price < floor);
        List<Offer> used = new ArrayList<>(), unused = new ArrayList<>();
        for (Offer o : good) (state(o) == NEW ? unused : used).add(o);
        main = new Side(used.size() >= ENOUGH ? used : good);
        Side f = new Side(unused), b = new Side(bad);
        // "Nowe" tansze niz uzywane to zwykle akcesoria, ktorych nie poznalismy po nazwie.
        fresh = unused.size() >= ENOUGH && f.usual >= main.usual * 7 / 10 ? f : null;
        broken = bad.size() >= GROUP ? b : null;
        count = main.count;
        usual = own > 0 ? own : main.usual;
        low = main.low;
        high = main.high;
    }

    /** Stan oferty; na Vinted "nowy" to tez rzecz z drugiej reki. */
    private static int state(Offer o) {
        if (Query.isBroken(o) || DAMAGED.matcher(Query.norm(o.title)).find()) return BROKEN;
        return o.site != Site.VINTED && Query.plain(o.condition).startsWith("now") ? NEW : USED;
    }

    static boolean isBroken(Offer o) { return state(o) == BROKEN; }

    boolean isNew(Offer o) { return own <= 0 && fresh != null && state(o) == NEW; }

    /** Uszkodzone porownane ze sprawnymi, bo uszkodzonych jest za malo. */
    boolean againstWorking(Offer o) { return isBroken(o) && (own > 0 || broken == null); }

    private boolean junk(Offer o) {
        if (query.category.isSoftware()) return false; // "plyta", "pudelko" czy "naklejka" to tu sam towar
        return isExtra(o.title, query.text, !query.hideBroken);
    }

    /** Czesc, pudelko albo niekompletny sprzet, o ktory nikt nie prosil. */
    boolean hides(Offer o) { return junk(o); }

    boolean ready() { return own > 0 || count >= ENOUGH; }

    /** Ceny sa tak rozne, ze pod ta nazwa kryja sie rozne rzeczy. */
    boolean mixed() { return own <= 0 && low > 0 && high > low * 3; }

    private Side side(Offer o) {
        int s = state(o);
        return s == BROKEN && broken != null ? broken : s == NEW && fresh != null ? fresh : main;
    }

    /** Zwykla cena takiej samej rzeczy; 0, gdy nie wiadomo. */
    long reference(Offer o) {
        if (own > 0) return own;
        return count < ENOUGH ? 0 : side(o).reference(o.title);
    }

    /** O ile procent taniej niz zwykle; ujemne = drozej, 0 takze wtedy, gdy nie wiadomo. */
    int percent(Offer o) {
        long r = reference(o);
        return r <= 0 ? 0 : (int) Math.round(100 - 100.0 * o.price / r);
    }

    /** Za tanio, zeby to byla ta rzecz. */
    boolean suspicious(Offer o) {
        int floor = againstWorking(o) ? 10 : own > 0 ? FLOOR : side(o).floor();
        return percent(o) > 100 - floor;
    }

    boolean isDeal(Offer o) {
        // Uszkodzone obok sprawnych to okazja dopiero za najwyzej polowe ceny.
        return percent(o) >= (againstWorking(o) ? 50 : GOOD) && !suspicious(o) && !junk(o);
    }

    /** Przedzial cen (zlotowki), w ktorym w ogole moga byc okazje. */
    int from() {
        long m = own > 0 ? own * FLOOR / 100 : main.cheapest();
        if (!query.hideBroken) m = Math.min(m, own > 0 || broken == null ? usual / 10 : broken.cheapest());
        return (int) (m / 100);
    }

    int to() {
        long m = own > 0 ? own * (100 - GOOD) / 100 : main.dearest();
        if (own <= 0 && fresh != null) m = Math.max(m, fresh.dearest());
        return (int) Math.max(1, m / 100);
    }

    // ---------- czytanie tytulu ----------

    /** Czesc, dodatek albo usluga zamiast samej rzeczy, np. "Bateria do ThinkPad T480". */
    static boolean isExtra(String title, String asked) { return isExtra(title, asked, false); }

    static boolean isExtra(String title, String asked, boolean damagedToo) {
        String plain = Query.norm(title);
        List<String> want = tokens(asked), t = tokens(title);
        for (String w : want) for (String e : EXTRAS) if (w.startsWith(e)) return false; // ktos szuka wlasnie czesci
        if (ONLY.matcher(plain).find() || !damagedToo && DAMAGED.matcher(plain).find()) return true;
        int first = -1, last = -1;
        for (int i = 0; i < t.size(); i++) if (names(t.get(i), want)) {
            if (first < 0) first = i;
            if (first == last || last < 0 || i - last <= 2) last = i;
        }
        if (first < 0) return false;
        for (int i = 0; i < first; i++) if (starts(t.get(i), EXTRAS) || starts(t.get(i), SERVICES)) return true;
        for (int i = Math.max(0, first - 2); i < first; i++) if (FOR.matcher(t.get(i)).matches()) return true;
        // Dodatek zaraz po nazwie, bez "+", "z" ani "i": "iPhone 13 Pro etui skorzane".
        for (int i = last + 1; i < t.size() && i <= last + 3; i++) {
            if (JOIN.matcher(t.get(i)).matches()) return false;
            if (starts(t.get(i), EXTRAS) || starts(t.get(i), AFTER)) return true;
            if (!VARIANT.matcher(t.get(i)).matches() && !AFTER_NUMBER.matcher(t.get(i)).matches()) return false;
        }
        return false;
    }

    /** Odmiana, o ktora nikt nie pytal: "pro max", "ti", "s"; pusta dla zwyklej wersji. */
    String variant(String title) {
        Set<String> out = new TreeSet<>();
        List<String> t = tokens(title);
        for (int i = 0; i < t.size(); i++) {
            String w = t.get(i);
            boolean number = i > 0 && t.get(i - 1).matches("[a-z]*\\d+") && names(t.get(i - 1), new ArrayList<>(asked));
            if ((VARIANT.matcher(w).matches() || number && AFTER_NUMBER.matcher(w).matches()
                    && (!AFTER_LONG.matcher(w).matches() || t.get(i - 1).matches("[a-z]*\\d{3,}"))) && !asked.contains(w)) out.add(w);
            Matcher m = GLUED.matcher(w);
            if (m.matches() && !asked.contains(w) && asked.contains(m.group(1))) {
                if (m.group(2).equals("promax")) Collections.addAll(out, "max", "pro"); else out.add(m.group(2));
            }
        }
        return String.join(" ", out);
    }

    /** Najwieksza podana pojemnosc w GB; 0, gdy jej nie ma albo sama nazwa juz ja okresla. */
    private static int size(String title) {
        int best = 0;
        Matcher m = SIZE.matcher(Query.norm(title));
        while (m.find()) best = Math.max(best, Integer.parseInt(m.group(1)) * (m.group(2).equals("tb") ? 1000 : 1));
        return best < 32 ? 0 : best;
    }

    private static boolean names(String token, List<String> want) {
        for (String w : want) if (w.length() > 1 && (token.equals(w) || w.length() > 3 && token.startsWith(w) || GLUED.matcher(token).matches() && token.startsWith(w))) return true;
        return false;
    }

    private static boolean starts(String token, String[] all) {
        for (String s : all) if (s.equals("pad") || s.equals("port") || s.equals("case") || s.equals("skin") ? token.equals(s) || token.equals(s + "y") : token.startsWith(s)) return true;
        return false;
    }

    private static List<String> tokens(String s) {
        List<String> out = new ArrayList<>();
        for (String w : Query.norm(s).split("[^\\p{L}\\p{N}+&]+")) for (String p : w.replace("+", " + ").trim().split("\\s+")) if (!p.isEmpty()) out.add(p);
        return out;
    }

    // ---------- liczenie ----------

    private static List<Long> prices(List<Offer> all) {
        List<Long> p = new ArrayList<>();
        for (Offer o : all) p.add(o.price);
        Collections.sort(p);
        return p;
    }

    private static long at(List<Long> sorted, int percent) {
        if (sorted.isEmpty()) return 0;
        double i = (sorted.size() - 1) * percent / 100.0;
        long a = sorted.get((int) i), b = sorted.get(Math.min(sorted.size() - 1, (int) i + 1));
        return Math.round(a + (b - a) * (i - (int) i));
    }

    /**
     * Gdy ceny dziela sie na dwie odlegle grupy (drobiazgi po 20 zl i telefony po 900 zl), zwraca granice miedzy nimi.
     * Liczy sie droga grupa, o ile nie jest garstka ofert.
     */
    static long split(List<Long> p) {
        int n = p.size();
        if (n < 8) return 0;
        double[] sum = new double[n + 1], square = new double[n + 1];
        for (int i = 0; i < n; i++) {
            double v = Math.log(p.get(i));
            sum[i + 1] = sum[i] + v;
            square[i + 1] = square[i] + v * v;
        }
        double whole = square[n] - sum[n] * sum[n] / n, best = whole;
        int cut = 0;
        for (int i = 2; i <= n - Math.max(4, n / 5); i++) {
            double a = square[i] - sum[i] * sum[i] / i, d = sum[n] - sum[i], b = square[n] - square[i] - d * d / (n - i);
            if (a + b < best) {
                best = a + b;
                cut = i;
            }
        }
        if (cut == 0 || best > whole * .2) return 0;
        return at(p.subList(cut, n), 50) >= 3.5 * at(p.subList(0, cut), 50) ? p.get(cut) : 0;
    }
}
