package pl.tymon.okazje;

import static org.junit.Assert.*;
import org.junit.Test;

public class ConsolesTest {
    @Test public void konsole() {
        for (String t : new String[]{"PS4", "Sprzedam PS4 500 GB", "Konsola PlayStation 4 // PS4 Slim // Pełne SPA // Rok Gwarancji!",
                "Sony PlayStation 4 czarna", "PS4 Slim 1TB + 2 pady + 5 gier", "PlayStation 4 z grami", "X box 360 + pad",
                "Konsola PS4 z grami God of War", "Nintendo Switch Lite", "Xbox One S 1TB", "Xbox 360 + kinect", "Nowa konsola Xbox Series S",
                "Nintendo Wii RVL-001 - Kompatybilna z Gamecube - Sama konsola", "Commodore 64 z grami",
                "Pad i konsola PS4", "PS4 500GB 2 pady", "PS4 CUH-1216A", "Konsola Nintendo Switch Lite Koralowy + gra Kart",
                "Konsola do gier Forever", "PlayStation 4 komplet z okablowaniem", "PS4 slim jak nowa", "Sony PS4 + gry", "Console PS4 1 TB",
                "Ps4 konzol", "Ps4 konsol 2020 modell", "PS4 Slim 2 pady", "G019 Konsola Sony PlayStation 3 Fat", "Konsola Xbox One (Model 1540)",
                "Consola ps4 + fifa 15 + grip", "Xbox 360 stan bardzo dobry", "Konsola ps2 zestaw"})
            assertTrue(t, Consoles.isConsole(t));
    }

    @Test public void gryIAkcesoria() {
        for (String t : new String[]{"FIFA 19 PS4", "Gra God of War PS4", "God of War PlayStation 4", "PS4 God of War", "Pad PS4", "Kontroler DualShock 4 PS4 V2",
                "NBA 2K27 Standard Edition KONTO PS5 | FULL ACCESS", "8 gier PS4 (Uncharted 4, Assassin's Creed, GT Sport, CoD)", "Zasilacz PS4 Slim",
                "PS4 Slim zasilacz", "Gra na konsolę PS4", "Etui do konsoli PS4", "Kabel HDMI konsola PS4", "Zestaw gier PS4", "Stacja ładująca do padów PS4",
                "doladowanie do playstation 200 zl, sprzedam za 100", "The Last of Us Part II PS4", "Wiedźmin 3 Dziki Gon PlayStation 4", "Gry PS4",
                "Minecraft Xbox One", "PlayStation Plus 12 miesięcy", "Kinect Xbox 360", "PS4 gry", "Mario Kart 8 Nintendo Switch", "PS4/PS5 Gran Turismo 7",
                "NIOH 2 KONSOLA PS4 PS5", "2 Ps4 Phat WI FI antenas", "PS4 pro sticker", "PS4 Jailbreak GoldHen firmware 9.00-11.00", "Hitman 2 ps4 konsola", "Ps 4 Phat shell only", "Playstation 4 slim napajalnik", "Ps4 fat power supply",
                "Sony PS4 Fat dangtelis Resident Evil Revelations faceplate", "PS4 Slim i Fat Djelovi plastike i limovi", "Ps 4 pro gőg",
                "PS4 FAT / Slim / Pro, PS3 FAT, SLIM, SUPER SLIM – Czyszcenie + Pasta", "Consola pentru PS4", "Gra KILZONE konsola PlayStation 4",
                "Zestaw Płynny Metal Thermal Grizzly PS5 / Pasta Termoprzewodząca PS4 Poznań Konsola Sony PlayStation 5",
                "Zasilacz N14-240P1A konsola PlayStation 4 PS4 CUH-1116", "DOOM GRA KONSOLA PS4 PS5", "PS4 Slim nowy zasilacz"})
            assertFalse(t, Consoles.isConsole(t));
    }

    @Test public void tenSamModel() {
        assertTrue(Consoles.sameModel("Konsola PlayStation 4 Slim, zamiana na PS5", "ps4"));
        assertTrue(Consoles.sameModel("Konsola Nintendo Switch Lite", "nintendo switch"));
        assertTrue(Consoles.sameModel("Commodore 64", "commodore"));
        for (String t : new String[]{"Ps3 PlayStation 3 Slim Gwarancja Zamiana ps4 ps3 Xbox", "Xbox 360 Slim Zamiana ps3 ps4", "Konsola PS3 slim spa gry Ps4", "Need for speed heat"})
            assertFalse(t, Consoles.sameModel(t, "Playstation 4"));
    }

    @Test public void nazwa() {
        for (String t : new String[]{"Playstation 4", "ps4", "xbox one s 1tb", "konsola ps5", "nintendo switch", "PS4 Slim"}) assertTrue(t, Consoles.isName(t));
        for (String t : new String[]{"thinkpad t480", "pad ps4", "god of war ps4", "switch", "fifa 19", "gry ps4"}) assertFalse(t, Consoles.isName(t));
    }

    /** Udaje serwis, ktory ma wiele ofert, ale pokazuje najwyzej kilka stron. */
    private static int read(int[] prices, int from, int size, int cap, int limit) {
        java.util.Set<Integer> got = new java.util.HashSet<>();
        Pages p = new Pages("x", from, -1);
        for (int n = 0; !p.end; n++) {
            assertTrue("za duzo stron: " + n, n < limit);
            java.util.List<String> ids = new java.util.ArrayList<>();
            java.util.List<Long> zl = new java.util.ArrayList<>();
            int skip = (p.page - 1) * size;
            for (int i = 0; i < prices.length && ids.size() < size && p.page <= cap; i++) {
                if (prices[i] < p.from || skip-- > 0) continue;
                ids.add("" + i);
                zl.add(prices[i] * 100L);
                got.add(i);
            }
            p.turn(ids, zl, cap);
        }
        return got.size();
    }

    @Test public void calyZakresCen() {
        int[] many = new int[900], same = new int[300], few = new int[25];
        for (int i = 0; i < many.length; i++) many[i] = 50 + i * 200 / many.length;
        java.util.Arrays.fill(same, 100);
        for (int i = 0; i < few.length; i++) few[i] = 50 + i;
        assertEquals(900, read(many, 50, 10, 24, 200)); // serwis pokazuje tylko 240 na raz
        assertEquals(25, read(few, 50, 10, 24, 5));
        assertEquals(240, read(same, 50, 10, 24, 60)); // wiecej w tej samej cenie sie nie da, ale sie nie zapetla
        Pages p = new Pages("x", 50, 100); // 24 strony, a cena dojechala do konca zakresu
        for (int n = 0; n < 24; n++) p.turn(java.util.Arrays.asList("" + n), java.util.Arrays.asList(10000L), 24);
        assertTrue(p.end);
        assertEquals(0, read(new int[0], -1, 10, 24, 3));
    }

    @Test public void sameLicytacjeNieKoncza() {
        Pages p = new Pages("x", 50, -1);
        java.util.List<Long> none = new java.util.ArrayList<>();
        p.turn(java.util.Arrays.asList("a", "b"), none, 50);
        p.turn(java.util.Arrays.asList("c", "d"), none, 50);
        assertFalse(p.end);
        assertEquals(3, p.page);
        p.turn(java.util.Arrays.asList("c", "d"), none, 50);
        assertTrue(p.end);
    }
}
