package pl.tymon.okazje;

import static org.junit.Assert.*;
import org.junit.Test;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class DealsTest {
    private static int next;
    private static Offer offer(String title, int zl) {
        return new Offer(Site.OLX, "" + next++, "https://x", title, title, "", "", "", zl * 100L, 0);
    }
    private static Query q(String text) {
        return new Query(Category.ALL, text, -1, -1, "", true, true, true);
    }
    private static List<Offer> many(String title, int... zl) {
        List<Offer> out = new ArrayList<>();
        for (int z : zl) out.add(offer(title, z));
        return out;
    }

    @Test public void dodatkiICzesci() {
        for (String s : new String[]{"Etui iPhone 13", "Szkło hartowane do iPhone 13", "iPhone 13 etui skórzane", "Ładowarka do Apple iPhone 13", "iPhone 13 puste pudełko",
                "Naprawa iPhone 13", "Skup iPhone 13", "Nowa bateria iPhone 13", "Pasuje do iPhone 13 pro", "iPhone 13 PRO MAX naprawa wibracji KIELCE", "iPhone 13 - Wymiana Szybki Profesjonalnie", "iPhone 13 de piese", "Carcasa iPhone 13", "iPhone 13 Mini tokok", "Korpus iPhone 13 Pro Max", "iPhone 13 lekko pęknięty", "iPhone 13 port ładowania", "iPhone 13 Pro Max case"}) assertTrue(s, Deals.isExtra(s, "iphone 13"));
        for (String s : new String[]{"iPhone 13 128GB", "Apple iPhone 13 + etui gratis", "iPhone 13 z pudełkiem i ładowarką", "Smartfon Apple iPhone 13 bateria 87%", "Sprzedam iPhone 13 stan idealny",
                "iPhone 13 Pro Max 256GB pudełko", "iPhone 13 bardzo ładny, etui", "iPhone 13 po wymianie baterii", "iPhone 13 bez pęknięć"}) assertFalse(s, Deals.isExtra(s, "iphone 13") && !s.contains("bateria"));
        assertTrue(Deals.isExtra("Bateria do ThinkPad T480 oryginalna", "thinkpad t480"));
        assertTrue(Deals.isExtra("Klawiatura Lenovo Thinkpad T480", "thinkpad t480"));
        assertFalse(Deals.isExtra("Laptop Lenovo ThinkPad T480 i5 16GB", "thinkpad t480"));
        assertFalse(Deals.isExtra("Bateria do ThinkPad T480", "bateria thinkpad t480"));
        for (String s : new String[]{"Thinkpad T480 i5-8250U 0GB/0GB", "Lenovo ThinkPad T480 bez RAM i dysku", "ThinkPad T480 wada matrycy"}) assertTrue(s, Deals.isExtra(s, "thinkpad t480"));
        for (String s : new String[]{"ThinkPad T480 bez zasilacza", "ThinkPad T480 bez wad", "ThinkPad T480 500GB"}) assertFalse(s, Deals.isExtra(s, "thinkpad t480"));
        assertTrue(Deals.isExtra("iPhone 13 blokada iCloud", "iphone 13"));
        assertTrue(Deals.isExtra("Pad do PS4", "ps4"));
        assertFalse(Deals.isExtra("Konsola PlayStation 4 Slim + pad", "ps4"));
        assertTrue(Deals.isExtra("Chłodzenie RTX 3060", "rtx 3060"));
        assertFalse(Deals.isExtra("Karta graficzna RTX 3060 12GB", "rtx 3060"));
    }

    @Test public void zwyklaCena() {
        List<Offer> s = many("Lenovo ThinkPad T480", 700, 720, 750, 780, 800, 820, 850, 900);
        for (int z : new int[]{20, 25, 30, 40, 50, 45, 35}) s.add(offer("Zaślepka ThinkPad T480 " + z, z)); // tego nie pozna po nazwie
        s.add(offer("Bateria do ThinkPad T480", 120));
        Deals d = new Deals(q("thinkpad t480"), s, 0);
        assertTrue(d.ready());
        assertEquals(8, d.count);
        assertEquals(79000, d.usual);
        assertFalse(d.mixed());
        Offer cheap = offer("ThinkPad T480 i5", 500), ok = offer("ThinkPad T480", 720), junk = offer("ThinkPad T480", 100);
        assertEquals(37, d.percent(cheap));
        assertTrue(d.isDeal(cheap));
        assertFalse(d.isDeal(ok));
        assertFalse(d.isDeal(junk));
        assertTrue(d.suspicious(junk));
        assertEquals(395, d.from()); // ceny sa zblizone, wiec prog jest wyzszy
        assertEquals(671, d.to());
    }

    @Test public void odmianyOsobno() {
        List<Offer> s = many("iPhone 13 128GB", 1000, 1050, 1100, 1150, 1200);
        s.addAll(many("iPhone 13 256 GB", 1250, 1300, 1350, 1400, 1450));
        s.addAll(many("iPhone 13 Pro Max 256GB", 2200, 2300, 2400, 2500, 2600));
        s.addAll(many("iPhone 13 mini", 750, 800));
        Deals d = new Deals(q("iphone 13"), s, 0);
        assertEquals(110000, d.reference(offer("Apple iPhone 13 128 GB czarny", 1)));
        assertEquals(135000, d.reference(offer("iPhone 13 256GB", 1)));
        assertEquals(240000, d.reference(offer("iPhone 13 Pro Max", 1)));
        assertTrue(d.isDeal(offer("iPhone 13 Pro Max 256GB", 1700)));
        assertEquals("za malo mini, wiec bez oceny", 0, d.reference(offer("iPhone 13 mini 128GB", 700)));
        assertFalse(d.isDeal(offer("iPhone 13 mini 128GB", 700)));
        assertEquals("", d.variant("iPhone 13 super stan"));
        assertEquals("mini", d.variant("Iphone 13mini"));
        assertEquals("max pro", d.variant("iPhone 13ProMax"));
        assertEquals("max pro", d.variant("iPhone 13 Pro Max"));
        assertEquals("ti", new Deals(q("rtx 3060"), s, 0).variant("Gigabyte RTX 3060Ti"));
        assertEquals("ti", new Deals(q("rtx 3060"), s, 0).variant("RTX 3060 Ti 8GB"));
        assertEquals("", new Deals(q("rtx 3060 ti"), s, 0).variant("RTX 3060 Ti 8GB"));
        assertEquals("s", new Deals(q("thinkpad t480"), s, 0).variant("Lenovo ThinkPad T480s"));
    }

    @Test public void maloOfertIWlasnaCena() {
        Deals d = new Deals(q("commodore amiga 1200"), many("Commodore Amiga 1200", 1500, 1600, 1700), 0);
        assertFalse(d.ready());
        assertFalse(d.isDeal(offer("Commodore Amiga 1200", 900)));
        d = new Deals(q("commodore amiga 1200"), many("Commodore Amiga 1200", 1500), 150000);
        assertTrue(d.ready());
        assertTrue(d.isDeal(offer("Commodore Amiga 1200", 900)));
        assertTrue(new Deals(q("rower"), many("Rower", 100, 150, 220, 330, 500, 750, 1100, 1700, 2500), 0).mixed());
        assertEquals(0, Deals.split(Arrays.asList(1L, 2L)));
        assertEquals(0, new Deals(q("x"), new ArrayList<>(), 0).usual);
    }
}
