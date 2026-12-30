package pl.tymon.okazje;

import static org.junit.Assert.*;
import org.junit.Test;

public class QueryTest {
    private static Offer offer(String title, String cond, long price) {
        return new Offer(Site.OLX, "1", "https://x", title, title, "", cond, "", price, 0);
    }
    private static Query q(String text, int from, int to, String skip) {
        return new Query(Category.ALL, text, from, to, skip, true, true, true);
    }

    @Test public void slowaICena() {
        Query q = q("ThinkPad T480", 300, 900, "bateria, klawiatura");
        assertTrue(q.accepts(offer("Laptop Lenovo THINKPAD T480s i5", "Używane", 50000)));
        assertFalse(q.accepts(offer("Laptop Lenovo ThinkPad T490", "", 50000)));
        assertFalse(q.accepts(offer("Baterie do ThinkPad T480", "", 50000)));
        assertFalse(q.accepts(offer("ThinkPad T480", "", 29999)));
        assertTrue(q.accepts(offer("ThinkPad T480", "", 90000)));
        assertFalse(q.accepts(offer("ThinkPad T480", "", 90001)));
    }

    @Test public void uszkodzone() {
        Query q = q("thinkpad", -1, -1, "");
        assertFalse(q.accepts(offer("ThinkPad", "Uszkodzone", 100)));
        assertFalse(q.accepts(offer("ThinkPad na części", "", 100)));
        assertTrue(q.accepts(offer("ThinkPad bez uszkodzeń", "", 100)));
        assertTrue(q.accepts(offer("ThinkPad nieuszkodzony", "", 100)));
        assertTrue(new Query(Category.ALL, "thinkpad", -1, -1, "", true, false, true).accepts(offer("ThinkPad", "Uszkodzone", 100)));
    }

    @Test public void polskieKoncowki() {
        assertTrue(q("słuchawki sony", -1, -1, "").accepts(offer("Para sluchawek SONY", "", 100)));
        assertFalse(q("sony", -1, -1, "").accepts(offer("Sony za darmo", "", 0)));
    }

    @Test public void playstation() {
        for (String text : new String[]{"Playstation 4", "PS4", "ps 4"}) {
            Query q = new Query(Category.CONSOLES, text, 50, 250, "", true, true, true);
            assertEquals(text, 2, q.variants().size());
            for (String t : new String[]{"PlayStation 4 Slim 500GB", "Sprzedam PS4", "Konsola Sony PS 4 + pad"}) assertTrue(text + ": " + t, q.accepts(offer(t, "", 20000)));
            for (String t : new String[]{"PlayStation 5 Slim", "PlayStation 3 z 14 grami", "FIFA 19 PS4"}) assertFalse(text + ": " + t, q.accepts(offer(t, "", 20000)));
        }
        assertEquals(java.util.Arrays.asList("Playstation 4", "PS4"), q("Playstation 4", -1, -1, "").variants());
        assertEquals(java.util.Arrays.asList("ps5 pro", "PlayStation 5 pro"), q("ps5 pro", -1, -1, "").variants());
        assertEquals(1, q("thinkpad t480", -1, -1, "").variants().size());
        assertTrue(q("playstation", -1, -1, "").accepts(offer("PS4 Pro", "", 100)));
        Query c = new Query(Category.CONSOLES, "Playstation 4", 50, 250, "", true, true, true);
        assertEquals(java.util.Arrays.asList("Playstation 4"), c.variants(Site.LOKALNIE));
        assertEquals("https://allegrolokalnie.pl/oferty/sony-playstation-4-ps4/konsole-147130?sort=price-asc&zrodlo=lokalnie&price_from=50&price_to=250",
                Site.LOKALNIE.url(c, 1, false));
        c = new Query(Category.CONSOLES, "xbox one s 1tb", -1, -1, "", true, true, true);
        assertTrue(Site.LOKALNIE.url(c, 1, false).contains("/oferty/microsoft-xbox-one/konsole-147136/q/1tb?"));
        c = new Query(Category.CONSOLES, "ps3 slim", -1, -1, "", true, true, true);
        assertTrue(Site.LOKALNIE.url(c, 1, false).contains("/oferty/konsole-i-automaty/sony-playstation-3-ps3-122284/q/slim%20konsola?"));
        c = new Query(Category.CONSOLES, "commodore", -1, -1, "", true, true, true);
        assertEquals(java.util.Arrays.asList("commodore konsola"), c.variants(Site.LOKALNIE));
        c = new Query(Category.CONSOLES, "Playstation 4", 50, 250, "", true, true, true);
        assertEquals(java.util.Arrays.asList("Playstation 4"), c.variants(Site.VINTED));
        assertEquals(java.util.Arrays.asList("Playstation 4", "PS4"), c.variants(Site.OLX));
        assertEquals(java.util.Arrays.asList("t480"), q("t480", -1, -1, "").variants(Site.LOKALNIE));
        assertTrue(c.hidesBroken(offer("Konsola PS4 slim. Czytaj opis", "Uszkodzone", 24500)));
        assertFalse(c.hidesBroken(offer("Gra PS4", "Uszkodzone", 24500)));
        assertFalse(c.hidesBroken(offer("Konsola PS4", "", 24500)));
        // Kto szuka pada w dziale "Konsole", ten go dostanie.
        assertTrue(new Query(Category.CONSOLES, "pad ps4", -1, -1, "", true, true, true).accepts(offer("Pad PS4", "", 100)));
    }

    @Test public void adresy() {
        Query q = q("  thinkpad  T480 ", 300, 600, "");
        assertEquals("https://www.olx.pl/oferty/q-thinkpad-T480/?courier=1&page=2&search%5Bfilter_float_price%3Afrom%5D=300"
                + "&search%5Bfilter_float_price%3Ato%5D=600&search%5Border%5D=filter_float_price%3Aasc", Site.OLX.url(q, 2, false));
        assertEquals("https://allegrolokalnie.pl/oferty/q/thinkpad%20T480?sort=price-asc&zrodlo=lokalnie&price_from=300&price_to=600",
                Site.LOKALNIE.url(q, 1, false));
        assertEquals("https://www.vinted.pl/catalog?search_text=thinkpad%20T480&order=price_low_to_high&currency=PLN&price_from=300&price_to=600",
                Site.VINTED.url(q, 1, false));
    }

    @Test public void kwoty() {
        assertEquals("1\u00a0234,05\u00a0zł", Offer.money(123405));
        assertEquals("200\u00a0zł", Offer.money(20000));
    }

    @Test public void adresyOdNajnowszych() {
        Query q = q("t480", -1, 600, "");
        assertTrue(Site.OLX.url(q, 1, true).endsWith("search%5Border%5D=created_at%3Adesc"));
        assertEquals("https://allegrolokalnie.pl/oferty/q/t480?sort=startingTime-desc&zrodlo=lokalnie&price_to=600", Site.LOKALNIE.url(q, 1, true));
        assertTrue(Site.VINTED.url(q, 1, true).contains("&order=newest_first&"));
    }

    @Test public void alertMowiTylkoONowych() throws Exception {
        Alert a = new Alert(7, q("t480", 300, 600, "bateria"), java.util.EnumSet.of(Site.OLX, Site.VINTED));
        Offer old = offer("T480", "", 40000);
        assertFalse(a.isNew(old)); // zastana przy pierwszym sprawdzeniu
        a.ready.add(Site.OLX);
        a = Alert.fromJson(new org.json.JSONObject(a.toJson().toString()));
        assertFalse(a.isNew(old));
        Offer fresh = new Offer(Site.OLX, "2", "https://x", "T480", "T480", "", "", "", 35000, 0);
        assertTrue(a.isNew(fresh));
        assertFalse(a.isNew(fresh));
        // Serwis bez spisu zastanych ofert milczy.
        assertFalse(a.isNew(new Offer(Site.VINTED, "3", "https://x", "T480", "T480", "", "", "", 35000, 0)));
        assertEquals("300–600 zł", a.price());
        assertEquals("bateria", a.query.skipText);
        assertEquals(2, a.sites.size());
    }

    @Test public void kategorie() throws Exception {
        Query q = new Query(Category.LAPTOPS, "", 300, 900, "", true, true, true);
        assertEquals("https://www.olx.pl/elektronika/komputery/laptopy/?courier=1&search%5Bfilter_float_price%3Afrom%5D=300"
                + "&search%5Bfilter_float_price%3Ato%5D=900&search%5Border%5D=filter_float_price%3Aasc", Site.OLX.url(q, 1, false));
        assertEquals("https://allegrolokalnie.pl/oferty/komputery/laptopy-491?sort=price-asc&zrodlo=lokalnie&price_from=300&price_to=900",
                Site.LOKALNIE.url(q, 1, false));
        assertEquals("https://www.vinted.pl/catalog?search_text=&catalog%5B%5D=3580&order=price_low_to_high&currency=PLN&price_from=300&price_to=900",
                Site.VINTED.url(q, 1, false));
        assertEquals("Laptopy", q.name());
        assertTrue(q.accepts(offer("Dell Latitude", "", 50000)));

        q = new Query(Category.FASHION, "kurtka zimowa", -1, -1, "", true, true, false);
        assertTrue(Site.OLX.url(q, 1, false).startsWith("https://www.olx.pl/moda/q-kurtka-zimowa/?search"));
        assertTrue(Site.LOKALNIE.url(q, 1, false).startsWith("https://allegrolokalnie.pl/oferty/moda/q/kurtka%20zimowa?"));
        assertTrue(Site.VINTED.url(q, 1, false).contains("search_text=kurtka%20zimowa&catalog%5B%5D=1904&catalog%5B%5D=5&"));
        assertEquals("kurtka zimowa (Moda)", q.name());

        assertFalse(Site.VINTED.supports(new Query(Category.CARS, "", -1, -1, "", true, true, true)));
        assertTrue(Site.VINTED.supports(new Query(Category.CARS, "felgi", -1, -1, "", true, true, true)));
    }

    @Test public void staryAlertBezKategorii() throws Exception {
        org.json.JSONObject o = new Alert(1, q("t480", -1, 600, ""), java.util.EnumSet.of(Site.OLX)).toJson();
        o.remove("category");
        assertEquals(Category.ALL, Alert.fromJson(o).query.category);
    }

    @Test public void podkategorie() {
        assertEquals(java.util.Arrays.asList(Category.GAMES_ONLY, Category.CONSOLES, Category.GAME_PADS), Category.under(Category.GAMES));
        assertEquals(8, Category.under(Category.PARTS).size());
        assertTrue(Category.under(null).contains(Category.PARTS));
        assertFalse(Category.under(null).contains(Category.RAM));
        java.util.Set<String> seen = new java.util.HashSet<>();
        for (Category c : Category.values()) assertTrue(c.name(), seen.add(c.olx + c.olxWord));
        Query q = new Query(Category.GPU, "rtx 3060", -1, 900, "", true, true, true);
        assertTrue(Site.OLX.url(q, 1, false).startsWith("https://www.olx.pl/elektronika/komputery/podzespoly-i-czesci/karty-graficzne/q-rtx-3060/?"));
        assertTrue(Site.LOKALNIE.url(q, 1, false).startsWith("https://allegrolokalnie.pl/oferty/podzespoly-komputerowe/karty-graficzne-260019/q/rtx%203060?"));
        assertTrue(Site.VINTED.url(q, 1, false).contains("catalog%5B%5D=3602"));

        for (Category c : Category.values()) {
            assertTrue(c.name(), c.parent == null || c.parent.parent == null); // tylko dwa poziomy
            assertTrue(c.name(), c == Category.ALL || c.lokalnie.startsWith("/") && !c.lokalnie.contains("|"));
            if (c.parent == null && c != Category.ALL) assertTrue(c.name(), Category.under(c).size() > 1);
        }
        // Bez osobnego dzialu na Allegro Lokalnie: podpowiedziane slowo, ale wpisana nazwa ma pierwszenstwo.
        q = new Query(Category.CONSOLES, "", -1, -1, "", true, true, true);
        assertTrue(Site.LOKALNIE.url(q, 1, false).contains("konsole-i-automaty-122233/q/konsola?"));
        q = new Query(Category.CONSOLES, "ps5", -1, -1, "", true, true, true);
        assertTrue(Site.LOKALNIE.url(q, 1, false).contains("/oferty/sony-playstation-5-ps5/konsole-315569?sort"));
        assertTrue(q.accepts(new Offer(Site.LOKALNIE, "1", "https://x", "Konsola PS5", "Konsola PS5", "", "", "", 90000, 0)));
        assertFalse(q.accepts(new Offer(Site.LOKALNIE, "2", "https://x", "NBA 2K27 PS5", "NBA 2K27 PS5", "", "", "", 9000, 0)));
        assertTrue(q.accepts(new Offer(Site.VINTED, "3", "https://x", "PS5 Slim", "PS5 Slim", "", "", "", 90000, 0)));
        // Bez osobnego dzialu na Vinted: nazwa jest szukana w dziale nadrzednym.
        q = new Query(Category.TOOLS, "wkrętarka", -1, -1, "", true, true, true);
        assertTrue(Site.VINTED.supports(q));
        assertTrue(Site.VINTED.url(q, 1, false).contains("&catalog%5B%5D=1918&"));
        assertFalse(Site.VINTED.supports(new Query(Category.TOOLS, "", -1, -1, "", true, true, true)));
    }
}
