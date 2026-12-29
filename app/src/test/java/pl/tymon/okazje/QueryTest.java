package pl.tymon.okazje;

import static org.junit.Assert.*;
import org.junit.Test;

public class QueryTest {
    private static Offer offer(String title, String cond, long price) {
        return new Offer(Site.OLX, "1", "https://x", title, title, "", cond, "", price, 0);
    }
    private static Query q(String text, int from, int to, String skip) {
        return new Query(text, from, to, skip, true, true, true);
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
        assertTrue(new Query("thinkpad", -1, -1, "", true, false, true).accepts(offer("ThinkPad", "Uszkodzone", 100)));
    }

    @Test public void polskieKoncowki() {
        assertTrue(q("słuchawki sony", -1, -1, "").accepts(offer("Para sluchawek SONY", "", 100)));
        assertFalse(q("sony", -1, -1, "").accepts(offer("Sony za darmo", "", 0)));
    }

    @Test public void adresy() {
        Query q = q("  thinkpad  T480 ", 300, 600, "");
        assertEquals("https://www.olx.pl/oferty/q-thinkpad-T480/?courier=1&page=2&search%5Bfilter_float_price%3Afrom%5D=300"
                + "&search%5Bfilter_float_price%3Ato%5D=600&search%5Border%5D=filter_float_price%3Aasc", Site.OLX.url(q, 2));
        assertEquals("https://allegrolokalnie.pl/oferty/q/thinkpad%20T480?sort=price-asc&zrodlo=lokalnie&price_from=300&price_to=600",
                Site.LOKALNIE.url(q, 1));
        assertEquals("https://www.vinted.pl/catalog?search_text=thinkpad%20T480&order=price_low_to_high&currency=PLN&price_from=300&price_to=600",
                Site.VINTED.url(q, 1));
    }

    @Test public void kwoty() {
        assertEquals("1\u00a0234,05\u00a0zł", Offer.money(123405));
        assertEquals("200\u00a0zł", Offer.money(20000));
    }
}
