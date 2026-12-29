package pl.tymon.okazje;

import java.util.ArrayList;
import java.util.List;

/**
 * Kategorie wspolne dla trzech serwisow: adres dzialu na OLX i Allegro Lokalnie oraz numery dzialow Vinted.
 * Nazwy stalych sa zapisywane w alertach, wiec nie nalezy ich zmieniac.
 */
enum Category {
    ALL(null, "Wszystkie kategorie", "oferty", ""),
    ELECTRONICS(null, "Elektronika", "elektronika", "/elektronika", 2994),
    PHONES(null, "Telefony", "elektronika/telefony/smartfony-telefony-komorkowe",
            "/telefony-i-akcesoria/smartfony-i-telefony-komorkowe-165", 3661),

    COMPUTERS(null, "Komputery", "elektronika/komputery", "/elektronika/komputery-2", 3564),
    LAPTOPS(COMPUTERS, "Laptopy", "elektronika/komputery/laptopy", "/komputery/laptopy-491", 3580),
    DESKTOPS(COMPUTERS, "Komputery stacjonarne", "elektronika/komputery/komputery-stacjonarne",
            "/komputery/komputery-stacjonarne-486", 3581),

    PARTS(null, "Podzespoły", "elektronika/komputery/podzespoly-i-czesci",
            "/komputery/podzespoly-komputerowe-4226", 3582),
    RAM(PARTS, "Pamięci RAM", "elektronika/komputery/podzespoly-i-czesci/pamieci-ram",
            "/podzespoly-komputerowe/pamiec-ram-257226", 3603),
    GPU(PARTS, "Karty graficzne", "elektronika/komputery/podzespoly-i-czesci/karty-graficzne",
            "/podzespoly-komputerowe/karty-graficzne-260019", 3602),
    CPU(PARTS, "Procesory", "elektronika/komputery/podzespoly-i-czesci/procesory",
            "/podzespoly-komputerowe/procesory-257222", 3599),
    BOARDS(PARTS, "Płyty główne", "elektronika/komputery/podzespoly-i-czesci/plyty-glowne",
            "/podzespoly-komputerowe/plyty-glowne-4228", 3600),
    DRIVES(PARTS, "Dyski", "elektronika/komputery/podzespoly-i-czesci/dyski",
            "/komputery/dyski-i-pamieci-przenosne-4475", 3607),
    POWER(PARTS, "Zasilacze", "elektronika/komputery/podzespoly-i-czesci/zasilacze",
            "/podzespoly-komputerowe/zasilacze-259437", 3608),
    CASES(PARTS, "Obudowy", "elektronika/komputery/podzespoly-i-czesci/obudowy",
            "/podzespoly-komputerowe/obudowy-259436", 3598),
    COOLING(PARTS, "Chłodzenie", "elektronika/komputery/podzespoly-i-czesci/chlodzenie-do-komputerow",
            "/podzespoly-komputerowe/chlodzenie-i-tuning-260015", 3604),

    GAMES(null, "Gry i konsole", "elektronika/gry-konsole", "/elektronika/konsole-i-automaty-122233", 3002),
    GAMES_ONLY(GAMES, "Gry", "elektronika/gry-konsole/gry", "/gry/gry-na-konsole-82326", 3026),
    CONSOLES(GAMES, "Konsole", "elektronika/gry-konsole/konsole", "/elektronika/konsole-i-automaty-122233", 3025),

    PHOTO(null, "Fotografia", "elektronika/fotografia", "/elektronika/fotografia-8845", 3054),
    FASHION(null, "Moda", "moda", "/moda", 1904, 5),
    KIDS(null, "Dla dzieci", "dla-dzieci", "/dziecko", 1193),
    HOME(null, "Dom i ogród", "dom-ogrod", "/dom-i-ogrod", 1918),
    CARS(null, "Motoryzacja", "motoryzacja", "/motoryzacja"),
    SPORT(null, "Sport", "sport-hobby", "/sport-i-turystyka", 4332),
    MEDIA(null, "Książki, muzyka, filmy", "muzyka-edukacja", "/kultura-i-rozrywka", 2309),
    COLLECTING(null, "Kolekcje i antyki", "antyki-i-kolekcje", "/kolekcje-i-sztuka", 4824);

    /** Kategoria nadrzedna albo null. */
    final Category parent;
    final String label, olx, lokalnie;
    /** Pusto = Vinted nie ma takiego dzialu i trzeba wpisac nazwe przedmiotu. */
    final int[] vinted;

    Category(Category parent, String label, String olx, String lokalnie, int... vinted) {
        this.parent = parent;
        this.label = label;
        this.olx = olx;
        this.lokalnie = lokalnie;
        this.vinted = vinted;
    }

    /** Podkategorie; dla parent == null glowne kategorie. */
    static List<Category> under(Category parent) {
        List<Category> out = new ArrayList<>();
        for (Category c : values()) if (c.parent == parent) out.add(c);
        return out;
    }

    static Category of(String name) {
        for (Category c : values()) if (c.name().equals(name)) return c;
        return ALL;
    }
}
