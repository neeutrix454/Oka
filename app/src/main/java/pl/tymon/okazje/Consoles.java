package pl.tymon.okazje;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Odroznia konsole od gier i akcesoriow po tytule. Sprzedawcy wrzucaja gry do dzialu "Konsole" na kazdym serwisie,
 * wiec sam dzial nie wystarcza. "PS4 Slim 500GB + gry" to konsola, a "Gra FIFA 19 PS4" i "God of War PS4" nie.
 */
final class Consoles {
    private static final Pattern PLATFORM = Pattern.compile("ps[1-5]|psp|psvita|vita|playstation|xbox|x360|nintendo|switch|wii|wiiu"
            + "|gamecube|gameboy|gba|nds|2ds|3ds|dsi|n64|snes|nes|famicom|pegasus|sega|megadrive|dreamcast|atari|commodore|amiga"
            + "|steamdeck|retroid|anbernic");
    /** Dalszy ciag nazwy: "Xbox One S", "Wii U", "Switch Lite". */
    private static final Pattern MODEL = Pattern.compile("one|series|360|original|classic|mini|u|x|s|lite|oled|color|advance|sp|ds|xl"
            + "|super|entertainment|system|slim|pro|fat|phat|sony|microsoft|portable|digital");
    /** Slowa, ktorych nikt nie dopisuje do nazwy gry. */
    private static final Pattern SURE = Pattern.compile("slim|pro|fat|phat|lite|oled|\\d+(gb|tb)|gb|tb|cuh\\w*|cfi\\w*|cech\\w*|scph\\w*"
            + "|cfw|rgh|jtag|przerobion\\w*|okablowan\\w*");
    private static final Pattern ITEM = Pattern.compile("gra|gry|gre|gier|game|games|jeu|jeux|spiel|spiele|juego|juegos|gioco|giochi|hra|hry"
            + "|pad|pady|pada|padow|kontroler\\w*|controller\\w*|manette\\w*|dualshock\\w*|dualsense\\w*|joycon\\w*|joy|joystick\\w*|dzojstik\\w*"
            + "|kierownic\\w*|zasilacz\\w*|ladowark\\w*|stacja|stacj\\w+|kabel|kable|przewod\\w*|obudow\\w*|pokrow\\w*|etui|case|futeral\\w*"
            + "|torba|torb\\w+|naklejk\\w*|skorka|skin\\w*|dysk\\w*|hdd|ssd|naped\\w*|laser\\w*|plyta|plyty|plyt|wentylator\\w*|chlodzeni\\w*"
            + "|kamer\\w*|sluchawk\\w*|headset\\w*|pudelk\\w*|pudlo|karton\\w*|opakowani\\w*|stojak\\w*|podstawk\\w*|uchwyt\\w*|instrukcj\\w*"
            + "|pilot\\w*|adapter\\w*|przejsciowk\\w*|karta|karty|kart|pamiec|memory|folia|szklo|szkielko|nakladk\\w*|grip\\w*|galk\\w*"
            + "|przycisk\\w*|tasm\\w*|modul\\w*|czesc|czesci|figurk\\w*|koszulk\\w*|kubek|plakat\\w*|ksiazk\\w*|czasopism\\w*|move|vr|gogle"
            + "|mikrofon\\w*|klawiatur\\w*|myszk\\w*|mata|gitara|kinect|amiibo|cartridge\\w*|kartridz\\w*|kontrolk\\w*|anten\\w*|nogic\\w*|postolj\\w*|vetrak\\w*|sticker\\w*|decal\\w*|wrap|aerial\\w*|flex|ribbon|sensor\\w*|listwa"
            // Vinted pokazuje tez oferty z zagranicy.
            + "|napaja\\w*|manual\\w*|instruction\\w*|leiras|papirok|alimentat\\w*|netzteil|power|supply|sursa|shell|faceplate\\w*|cover\\w*|dangtel\\w*|djelovi|parts|piese|charger|charging|fan|fans"
            + "|ventil\\w*|jatek\\w*|zaidim\\w*|controler\\w*|kontroll\\w*|control|gog|box|kartong\\w*|stand|stojan\\w*|remote|headphone\\w*"
            + "|cable|spil|spill|peli|pelit|jogo|jogos|joc|jocuri|igra|igre|igric\\w*|ohjain\\w*|mando|comando|disc|disk|cd|dvd|bluray|videogame\\w*"
            + "|pokryw\\w*|klapk\\w*|chlodnic\\w*|radiator\\w*|nozki|wifi|akumulator\\w*|bateri\\w*|pasta|capac|autocolant|adapt\\w*"
            + "|srub\\w*|zlacz\\w*|gniazd\\w*|brelok\\w*|dodat\\w*|akcesori\\w*");
    private static final Pattern SERVICE = Pattern.compile("czysz?c[zs]?enie|naprawa|naprawy|usluga|uslugi|przerobka|przerobki|skup|repair");
    private static final Pattern CAPACITY = Pattern.compile("\\d+(gb|tb)|gb|tb|cuh\\w*|cfi\\w*|cech\\w*|scph\\w*");
    /** Nazwy, ktore wskazuja jedna konsole. */
    private static final Pattern EXACT = Pattern.compile("ps[1-5]|psp|psvita|xbox|x360|switch|wii|wiiu|2ds|3ds|nds|gamecube|gameboy|dreamcast|n64");
    private static final Pattern ONLINE = Pattern.compile("psn|konto|konta|voucher\\w*|subskrypcj\\w*|steelbook\\w*|dlc|klucz|kod|kody|gamepass|doladowan\\w*");
    private static final Pattern NEUTRAL = Pattern.compile("\\d+|sprzeda\\w*|okazj\\w*|super|stan|stanie|bdb|db|idealn\\w*|bardzo|dobr\\w*|ladn\\w*"
            + "|now[aye]|nowk\\w*|uzywan\\w*|sprawn\\w*|dziala\\w*|sony|microsoft|oryginal\\w*|czarn\\w*|bial\\w*|szar\\w*|czerwon\\w*|niebiesk\\w*"
            + "|srebrn\\w*|zlot\\w*|zielon\\w*|rozow\\w*|kolor\\w*|komplet\\w*|zestaw\\w*|wersj\\w*|model|pal|edycj\\w*|limit\\w*|jak|w|x|s|gwarancj\\w*"
            + "|tanio|pilnie|polecam|sam|sama|samo|sztuk\\w*|szt|black|white|the|wysylk\\w*|generacj\\w*|pl|polsk\\w*|cyfrow\\w*|digital|bez|uszkodz\\w*"
            + "|niekompletn\\w*|malo|czyszcz\\w*|serwis\\w*|po|przeglad\\w*|swiat\\w*|prezent\\w*|video|domow\\w*|przenosn\\w*|stacjonarn\\w*"
            + "|mega|[a-z]\\d{3,}|retro|gaming\\w*|firmy|marki|odnowion\\w*|a|b|c|d");
    private static final Pattern JOIN = Pattern.compile("\\+|z|ze|i|oraz|plus|and|with");
    private static final Pattern NAMES = Pattern.compile("ps[1-5]|psp|psvita|vita|playstation|xbox|x360|nintendo|wii|wiiu|gamecube|gameboy|dreamcast");

    private Consoles() { }

    static boolean isConsole(String title) {
        List<String> t = words(title);
        if (find(t, SERVICE) >= 0) return false;
        int item = find(t, ITEM), console = head(t), platform = find(t, PLATFORM);
        if (platform >= 0) {
            // "NIOH 2 konsola PS4" i "Hitman 2 PS4": obca nazwa przed konsola to tytul gry.
            int first = console >= 0 ? Math.min(console, platform) : platform;
            for (int i = 0; i < first; i++) {
                boolean joined = i + 1 < t.size() && is(t, i, JOIN);
                if (!joined && !is(t, i, NEUTRAL) && !(console == first && is(t, i, ITEM))) return false;
            }
        }
        if (console >= 0) {
            // "Konsola PS4 + pad", "PS4 z padem, konsola", "pad i konsola"; ale nie "Kabel konsola PS4".
            return item < 0 || item > console || platform >= 0 && platform < item || is(t, console - 1, JOIN);
        }
        if (find(t, ONLINE) >= 0) return false;
        if (platform < 0) return item < 0;

        int i = platform + 1;
        boolean sure = false, strange = false;
        for (; i < t.size() && (is(t, i, MODEL) || is(t, i, PLATFORM)); i++) sure |= is(t, i, SURE);
        for (int k = i; k < t.size(); k++) {
            if (is(t, k, CAPACITY)) return true;
            if (is(t, k, JOIN)) {
                if (k + 1 < t.size() && (is(t, k + 1, MODEL) || is(t, k + 1, PLATFORM))) continue; // "PS4 Slim i Fat, czesci"
                return sure || !strange;
            }
            // "PS4 Slim 2 pady" tak, "PS4 Slim zasilacz" nie
            if (is(t, k, ITEM)) return sure && !strange && k > i && t.get(k - 1).matches("\\d");
            if (is(t, k, SURE)) sure = true;
            else if (!is(t, k, NEUTRAL) && !is(t, k, MODEL) && !is(t, k, PLATFORM)) strange = true;
        }
        return sure || !strange; // "PS4 God of War" odpada
    }

    /** Czy tytul mowi najpierw o tej konsoli, o ktora pytamy: "PS3 Slim, zamiana na PS4" to nie jest PS4. */
    static boolean sameModel(String title, String asked) {
        List<String> t = words(title), a = words(asked);
        int wanted = find(a, EXACT);
        if (wanted < 0) return true;
        int first = find(t, EXACT);
        return first >= 0 && t.get(first).equals(a.get(wanted));
    }

    /** Czy ktos wpisal sama nazwe konsoli, na przyklad "Playstation 4" albo "xbox one s 1tb". */
    static boolean isName(String text) {
        List<String> t = words(text);
        if (find(t, NAMES) < 0) return false;
        for (int i = 0; i < t.size(); i++) {
            if (!is(t, i, NAMES) && !is(t, i, PLATFORM) && !is(t, i, MODEL) && !is(t, i, SURE) && !is(t, i, NEUTRAL)
                    && !t.get(i).startsWith("konsol")) return false;
        }
        return true;
    }

    /** Czy ktos szuka gry lub akcesorium: "pad ps4". */
    static boolean asksForItem(String text) {
        List<String> t = words(text);
        return find(t, ITEM) >= 0 || find(t, ONLINE) >= 0;
    }

    /**
     * Dzial Allegro Lokalnie z ta konsola albo "". Za kreska slowo do wpisania, gdy w dziale sa tez gry i akcesoria;
     * bez kreski sa w nim same konsole.
     */
    static String section(String text) {
        List<String> t = words(text);
        int i = find(t, EXACT);
        if (i < 0) return "";
        String all = "/konsole-i-automaty/", next = i + 1 < t.size() ? t.get(i + 1) : "";
        switch (t.get(i)) {
            case "ps5": return "/sony-playstation-5-ps5/konsole-315569";
            case "ps4": return "/sony-playstation-4-ps4/konsole-147130";
            case "ps3": return all + "sony-playstation-3-ps3-122284|konsola";
            case "ps2": return all + "sony-playstation-2-ps2-122275|konsola";
            case "ps1": return all + "sony-playstation-psx-122292|konsola";
            case "psp": return all + "sony-psp-122301|konsola";
            case "psvita": return all + "sony-ps-vita-122300|konsola";
            case "x360": return all + "microsoft-xbox-360-122243|konsola";
            case "xbox":
                if (next.equals("one")) return "/microsoft-xbox-one/konsole-147136";
                if (next.equals("series")) return "/microsoft-xbox-series-x-s/konsole-318804";
                return next.equals("360") ? all + "microsoft-xbox-360-122243|konsola" : "";
            case "switch": return next.equals("2") ? all + "nintendo-switch-2-324318|konsola" : "/nintendo-switch/konsole-256863";
            case "wiiu": return all + "nintendo-wii-u-125422|konsola";
            case "wii": return all + (next.equals("u") ? "nintendo-wii-u-125422" : "nintendo-wii-122267") + "|konsola";
            case "2ds": case "3ds": return all + "nintendo-3ds-i-2ds-122255|konsola";
            case "gamecube": return all + "nintendo-gamecube-122261|konsola";
            case "dreamcast": return all + "sega-dreamcast-122273|konsola";
            case "n64": return all + "nintendo-64-122256|konsola";
            default: return "";
        }
    }

    /** To, co zostaje z nazwy po wybraniu dzialu: "PS4 Slim 1TB" -> "slim 1tb". */
    static String extra(String text) {
        StringBuilder s = new StringBuilder();
        for (String w : words(text)) if (SURE.matcher(w).matches()) s.append(s.length() == 0 ? "" : " ").append(w);
        return s.toString();
    }

    /** Miejsce slowa "konsola"; "na konsole", "do konsoli" sie nie licza. */
    private static int head(List<String> t) {
        for (int i = 0; i < t.size(); i++) {
            String w = t.get(i);
            if (!w.matches("(k|c)on[sz]ol\\w*") || w.equals("konsoli")) continue;
            if (i > 0 && t.get(i - 1).matches("na|do|dla|od|pod|w|for|pour|fur|pentru|pro")) continue;
            if (i + 2 < t.size() && t.get(i + 1).matches("na|do|dla|for|pentru|pro") && is(t, i + 2, PLATFORM)) continue; // "konsola do PS4"
            return i;
        }
        return -1;
    }

    private static boolean is(List<String> t, int i, Pattern p) {
        return p.matcher(t.get(i)).matches();
    }

    private static int find(List<String> t, Pattern p) {
        for (int i = 0; i < t.size(); i++) if (is(t, i, p)) return i;
        return -1;
    }

    private static List<String> words(String s) {
        String n = Query.norm(s).replaceAll("\\bx[\\s-]box", "xbox").replaceAll("game\\s?boy", "gameboy").replaceAll("game\\s?cube", "gamecube")
                .replaceAll("game\\s?pass", "gamepass").replaceAll("mega\\s?drive", "megadrive").replaceAll("ps\\s?vita", "psvita")
                .replaceAll("joy[\\s-]?con", "joycon").replaceAll("steam\\s?deck", "steamdeck").replaceAll("\\bwi[\\s-]fi\\b", "wifi")
                .replaceAll("(ps|playstation)[\\s-]?(plus|store|network)", "psn").replaceAll("(ps[1-5])(?=\\p{L})", "$1 ");
        List<String> out = new ArrayList<>();
        Matcher m = Pattern.compile("[\\p{L}\\p{N}]+|\\+").matcher(n);
        while (m.find()) out.add(m.group());
        return out;
    }
}
