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
    private static final Pattern MODEL = Pattern.compile("one|series|360|original|classic|mini|u|x|s|lite|oled|color|advance|sp|ds|xl|2|64|128"
            + "|deck|boy|cube|drive|mega|super|entertainment|system|slim|pro|fat|phat|sony|microsoft|portable|digital");
    /** Slowa, ktorych nikt nie dopisuje do nazwy gry. */
    private static final Pattern SURE = Pattern.compile("slim|pro|fat|phat|lite|oled|\\d+(gb|tb)|gb|tb|cuh\\w*|cfi\\w*|cech\\w*|scph\\w*"
            + "|goldhen|hen|jailbreak\\w*|cfw|rgh|jtag|przerobion\\w*|okablowan\\w*|firmware|soft\\w*");
    private static final Pattern ITEM = Pattern.compile("gra|gry|gre|gier|game|games|jeu|jeux|spiel|spiele|juego|juegos|gioco|giochi|hra|hry"
            + "|pad|pady|pada|padow|kontroler\\w*|controller\\w*|manette\\w*|dualshock\\w*|dualsense\\w*|joycon\\w*|joy|joystick\\w*|dzojstik\\w*"
            + "|kierownic\\w*|zasilacz\\w*|ladowark\\w*|stacja|stacj\\w+|kabel|kable|przewod\\w*|obudow\\w*|pokrow\\w*|etui|case|futeral\\w*"
            + "|torba|torb\\w+|naklejk\\w*|skorka|skin\\w*|dysk\\w*|hdd|ssd|naped\\w*|laser\\w*|plyta|plyty|plyt|wentylator\\w*|chlodzeni\\w*"
            + "|kamer\\w*|sluchawk\\w*|headset\\w*|pudelk\\w*|pudlo|karton\\w*|opakowani\\w*|stojak\\w*|podstawk\\w*|uchwyt\\w*|instrukcj\\w*"
            + "|pilot\\w*|adapter\\w*|przejsciowk\\w*|karta|karty|kart|pamiec|memory|folia|szklo|szkielko|nakladk\\w*|grip\\w*|galk\\w*"
            + "|przycisk\\w*|tasm\\w*|modul\\w*|czesc|czesci|figurk\\w*|koszulk\\w*|kubek|plakat\\w*|ksiazk\\w*|czasopism\\w*|move|vr|gogle"
            + "|mikrofon\\w*|klawiatur\\w*|myszk\\w*|mata|gitara|kinect|amiibo|cartridge\\w*|kartridz\\w*|kontrolk\\w*|antena|sensor\\w*|listwa"
            + "|srub\\w*|zlacz\\w*|gniazd\\w*|brelok\\w*|dodat\\w*|akcesori\\w*");
    private static final Pattern ONLINE = Pattern.compile("psn|konto|konta|voucher\\w*|subskrypcj\\w*|steelbook\\w*|dlc|klucz|kod|kody|gamepass|doladowan\\w*");
    private static final Pattern NEUTRAL = Pattern.compile("\\d+|sprzeda\\w*|okazj\\w*|super|stan|stanie|bdb|db|idealn\\w*|bardzo|dobr\\w*|ladn\\w*"
            + "|now[aye]|nowk\\w*|uzywan\\w*|sprawn\\w*|dziala\\w*|sony|microsoft|oryginal\\w*|czarn\\w*|bial\\w*|szar\\w*|czerwon\\w*|niebiesk\\w*"
            + "|srebrn\\w*|zlot\\w*|zielon\\w*|rozow\\w*|kolor\\w*|komplet\\w*|zestaw\\w*|wersj\\w*|model|pal|edycj\\w*|limit\\w*|jak|w|x|s|gwarancj\\w*"
            + "|tanio|pilnie|polecam|sam|sama|samo|sztuk\\w*|szt|black|white|the|wysylk\\w*|generacj\\w*|pl|polsk\\w*|cyfrow\\w*|digital|bez|uszkodz\\w*"
            + "|niekompletn\\w*|malo|czyszcz\\w*|serwis\\w*|po|przeglad\\w*|swiat\\w*|prezent\\w*|video|domow\\w*|przenosn\\w*|stacjonarn\\w*"
            + "|retro|gaming\\w*|firmy|marki|odnowion\\w*|a|b|c|d");
    private static final Pattern JOIN = Pattern.compile("\\+|z|ze|i|oraz|plus|and|with");
    private static final Pattern NAMES = Pattern.compile("ps[1-5]|psp|psvita|vita|playstation|xbox|x360|nintendo|wii|wiiu|gamecube|gameboy|dreamcast");

    private Consoles() { }

    static boolean isConsole(String title) {
        List<String> t = words(title);
        int item = find(t, ITEM), console = head(t), platform = find(t, PLATFORM);
        if (console >= 0) {
            // "Konsola PS4 + pad", "PS4 z padem, konsola", "pad i konsola"; ale nie "Kabel konsola PS4".
            return item < 0 || item > console || platform >= 0 && platform < item || JOIN.matcher(t.get(console - 1)).matches();
        }
        if (find(t, ONLINE) >= 0) return false;
        if (platform < 0) return item < 0;
        for (int i = 0; i < platform; i++) if (!NEUTRAL.matcher(t.get(i)).matches()) return false;

        int i = platform + 1;
        boolean sure = false;
        for (; i < t.size() && (is(t, i, MODEL) || is(t, i, PLATFORM)); i++) sure |= is(t, i, SURE);
        for (int k = i; k < t.size(); k++) {
            if (is(t, k, JOIN) || is(t, k, SURE)) return true;
            if (is(t, k, ITEM)) return sure && k > i; // "PS4 Slim 2 pady" tak, "PS4 Slim zasilacz" nie
            if (!is(t, k, NEUTRAL)) {
                if (sure) return true;
                for (int m = k; m < t.size(); m++) if (is(t, m, SURE)) return true;
                return false; // "PS4 God of War"
            }
        }
        return true;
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

    /** Miejsce slowa "konsola"; "na konsole", "do konsoli" sie nie licza. */
    private static int head(List<String> t) {
        for (int i = 0; i < t.size(); i++) {
            String w = t.get(i);
            if (!w.startsWith("konsol") && !w.matches("consol[ae]s?") || w.equals("konsoli")) continue;
            if (i > 0 && t.get(i - 1).matches("na|do|dla|od|pod|w|for|pour|fur")) continue;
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
        String n = Query.norm(s).replaceAll("game\\s?boy", "gameboy").replaceAll("game\\s?cube", "gamecube")
                .replaceAll("game\\s?pass", "gamepass").replaceAll("mega\\s?drive", "megadrive").replaceAll("ps\\s?vita", "psvita")
                .replaceAll("joy[\\s-]?con", "joycon").replaceAll("steam\\s?deck", "steamdeck")
                .replaceAll("(ps|playstation)[\\s-]?(plus|store|network)", "psn").replaceAll("(ps[1-5])(?=\\p{L})", "$1 ");
        List<String> out = new ArrayList<>();
        Matcher m = Pattern.compile("[\\p{L}\\p{N}]+|\\+").matcher(n);
        while (m.find()) out.add(m.group());
        return out;
    }
}
