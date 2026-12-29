package pl.tymon.okazje;

/** Kategorie wspolne dla trzech serwisow: adres dzialu na OLX i Allegro Lokalnie oraz numery dzialow Vinted. */
enum Category {
    ALL("Wszystkie kategorie", "oferty", "", ""),
    ELECTRONICS("Elektronika", "elektronika", "/elektronika", "", 2994),
    PHONES("Telefony", "elektronika/telefony/smartfony-telefony-komorkowe",
            "/telefony-i-akcesoria/smartfony-i-telefony-komorkowe-165", "", 3661),
    COMPUTERS("Komputery", "elektronika/komputery", "/elektronika/komputery-2", "komputer", 2994),
    LAPTOPS("Laptopy", "elektronika/komputery/laptopy", "/komputery/laptopy-491", "laptop", 2994),
    PARTS("Podzespoły komputerowe", "elektronika/komputery/podzespoly-i-czesci",
            "/komputery/podzespoly-komputerowe-4226", null, 2994),
    GAMES("Gry i konsole", "elektronika/gry-konsole", "/elektronika/konsole-i-automaty-122233", "", 3002),
    PHOTO("Fotografia", "elektronika/fotografia", "/elektronika/fotografia-8845", "aparat", 2994),
    FASHION("Moda", "moda", "/moda", "", 1904, 5),
    KIDS("Dla dzieci", "dla-dzieci", "/dziecko", "", 1193),
    HOME("Dom i ogród", "dom-ogrod", "/dom-i-ogrod", "", 1918),
    CARS("Motoryzacja", "motoryzacja", "/motoryzacja", null),
    SPORT("Sport", "sport-hobby", "/sport-i-turystyka", "", 4332),
    MEDIA("Książki, muzyka, filmy", "muzyka-edukacja", "/kultura-i-rozrywka", "", 2309),
    COLLECTING("Kolekcje i antyki", "antyki-i-kolekcje", "/kolekcje-i-sztuka", "", 4824);

    final String label, olx, lokalnie;
    /**
     * Co wpisac na Vinted, gdy szukamy sama kategoria: "" = nic, dzial pasuje dokladnie;
     * slowo = zaweza szerszy dzial; null = bez nazwy przedmiotu nie ma sensu szukac.
     */
    final String vintedWord;
    final int[] vinted;

    Category(String label, String olx, String lokalnie, String vintedWord, int... vinted) {
        this.label = label;
        this.olx = olx;
        this.lokalnie = lokalnie;
        this.vintedWord = vintedWord;
        this.vinted = vinted;
    }

    static Category of(String name) {
        for (Category c : values()) if (c.name().equals(name)) return c;
        return ALL;
    }
}
