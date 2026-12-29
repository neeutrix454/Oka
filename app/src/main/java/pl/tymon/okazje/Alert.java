package pl.tymon.okazje;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.EnumSet;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.Set;

/** Zapisane wyszukiwanie: gdy pojawi sie nowa oferta do podanej ceny, przychodzi powiadomienie. */
final class Alert {
    private static final int MAX_SEEN = 1500;
    /** 2: szukamy tez pod druga nazwa (PS4 = PlayStation 4) i odrzucamy gry w dziale "Konsole". */
    private static final int VERSION = 2;

    final int id;
    final Query query;
    final Set<Site> sites;
    /** Oferty juz znane ("SERWIS:id"), od najdawniej widzianych. */
    final LinkedHashSet<String> seen = new LinkedHashSet<>();
    /** Serwisy, z ktorych mamy juz spis zastanych ofert. */
    final Set<Site> ready = EnumSet.noneOf(Site.class);
    long checked;
    String problem = "";

    Alert(int id, Query query, Set<Site> sites) {
        this.id = id;
        this.query = query;
        this.sites = sites;
    }

    /** Zapamietuje oferte; true, gdy jest nowa i warto o niej powiedziec. */
    boolean isNew(Offer o) {
        String key = o.site.name() + ":" + o.id;
        boolean fresh = !seen.remove(key);
        seen.add(key);
        for (Iterator<String> i = seen.iterator(); seen.size() > MAX_SEEN; ) {
            i.next();
            i.remove();
        }
        return fresh && ready.contains(o.site);
    }

    String price() {
        return query.from > 0 ? query.from + "–" + query.to + " zł" : "do " + query.to + " zł";
    }

    JSONObject toJson() throws JSONException {
        return new JSONObject().put("id", id).put("category", query.category.name()).put("text", query.text).put("from", query.from).put("to", query.to)
                .put("skip", query.skipText).put("allWords", query.allWords).put("hideBroken", query.hideBroken)
                .put("shipping", query.shippingOnly).put("sites", names(sites)).put("ready", names(ready))
                .put("seen", new JSONArray(seen)).put("checked", checked).put("problem", problem).put("v", VERSION);
    }

    static Alert fromJson(JSONObject o) throws JSONException {
        Alert a = new Alert(o.getInt("id"), new Query(Category.of(o.optString("category")), o.getString("text"), o.getInt("from"), o.getInt("to"),
                o.getString("skip"), o.getBoolean("allWords"), o.getBoolean("hideBroken"), o.getBoolean("shipping")),
                sites(o.getJSONArray("sites")));
        a.ready.addAll(sites(o.getJSONArray("ready")));
        JSONArray s = o.getJSONArray("seen");
        for (int i = 0; i < s.length(); i++) a.seen.add(s.getString(i));
        // Po zmianie sposobu szukania najpierw po cichu spisujemy zastane oferty, zeby nie zglosic starych jako nowe.
        if (o.optInt("v", 1) < VERSION && (a.query.consolesOnly || a.query.variants().size() > 1)) a.ready.clear();
        a.checked = o.optLong("checked");
        a.problem = o.optString("problem");
        return a;
    }

    private static JSONArray names(Set<Site> sites) {
        JSONArray a = new JSONArray();
        for (Site s : sites) a.put(s.name());
        return a;
    }

    private static Set<Site> sites(JSONArray a) throws JSONException {
        Set<Site> out = EnumSet.noneOf(Site.class);
        for (int i = 0; i < a.length(); i++) out.add(Site.valueOf(a.getString(i)));
        return out;
    }
}
