package pl.tymon.okazje;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** Czego szukamy i ktore oferty pasuja. */
final class Query {
    private static final String[] BROKEN = {"uszkodz", "na czesci", "niesprawn", "zepsut", "nie dziala",
            "niedzialaj", "do naprawy", "dawca", "for parts", "broken", "damaged", "defekt", "defect"};

    /** Komputer z Windowsem to nie program, a "Windows na laptopa" juz tak. */
    private static final Pattern HARDWARE = Pattern.compile("(?<!na )(?<!do )(?<!dla )\\b(laptop\\w*|notebook\\w*|netbook\\w*|ultrabook\\w*|komputer|komputery|tablet\\w*|poleasing\\w*|telefon\\w*|smartfon\\w*"
            + "|lumia|thinkpad|probook|elitebook|latitude|macbook|ideapad|vivobook|terminal\\w*|mysz\\w*|klawiatur\\w*|kinect|kierownic\\w*|kontroler\\w*|ryzen|i[3579]-\\d+|\\d+\\s?gb ram)\\b"),
            SERVICE = Pattern.compile("\\b(instalacja|instaluje|instalowanie|naprawa|naprawy|serwis|uslug[ai]|formatowanie|skup)\\b"),
            BOOK = Pattern.compile("ksiazk|ksiazecz|ksieg[ai]\\b|podreczn|cwiczeni|krok po kroku|dla kazdego|dla orlow|dla opornych|czasopism|\\bgazet|\\bbiblia|pc format|pc world|komputer swiat|\\bkurs\\b|\\binstrukcja\\b");

    final Category category;
    final String text, skipText;
    /** Zlotowki; -1 = bez ograniczenia. */
    final int from, to;
    final boolean allWords, hideBroken, shippingOnly;
    /** W dziale "Konsole" odrzucamy gry i akcesoria, chyba ze ktos wlasnie ich szuka. */
    final boolean consolesOnly;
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
        this.words = split(norm(this.text));
        this.consolesOnly = category == Category.CONSOLES && !Consoles.asksForItem(this.text);
        this.skip = split(norm(skip));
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
        String s = norm(o.match);
        if (consolesOnly && (!Consoles.isConsole(o.title) || allWords && !Consoles.sameModel(o.title, text))) return false;
        if (category.isSoftware() && !isProgram(o, s)) return false;
        if (allWords) for (String w : words) if (!has(s, w)) return false;
        for (String w : skip) if (s.contains(stem(w))) return false;
        if (hideBroken) {
            if (isBroken(o)) return false;
        }
        return true;
    }

    /** W dziale z programami bywaja tez komputery i uslugi, a OLX i Vinted nie dziela go dalej. */
    private boolean isProgram(Offer o, String s) {
        String t = norm(o.title);
        if (HARDWARE.matcher(t).find() || SERVICE.matcher(t).find()) return false;
        if (BOOK.matcher(t).find() && !BOOK.matcher(norm(text)).find()) return false; // chyba ze ktos szuka wlasnie ksiazki
        if (o.site != Site.OLX && o.site != Site.VINTED) return true;
        switch (category) {
            case WINDOWS: return s.matches("(?s).*(windows|\\bwin\\s?(xp|vista|7|8|10|11|9[58])|linux|ubuntu|macos|ms[- ]?dos|system operacyjny).*") && !s.matches("(?s).*\\b(corel|adobe|autocad|photoshop)\\w*.*");
            case OFFICE: return s.matches("(?s).*\\b(office|word|excel|outlook|powerpoint|365|works|libreoffice|faktur|ksiegow|subiekt|insert)\\w*.*");
            case ANTIVIRUS: return s.matches("(?s).*(antywirus|antivirus|anti-virus|norton|eset|nod32|kaspersky|bitdefender|avast|avg|mcafee|panda|g data|f-secure|malwarebytes|vpn|internet security).*");
            case GRAPHICS: return s.matches("(?s).*(adobe|photoshop|lightroom|illustrator|indesign|premiere|acrobat|corel|autocad|archicad|affinity|vegas|movavi|filmora|cubase|ableton|fl studio|native instruments|blender|sketchup|graf).*");
            default: return true;
        }
    }

    static boolean isBroken(Offer o) {
        String b = (norm(o.match) + " " + plain(o.condition)).replace("nieuszkodz", "").replace("bez uszkodz", "");
        for (String w : BROKEN) if (b.contains(w)) return true;
        return false;
    }

    /** To samo szukanie z inna nazwa i cena "od": potrzebne tylko do adresu strony. */
    Query part(String name, int low) {
        return new Query(category, name, low, to, skipText, allWords, hideBroken, shippingOnly);
    }

    /** Nazwy do wpisania w serwisach. Jedni pisza "PlayStation 4", inni "PS4", wiec szukamy obu. */
    List<String> variants() {
        List<String> out = new ArrayList<>();
        out.add(text);
        String other = LONG_PS.matcher(text).replaceAll("PS$1");
        if (other.equals(text)) other = SHORT_PS.matcher(text).replaceAll("PlayStation $1");
        if (!other.equals(text)) out.add(other);
        return out;
    }

    /** Nazwy dla danego serwisu, najlepiej dobrane do tego, jak on szuka. */
    List<String> variants(Site site) {
        List<String> all = variants();
        if (site == Site.VINTED) return all.subList(0, 1); // Vinted sam laczy "PS4" z "PlayStation 4"
        boolean allegro = site == Site.LOKALNIE || site == Site.ALLEGRO;
        if (allegro && consolesOnly && !Consoles.section(text).isEmpty()) return all.subList(0, 1); // jest osobny dzial
        if (!allegro || !consolesOnly || text.isEmpty() || plain(text).contains("konsol")) return all;
        // Na Allegro konsole i gry leza w jednym dziale: bez tego slowa to tysiace gier.
        List<String> out = new ArrayList<>();
        for (String s : all) out.add(s + " konsola");
        return out;
    }

    /** Oferta pasuje, ale ukrywa ja filtr "Bez uszkodzonych". */
    boolean hidesBroken(Offer o) {
        return hideBroken && !accepts(o) && new Query(category, text, from, to, skipText, allWords, false, shippingOnly).accepts(o);
    }

    private static final Pattern LONG_PS = Pattern.compile("(?i)\\bplay\\s?station[\\s-]*([1-5])(?!\\d)"),
            SHORT_PS = Pattern.compile("(?i)\\bps[\\s-]?([1-5])(?!\\d)"),
            ANY_PS = Pattern.compile("\\bps[1-5]");

    /** Jak plain, ale "PlayStation 4" i "PS 4" to zawsze "ps4". */
    static String norm(String s) {
        s = LONG_PS.matcher(plain(s)).replaceAll("ps$1");
        return SHORT_PS.matcher(s).replaceAll("ps$1").replaceAll("\\b(psx|psone|ps one|playstation one)\\b", "ps1");
    }

    /** Sama liczba musi byc cala: "4" nie pasuje do "14" ani "2024". */
    private static boolean has(String s, String w) {
        if (w.equals("playstation") && ANY_PS.matcher(s).find()) return true;
        if (w.matches("\\d+")) return Pattern.compile("(?<!\\d)" + w + "(?!\\d)").matcher(s).find();
        if (w.length() == 1) return Pattern.compile("(?<![\\p{L}\\p{N}])" + w + "(?![\\p{L}\\p{N}])").matcher(s).find();
        return s.contains(stem(w));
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
