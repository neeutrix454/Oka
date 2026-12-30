package pl.tymon.okazje;

import android.annotation.SuppressLint;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Otwiera strone wynikow jednego serwisu w zwyklej przegladarce telefonu (WebView) i czyta z niej oferty.
 * Gdy serwis poprosi o potwierdzenie, ze jestes czlowiekiem, czeka, az zrobisz to sam.
 */
final class SiteLoader {
    enum State { IDLE, LOADING, DONE, CHECK, CHANGED, ERROR }

    interface Listener {
        void onOffers(List<Offer> offers);
        void onState(SiteLoader loader);
    }

    private static final String TAG = "Okazje";
    private static final int POLL_MS = 700, TIMEOUT_MS = 30_000, AGAIN_MS = 6_000, ENOUGH = 20, PLENTY = 100, HUNT = 25;

    final Site site;
    State state = State.IDLE;
    int matched;
    /** Ile pasujacych ofert ukryl filtr "Bez uszkodzonych". */
    int broken;
    /** Nie ma juz kolejnych stron. */
    boolean end;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ViewGroup holder;
    private final String script;
    private final Listener listener;
    private final Set<String> ids = new HashSet<>();
    private WebView web;
    private Query query;
    private String section = "";
    private final List<Pages> streams = new ArrayList<>();
    private Pages now;
    private int left, perStream, target, run, lastCount, checks;
    private long deadline;
    private boolean shown, newest, again, hunting;
    /** Ile stron z rzedu nie bylo nic pasujacego: OLX, gdy skoncza mu sie wyniki, podsuwa przypadkowe ogloszenia. */
    private int dry;
    /** Serwis prosi o potwierdzenie, ze jestes czlowiekiem; inaczej strona sie po prostu nie wczytala. */
    boolean asks;
    /** Serwis odmowil dostepu: nie ma czego potwierdzac, mozna tylko otworzyc wyniki w przegladarce. */
    boolean blocked;
    /** Juz raz prosil, wiec dalej czytamy dwa razy wolniej. */
    private boolean asked;
    /** Ile razy z rzedu strona sie nie wczytala. */
    int failed;

    SiteLoader(Site site, ViewGroup holder, String script, Listener listener) {
        this.site = site;
        this.holder = holder;
        this.script = script;
        this.listener = listener;
    }

    void start(Query q) {
        again = false;
        // Z podana cena "do" czytamy caly zakres, ale przy setkach ofert dopiero po przewinieciu listy na dol.
        if (q.to >= 0) begin(q, false, PLENTY, site.full); else begin(q, false, ENOUGH, site.pages);
    }

    /** Probka ofert w kazdej cenie, z ktorej liczymy zwykla cene: najnowsze, a nie najtansze. */
    void sample(Query q) {
        again = false;
        begin(q, true, Integer.MAX_VALUE, site.sample);
    }

    /** Oferty tansze niz zwykle; q ma juz zawezony przedzial cen. */
    void hunt(Query q) {
        again = false;
        begin(q, false, PLENTY, Math.min(site.full, HUNT));
        hunting = true;
    }

    /** Najnowsze oferty dla alertu; full = pierwszy raz, spisujemy wszystkie zastane. */
    void watch(Query q, boolean full) {
        begin(q, true, Integer.MAX_VALUE, full ? site.pages : site.recent);
    }

    private void begin(Query q, boolean newestFirst, int enough, int pages) {
        query = q;
        newest = newestFirst;
        hunting = false;
        dry = 0;
        ids.clear();
        matched = 0;
        end = false;
        target = enough;
        perStream = pages;
        streams.clear();
        failed = 0;
        for (String name : q.variants(site)) streams.add(new Pages(name, q.from, q.to));
        broken = 0;
        left = pages * (newestFirst ? streams.size() : 1);
        load();
    }

    /** Kolejne, drozsze oferty. */
    void more() {
        if (end || state != State.DONE) return;
        target = matched + (query.to < 0 ? ENOUGH : PLENTY);
        left = query.to < 0 ? site.pages : site.full;
        dry = 0;
        load();
    }

    /** Adres tych samych wynikow dla zwyklej przegladarki. */
    String address() { return query == null ? "" : site.url(query.part(query.variants(site).get(0), query.from), 1, false); }

    void retry() {
        if (query == null || end) return;
        left = Math.max(1, left);
        load();
    }

    /** Do tej ceny (w zlotowkach) widzielismy juz wszystko. */
    int reached() {
        int low = Integer.MAX_VALUE;
        for (Pages p : streams) if (!p.end) low = Math.min(low, p.reached);
        return low;
    }

    /** Kolejna strona: z tego zapytania, ktore doszlo do najnizszej ceny. */
    private Pages next() {
        Pages best = null;
        for (Pages p : streams) if (!p.end && (best == null || !newest && p.reached < best.reached)) best = p;
        return best;
    }

    void stop() {
        run++;
        if (web != null) web.stopLoading();
        matched = 0;
        end = true;
        set(State.IDLE);
    }

    void destroy() {
        run++;
        dropWeb();
    }

    /** Pokazuje te strone na ekranie, zeby mozna bylo samemu przejsc weryfikacje. */
    void show(boolean show) {
        shown = show;
        if (web == null) return;
        web.getSettings().setBlockNetworkImage(!show);
        if (show) web.bringToFront();
        if (show && state != State.LOADING) {
            deadline = Long.MAX_VALUE;
            poll(++run);
        } else if (!show && state == State.CHECK) {
            run++;
        }
    }

    private void load() {
        now = next();
        if (now == null) {
            end = true;
            set(State.DONE);
            return;
        }
        lastCount = -1;
        checks = 0;
        blocked = false;
        deadline = System.currentTimeMillis() + TIMEOUT_MS;
        final int mine = ++run;
        final String url = site.url(query.part(now.text, now.from), now.page, newest);
        set(State.LOADING);
        if (web == null) web = createWeb();
        // Znacznik na starej stronie: dopoki go widac, nowa jeszcze sie nie otworzyla.
        web.evaluateJavascript("window.__okazjeStara = true", v -> {
            if (mine == run && web != null) web.loadUrl(url);
        });
        main.postDelayed(() -> poll(mine), POLL_MS);
    }

    private void poll(int mine) {
        if (mine != run || web == null) return;
        web.evaluateJavascript(script, value -> {
            if (mine == run) read(mine, value);
        });
    }

    private void read(int mine, String value) {
        String found = "wait";
        JSONArray list = new JSONArray(), other = new JSONArray();
        try {
            Object text = new JSONTokener(value).nextValue(); // wynik skryptu jest tekstem z JSON-em w srodku
            if (text instanceof String) {
                JSONObject o = new JSONObject((String) text);
                found = o.getString("state");
                list = o.getJSONArray("offers");
                section = o.optString("dzial");
                if (o.has("inne")) other = o.getJSONArray("inne");
            }
        } catch (JSONException e) {
            found = "wait";
        }

        if (found.equals("ok")) {
            // Czekamy, az lista przestanie rosnac.
            if (list.length() == lastCount) {
                accept(list, other);
                return;
            }
            lastCount = list.length();
        } else if (found.equals("empty")) {
            if (lastCount == -2) {
                accept(new JSONArray(), new JSONArray());
                return;
            }
            lastCount = -2;
        } else if (found.equals("changed")) {
            if (++checks >= 4) {
                set(State.CHANGED);
                return;
            }
        } else if (found.equals("blocked")) {
            if (++checks >= 3) {
                asks = false;
                blocked = true;
                Log.w(TAG, site + " odmawia dostepu: " + value.substring(0, Math.min(400, value.length())));
                set(State.CHECK);
                return;
            }
        } else if (found.equals("check") && state != State.CHECK && ++checks >= 4) {
            asks = asked = true;
            Log.w(TAG, site + " prosi o potwierdzenie: " + value.substring(0, Math.min(600, value.length())));
            set(State.CHECK);
            if (!shown) return;
            deadline = Long.MAX_VALUE;
        }

        if (System.currentTimeMillis() > deadline) {
            if (found.equals("ok")) {
                accept(list, other); // strona wczytala sie w ostatniej chwili
                return;
            }
            if (found.equals("wait") && tryAgain("brak strony")) return;
            Log.w(TAG, site + " bez wynikow: " + value.substring(0, Math.min(600, value.length())));
            asks = false;
            failed++;
            set(State.CHECK);
        }
        else main.postDelayed(() -> poll(mine), POLL_MS);
    }

    /** Jedna ponowna proba po chwili przerwy, zanim pokazemy problem. */
    private boolean tryAgain(String why) {
        if (again || shown || state != State.LOADING) return false;
        again = true;
        Log.w(TAG, site + ": " + why + ", ponawiam " + now.page);
        final int mine = ++run;
        main.postDelayed(() -> {
            if (mine == run) load();
        }, AGAIN_MS);
        return true;
    }

    private void accept(JSONArray list, JSONArray other) {
        again = false;
        failed = 0;
        List<Offer> good = new ArrayList<>();
        List<String> all = new ArrayList<>();
        List<Long> prices = new ArrayList<>();
        StringBuilder titles = new StringBuilder();
        boolean details = Log.isLoggable(TAG, Log.VERBOSE);
        for (int i = 0; i < other.length(); i++) all.add(other.optString(i));
        int fresh = 0;
        for (int i = 0; i < list.length(); i++) {
            JSONObject o = list.optJSONObject(i);
            if (o == null) continue;
            all.add(o.optString("id"));
            if (grosze(o, "price") > 0) prices.add(grosze(o, "price"));
            if (!ids.add(o.optString("id"))) continue;
            fresh++;
            Offer offer = new Offer(site, o.optString("id"), o.optString("url"), o.optString("title"),
                    o.optString("match"), o.optString("place"), o.optString("cond"), o.optString("img"),
                    grosze(o, "price"), grosze(o, "total"));
            boolean ok = offer.url.startsWith("https://") && query.accepts(offer);
            if (ok) good.add(offer); else if (query.hidesBroken(offer)) broken++;
            if (details) titles.append(ok ? " | +" : " | -").append(offer.price / 100).append(' ').append(offer.title);
        }
        Log.d(TAG, site + " strona " + now.page + ": odczytane " + list.length() + ", nowe " + fresh + ", pasuje " + good.size()
                + ", " + web.getUrl() + " [" + section + "]" + (good.isEmpty() ? "" : " np. " + good.get(0).title + " | " + good.get(good.size() / 2).title));
        matched += good.size();
        if (!good.isEmpty()) listener.onOffers(good);
        if (details) for (int i = 0; i < titles.length(); i += 3000) {
            Log.v(TAG, site + " tytuly:" + titles.substring(i, Math.min(titles.length(), i + 3000)));
        }
        if (newest) now.turnNewest(all, perStream); else now.turn(all, prices, site.cap);
        dry = good.isEmpty() ? dry + 1 : 0;
        if (hunting && dry >= 2 && now.restarted()) now.end = true;
        end = next() == null;
        left--;
        if (hunting && dry >= 6) left = 0; // dalej tylko na zyczenie
        if (!end && matched < target && left > 0) {
            final int mine = ++run;
            set(State.LOADING);
            main.postDelayed(() -> {
                if (mine == run) load();
            }, asked ? 2L * site.pause : site.pause);
        } else {
            set(State.DONE);
        }
    }

    private static long grosze(JSONObject o, String key) {
        double v = o.optDouble(key, 0);
        return Double.isNaN(v) ? 0 : Math.round(v * 100);
    }

    private void set(State s) {
        state = s;
        listener.onState(this);
    }

    private void dropWeb() {
        if (web == null) return;
        holder.removeView(web);
        web.destroy();
        web = null;
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createWeb() {
        Context c = holder.getContext();
        WebView w = new WebView(c);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setBlockNetworkImage(!shown);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String scheme = r.getUrl().getScheme();
                return !"https".equals(scheme) && !"http".equals(scheme); // bez przeskakiwania do innych aplikacji
            }

            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame() || v != web || e.getErrorCode() == ERROR_UNKNOWN) return;
                if (tryAgain("blad " + e.getErrorCode() + " " + e.getDescription())) return;
                run++;
                set(State.ERROR);
            }

            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                if (v == web) {
                    run++;
                    dropWeb();
                    set(State.ERROR);
                }
                return true;
            }
        });
        holder.addView(w, 0, new ViewGroup.LayoutParams(-1, -1));
        if (!holder.isAttachedToWindow()) {
            // Praca w tle, bez ekranu: strona i tak potrzebuje rozmiaru, zeby sie ulozyc.
            DisplayMetrics d = c.getResources().getDisplayMetrics();
            int wide = Math.min(d.widthPixels, d.heightPixels), high = Math.max(d.widthPixels, d.heightPixels);
            holder.measure(View.MeasureSpec.makeMeasureSpec(wide, View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(high, View.MeasureSpec.EXACTLY));
            holder.layout(0, 0, wide, high);
        }
        return w;
    }

    static String readScript(Context c) {
        try (InputStream in = c.getAssets().open("extract.js")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }
}
