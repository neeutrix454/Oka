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
    private static final int POLL_MS = 700, TIMEOUT_MS = 30_000, PAUSE_MS = 1_000, ENOUGH = 20;

    final Site site;
    State state = State.IDLE;
    int matched;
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
    private int page, lastPage, target, run, lastCount, checks;
    private long deadline;
    private boolean shown, newest;

    SiteLoader(Site site, ViewGroup holder, String script, Listener listener) {
        this.site = site;
        this.holder = holder;
        this.script = script;
        this.listener = listener;
    }

    void start(Query q) {
        begin(q, false, ENOUGH, site.pages);
    }

    /** Najnowsze oferty dla alertu; full = pierwszy raz, spisujemy wszystkie zastane. */
    void watch(Query q, boolean full) {
        begin(q, true, Integer.MAX_VALUE, full ? site.pages : site.recent);
    }

    private void begin(Query q, boolean newestFirst, int enough, int pages) {
        query = q;
        newest = newestFirst;
        ids.clear();
        matched = 0;
        end = false;
        target = enough;
        lastPage = pages;
        load(1);
    }

    /** Kolejne, drozsze oferty. */
    void more() {
        if (end || state != State.DONE) return;
        target = matched + ENOUGH;
        lastPage = page + site.pages;
        load(page + 1);
    }

    void retry() {
        if (query != null) load(Math.max(1, page));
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

    private void load(int number) {
        page = number;
        lastCount = -1;
        checks = 0;
        deadline = System.currentTimeMillis() + TIMEOUT_MS;
        final int mine = ++run;
        final String url = site.url(query, number, newest);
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
        JSONArray list = new JSONArray();
        try {
            Object text = new JSONTokener(value).nextValue(); // wynik skryptu jest tekstem z JSON-em w srodku
            if (text instanceof String) {
                JSONObject o = new JSONObject((String) text);
                found = o.getString("state");
                list = o.getJSONArray("offers");
                section = o.optString("dzial");
            }
        } catch (JSONException e) {
            found = "wait";
        }

        if (found.equals("ok")) {
            // Czekamy, az lista przestanie rosnac.
            if (list.length() == lastCount) {
                accept(list);
                return;
            }
            lastCount = list.length();
        } else if (found.equals("empty")) {
            if (lastCount == -2) {
                end = true;
                set(State.DONE);
                return;
            }
            lastCount = -2;
        } else if (found.equals("changed")) {
            if (++checks >= 4) {
                set(State.CHANGED);
                return;
            }
        } else if (found.equals("check") && state != State.CHECK && ++checks >= 4) {
            set(State.CHECK);
            if (!shown) return;
            deadline = Long.MAX_VALUE;
        }

        if (System.currentTimeMillis() > deadline) {
            Log.w(TAG, site + " bez wynikow: " + value.substring(0, Math.min(600, value.length())));
            set(State.CHECK);
        }
        else main.postDelayed(() -> poll(mine), POLL_MS);
    }

    private void accept(JSONArray list) {
        List<Offer> good = new ArrayList<>();
        int fresh = 0;
        for (int i = 0; i < list.length(); i++) {
            JSONObject o = list.optJSONObject(i);
            if (o == null || !ids.add(o.optString("id"))) continue;
            fresh++;
            Offer offer = new Offer(site, o.optString("id"), o.optString("url"), o.optString("title"),
                    o.optString("match"), o.optString("place"), o.optString("cond"), o.optString("img"),
                    grosze(o, "price"), grosze(o, "total"));
            if (offer.url.startsWith("https://") && query.accepts(offer)) good.add(offer);
        }
        Log.d(TAG, site + " strona " + page + ": odczytane " + list.length() + ", nowe " + fresh + ", pasuje " + good.size()
                + ", " + web.getUrl() + " [" + section + "]" + (good.isEmpty() ? "" : " np. " + good.get(0).title + " | " + good.get(good.size() / 2).title));
        matched += good.size();
        if (!good.isEmpty()) listener.onOffers(good);
        // Strona 1 moze miec same licytacje, dlatego konczymy dopiero, gdy dalsza nie wnosi nic nowego.
        if (fresh == 0 && page > 1) end = true;
        if (!end && matched < target && page < lastPage) {
            final int mine = ++run;
            set(State.LOADING);
            main.postDelayed(() -> {
                if (mine == run) load(page + 1);
            }, PAUSE_MS);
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
