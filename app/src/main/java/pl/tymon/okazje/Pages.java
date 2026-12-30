package pl.tymon.okazje;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Przechodzi po stronach wynikow jednego zapytania, od najnizszej ceny. Serwisy pokazuja tylko ograniczona liczbe stron,
 * wiec gdy sie skoncza, zaczyna od nowa z cena "od" przesunieta tam, dokad juz doszlismy.
 */
final class Pages {
    /** Po tylu stronach koniec listy moze byc ograniczeniem serwisu, a nie koncem ofert. */
    private static final int DOUBT = 5;

    final String text;
    int page = 1;
    /** Cena "od" w adresie i cena, do ktorej wszystko juz widzielismy (zlotowki, -1 = nic). */
    int from, reached;
    boolean end;
    private final int to;
    private boolean again;
    private final Set<String> seen = new HashSet<>();

    Pages(String text, int from, int to) {
        this.text = text;
        this.from = from;
        this.to = to;
        this.reached = from;
    }

    /**
     * Po przeczytaniu strony.
     * @param ids    wszystkie oferty na stronie, takze licytacje
     * @param prices ceny odczytanych ofert w groszach
     * @param cap    ile stron pokazuje serwis
     */
    void turn(List<String> ids, List<Long> prices, int cap) {
        boolean fresh = false;
        for (String id : ids) fresh |= seen.add(id);
        if (!prices.isEmpty()) {
            // Srodkowa cena, bo wyroznione oferty stoja na stronie poza kolejnoscia.
            List<Long> p = new ArrayList<>(prices);
            Collections.sort(p);
            reached = Math.max(reached, (int) (p.get(p.size() / 2) / 100));
        }
        if (ids.isEmpty() || !fresh && page > (again ? 3 : 1)) {
            if (page > DOUBT && reached > from) restart(reached); else end = true;
        } else if (page >= cap) {
            restart(Math.max(reached, from + 1));
        } else {
            page++;
        }
    }

    /** Lista zaczela sie juz od nowa z wyzsza cena. */
    boolean restarted() { return again; }

    /** Po stronie ulozonej od najnowszych: bez przesuwania ceny. */
    void turnNewest(List<String> ids, int last) {
        boolean fresh = false;
        for (String id : ids) fresh |= seen.add(id);
        if (ids.isEmpty() || !fresh && page > 1 || page >= last) end = true; else page++;
    }

    private void restart(int price) {
        if (to >= 0 && price >= to) {
            end = true;
            return;
        }
        from = price;
        reached = price;
        page = 1;
        again = true;
    }
}
