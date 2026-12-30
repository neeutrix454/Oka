package pl.tymon.okazje;

import java.util.ArrayList;
import java.util.List;

/**
 * Kategorie wspolne dla wszystkich serwisow: adres dzialu na OLX, dzial Allegro i Allegro Lokalnie oraz numery dzialow Vinted.
 * Nazwy stalych sa zapisywane w alertach, wiec nie nalezy ich zmieniac.
 */
enum Category {
    ALL(null, "Wszystkie kategorie", "oferty", ""),

    ELECTRONICS(null, "Elektronika i AGD", "elektronika", "/elektronika", 2994),
    TV(ELECTRONICS, "Telewizory", "elektronika/tv/telewizory", "/tv-i-video/telewizory-257732", 3568),
    AUDIO(ELECTRONICS, "Sprzęt audio", "elektronika/sprzet-audio", "/rtv-i-agd/sprzet-audio-dla-domu-11", 3566),
    HEADPHONES(ELECTRONICS, "Słuchawki", "elektronika/sprzet-audio/sluchawki", "/rtv-i-agd/sluchawki-66887"),
    PROJECTORS(ELECTRONICS, "Projektory", "elektronika/sprzet-video/projektory", "/rtv-i-agd/tv-i-video-717|projektor"),
    SMALL_AGD(ELECTRONICS, "AGD drobne", "elektronika/sprzet-agd/agd-drobne", "/rtv-i-agd/agd-drobne-67414"),
    BIG_AGD(ELECTRONICS, "AGD duże", "elektronika/sprzet-agd/agd-wolnostojace", "/rtv-i-agd/agd-wolnostojace-67413"),
    WATCHES(ELECTRONICS, "Smartwatche i opaski", "elektronika/smartwatche-i-opaski",
            "/smartwatche-i-akcesoria/smartwatche-257988"),

    PHONES_ALL(null, "Telefony", "elektronika/telefony", "/elektronika/telefony-i-akcesoria-4", 3565),
    PHONES(PHONES_ALL, "Smartfony", "elektronika/telefony/smartfony-telefony-komorkowe",
            "/telefony-i-akcesoria/smartfony-i-telefony-komorkowe-165", 3661),
    PHONE_PARTS(PHONES_ALL, "Akcesoria do telefonów", "elektronika/telefony/akcesoria",
            "/telefony-i-akcesoria/akcesoria-gsm-348"),

    COMPUTERS(null, "Komputery", "elektronika/komputery", "/elektronika/komputery-2", 3564),
    LAPTOPS(COMPUTERS, "Laptopy", "elektronika/komputery/laptopy", "/komputery/laptopy-491", 3580),
    DESKTOPS(COMPUTERS, "Komputery stacjonarne", "elektronika/komputery/komputery-stacjonarne",
            "/komputery/komputery-stacjonarne-486", 3581),
    MONITORS(COMPUTERS, "Monitory", "elektronika/komputery/monitory", "/komputery/monitory-komputerowe-260017"),
    TABLETS(COMPUTERS, "Tablety", "elektronika/komputery/tablety", "/tablety/urzadzenia-260660", 3567),
    PRINTERS(COMPUTERS, "Drukarki i skanery", "elektronika/komputery/drukarki-i-skanery",
            "/komputery/drukarki-i-skanery-4578"),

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

    // OLX ma na programy jeden dzial, wiec podkategorie dziela go slowem po kresce.
    SOFTWARE(null, "Oprogramowanie", "elektronika/komputery/oprogramowanie", "/komputery/oprogramowanie-68"),
    WINDOWS(SOFTWARE, "Windows i inne systemy", "elektronika/komputery/oprogramowanie|windows", "/oprogramowanie/systemy-operacyjne-258226"),
    OFFICE(SOFTWARE, "Office i programy biurowe", "elektronika/komputery/oprogramowanie|office", "/oprogramowanie/biuro-i-zarzadzanie-firma-69"),
    ANTIVIRUS(SOFTWARE, "Antywirusy i VPN", "elektronika/komputery/oprogramowanie|antywirus", "/oprogramowanie/antywirusy-i-bezpieczenstwo-258224"),
    GRAPHICS(SOFTWARE, "Grafika, wideo i muzyka", "elektronika/komputery/oprogramowanie|adobe", "/oprogramowanie/grafika-i-multimedia-258233"),

    GAMES(null, "Gry i konsole", "elektronika/gry-konsole", "/elektronika/konsole-i-automaty-122233", 3002),
    GAMES_ONLY(GAMES, "Gry", "elektronika/gry-konsole/gry", "/gry/gry-na-konsole-82326", 3026),
    CONSOLES(GAMES, "Konsole", "elektronika/gry-konsole/konsole", "/elektronika/konsole-i-automaty-122233|konsola", 3025),
    GAME_PADS(GAMES, "Pady i akcesoria", "elektronika/gry-konsole/akcesoria-gamingowe",
            "/elektronika/konsole-i-automaty-122233|pad", 3570),

    PHOTO(null, "Fotografia", "elektronika/fotografia", "/elektronika/fotografia-8845", 3054),
    CAMERAS(PHOTO, "Aparaty kompaktowe", "elektronika/fotografia/aparaty-kompaktowe", "/fotografia/aparaty-cyfrowe-110618", 3060),
    SLR(PHOTO, "Lustrzanki", "elektronika/fotografia/lustrzanki", "/fotografia/aparaty-cyfrowe-110618|lustrzanka"),
    MIRRORLESS(PHOTO, "Bezlusterkowce", "elektronika/fotografia/bezlusterkowce",
            "/fotografia/aparaty-cyfrowe-110618|bezlusterkowiec"),
    LENSES(PHOTO, "Obiektywy", "elektronika/fotografia/obiektywy", "/fotografia/obiektywy-258269", 3061),
    PHOTO_PARTS(PHOTO, "Akcesoria", "elektronika/fotografia/akcesoria-fotograficzne",
            "/fotografia/akcesoria-fotograficzne-8847"),

    FASHION(null, "Moda", "moda", "/moda", 1904, 5),
    WOMEN_CLOTHES(FASHION, "Ubrania damskie", "moda/ubrania-damskie", "/odziez-obuwie-dodatki/odziez-damska-76033", 4),
    MEN_CLOTHES(FASHION, "Ubrania męskie", "moda/ubrania-meskie", "/odziez-obuwie-dodatki/odziez-meska-1455", 2050),
    WOMEN_SHOES(FASHION, "Buty damskie", "moda/buty-damskie", "/obuwie/damskie-531", 16),
    MEN_SHOES(FASHION, "Buty męskie", "moda/buty-meskie", "/obuwie/meskie-532", 1231),
    BAGS(FASHION, "Torby i torebki", "moda/torby-i-torebki", "/odziez-obuwie-dodatki/bagaz-300537", 19),
    JEWELRY(FASHION, "Biżuteria", "moda/bizuteria", "/bizuteria-i-zegarki/bizuteria-damska-123422"),
    CLOCKS(FASHION, "Zegarki", "moda/zegarki", "/bizuteria-i-zegarki/zegarki-19742"),

    KIDS(null, "Dla dzieci", "dla-dzieci", "/dziecko", 1193),
    TOYS(KIDS, "Zabawki", "dla-dzieci/zabawki", "/dziecko/zabawki-11818", 1499),
    GIRLS(KIDS, "Ubranka dla dziewczynek", "dla-dzieci/ubranka-dla-dziewczynek", "/dziecko/odziez-11764", 1195),
    BOYS(KIDS, "Ubranka dla chłopców", "dla-dzieci/ubranka-dla-chlopcow", "/dziecko/odziez-11764", 1194),
    BABY_CLOTHES(KIDS, "Ubranka dla niemowląt", "dla-dzieci/odziez-niemowleca", "/dziecko/odziez-11764|niemowlęce"),
    KIDS_SHOES(KIDS, "Buciki", "dla-dzieci/buciki", "/dziecko/obuwie-25952"),
    STROLLERS(KIDS, "Wózki", "dla-dzieci/wozki-dzieciece", "/dziecko/wozki-82593"),
    CAR_SEATS(KIDS, "Foteliki samochodowe", "dla-dzieci/foteliki-nosidelka", "/foteliki-samochodowe/foteliki-251842"),
    BABY_CARE(KIDS, "Akcesoria dla niemowląt", "dla-dzieci/akcesoria-dla-niemowlat",
            "/dziecko/akcesoria-dla-mamy-i-dziecka-82595"),

    HOME(null, "Dom i ogród", "dom-ogrod", "/dom-i-ogrod", 1918),
    FURNITURE(HOME, "Meble", "dom-ogrod/meble", "/dom-i-ogrod/meble-522"),
    TOOLS(HOME, "Narzędzia", "dom-ogrod/narzedzia", "/dom-i-ogrod/narzedzia-1536"),
    GARDEN(HOME, "Ogród", "dom-ogrod/ogrod", "/dom-i-ogrod/ogrod-1532"),
    LIGHTING(HOME, "Oświetlenie", "dom-ogrod/oswietlenie", "/dom-i-ogrod/oswietlenie-5317"),
    INTERIOR(HOME, "Wyposażenie wnętrz", "dom-ogrod/wyposazenie-wnetrz", "/dom-i-ogrod/wyposazenie-123"),
    HEATING(HOME, "Ogrzewanie", "dom-ogrod/ogrzewanie", "/budownictwo-i-akcesoria/ogrzewanie-111865"),

    CARS(null, "Motoryzacja", "motoryzacja", "/motoryzacja"),
    CAR_PARTS(CARS, "Części samochodowe", "motoryzacja/czesci-samochodowe", "/motoryzacja/czesci-samochodowe-620"),
    TIRES(CARS, "Opony i felgi", "motoryzacja/opony-felgi", "/motoryzacja/opony-i-felgi-99193"),
    CAR_EXTRAS(CARS, "Akcesoria samochodowe", "motoryzacja/car-equipment-and-accessories",
            "/motoryzacja/wyposazenie-i-akcesoria-samochodowe-253498"),
    CAR_AUDIO(CARS, "Car audio", "motoryzacja/car-audio", "/motoryzacja/wyposazenie-i-akcesoria-samochodowe-253498|radio"),
    MOTO_PARTS(CARS, "Części motocyklowe", "motoryzacja/czesci-motocyklowe",
            "/motoryzacja/czesci-i-wyposazenie-motocyklowe-156"),

    SPORT(null, "Sport i hobby", "sport-hobby", "/sport-i-turystyka", 4332),
    BIKES(SPORT, "Rowery i części", "sport-hobby/rowery", "/sport-i-turystyka/rowery-i-akcesoria-16414"),
    SCOOTERS(SPORT, "Hulajnogi elektryczne", "sport-hobby/pojazdy-elektryczne/hulajnogi-elektryczne",
            "/sport-i-turystyka|hulajnoga elektryczna"),
    FITNESS(SPORT, "Fitness i siłownia", "sport-hobby/fitness", "/silownia-i-fitness/trening-fitness-110132"),
    CAMPING(SPORT, "Turystyka", "sport-hobby/turystyka", "/sport-i-turystyka/turystyka-3922"),
    FISHING(SPORT, "Wędkarstwo", "sport-hobby/wedkarstwo", "/sport-i-turystyka/wedkarstwo-121722"),
    WINTER(SPORT, "Narty i sporty zimowe", "sport-hobby/sporty-zimowe", "/sporty-zimowe/narty-256750"),
    WATER(SPORT, "Sporty wodne", "sport-hobby/sporty-wodne", "/sport-i-turystyka/sporty-wodne-13535"),
    BOARD_GAMES(SPORT, "Gry planszowe", "sport-hobby/gry-planszowe", "/kultura-i-rozrywka|gra planszowa"),

    MEDIA(null, "Książki, muzyka, filmy", "muzyka-edukacja", "/kultura-i-rozrywka", 2309),
    BOOKS(MEDIA, "Książki", "muzyka-edukacja/ksiazki", "/kultura-i-rozrywka/ksiazki-i-komiksy-7", 2312),
    MUSIC(MEDIA, "Płyty i muzyka", "muzyka-edukacja/muzyka", "/kultura-i-rozrywka/muzyka-1"),
    MOVIES(MEDIA, "Filmy", "muzyka-edukacja/filmy", "/kultura-i-rozrywka/filmy-20585"),
    GUITARS(MEDIA, "Gitary", "muzyka-edukacja/instrumenty/gitary", "/instrumenty/gitary-i-akcesoria-01cfea99"),

    COLLECTING(null, "Kolekcje i antyki", "antyki-i-kolekcje", "/kolekcje-i-sztuka", 4824),
    ANTIQUES(COLLECTING, "Antyki", "antyki-i-kolekcje/antyki", "/kolekcje-i-sztuka/design-i-antyki-26013"),
    COINS(COLLECTING, "Monety", "antyki-i-kolekcje/kolekcje/numizmatyka", "/kolekcje/numizmatyka-85"),
    STAMPS(COLLECTING, "Znaczki", "antyki-i-kolekcje/kolekcje/filatelistyka", "/kolekcje/filatelistyka-76"),
    MODELS(COLLECTING, "Modelarstwo", "antyki-i-kolekcje/kolekcje/modelarstwo", "/kolekcje/modelarstwo-1061"),
    CRAFTS(COLLECTING, "Rękodzieło", "antyki-i-kolekcje/rekodzielo", "/kolekcje-i-sztuka/rekodzielo-76593");

    /** Kategoria nadrzedna albo null. */
    final Category parent;
    final String label, olx, lokalnie;
    /** Slowo dla OLX, gdy podkategoria nie ma tam osobnego dzialu, a uzytkownik niczego nie wpisal. */
    final String olxWord;
    /** Slowo dla Allegro Lokalnie, gdy nie ma tam osobnego dzialu, a uzytkownik niczego nie wpisal. */
    final String word;
    /** Pusto = nieznany numer dzialu Vinted, wiec trzeba wpisac nazwe przedmiotu. */
    final int[] vinted;

    Category(Category parent, String label, String olx, String lokalnie, int... vinted) {
        this.parent = parent;
        this.label = label;
        int k = olx.indexOf('|');
        this.olx = k < 0 ? olx : olx.substring(0, k);
        this.olxWord = k < 0 ? "" : olx.substring(k + 1);
        int i = lokalnie.indexOf('|');
        this.lokalnie = i < 0 ? lokalnie : lokalnie.substring(0, i);
        this.word = i < 0 ? "" : lokalnie.substring(i + 1);
        this.vinted = vinted;
    }

    boolean isSoftware() { return this == SOFTWARE || parent == SOFTWARE; }

    /** Dzialy Vinted dla wpisanej nazwy: wlasne, a bez nich dzialy kategorii nadrzednej. */
    int[] vintedForName() {
        // AGD jest na Vinted takze w dziale "Dom", wiec tu szukamy w calym serwisie.
        if (vinted.length > 0 || parent == null || this == SMALL_AGD || this == BIG_AGD) return vinted;
        return parent.vinted;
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
