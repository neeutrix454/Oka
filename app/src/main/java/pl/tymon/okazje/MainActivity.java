package pl.tymon.okazje;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Insets;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputFilter;
import android.text.InputType;
import android.text.TextUtils;
import android.text.format.DateUtils;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.AbsListView;
import android.widget.ArrayAdapter;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class MainActivity extends Activity implements SiteLoader.Listener {
    private static final int HISTORY = 8;

    private final List<Offer> offers = new ArrayList<>();
    private final Map<Site, SiteLoader> loaders = new EnumMap<>(Site.class);
    private final Map<Site, TextView> siteChips = new EnumMap<>(Site.class);
    private final Images images = new Images();
    private final Results results = new Results();
    private SharedPreferences prefs;
    private FrameLayout webs;
    private ListView list;
    private EditText text, from, to, skip;
    private LinearLayout screen, history, checkBar;
    private TextView status, more, checkText, alertsButton;
    private final Map<String, TextView> optionChips = new HashMap<>();
    private String note;
    /** Nazwa, przy ktorej ktos sam wybral kategorie, wiec jej nie zmieniamy. */
    private String asked = "";
    private boolean consoles;
    private TextView categoryButton;
    private Category category = Category.ALL;
    private Query current;
    private SiteLoader checking;
    private OnBackInvokedCallback back;
    private boolean searched;

    // Tryb "Tylko okazje": najpierw probka i zwykla cena, potem szukanie tanszych.
    private static final int NONE = 0, SAMPLING = 1, HUNTING = 2;
    private int phase = NONE;
    private final List<Offer> pool = new ArrayList<>(), sample = new ArrayList<>();
    private final Set<String> known = new HashSet<>();
    private final Set<Site> hunted = EnumSet.noneOf(Site.class);
    private Deals deals;
    /** Zwykla cena podana recznie (zl) i nazwa, ktorej dotyczy. */
    private int own;
    private String ownFor = "";
    private TextView allChip, dealsChip, usualButton, brokenButton;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("okazje", MODE_PRIVATE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        root.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            } else {
                v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(),
                        in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
            }
            return in;
        });

        // Strony serwisow laduja sie pod lista; widac je tylko podczas weryfikacji.
        webs = new FrameLayout(this);
        webs.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        root.addView(webs, new FrameLayout.LayoutParams(-1, -1));

        list = new ListView(this);
        list.setDivider(new ColorDrawable(getColor(R.color.line)));
        list.setDividerHeight(1);
        list.setHeaderDividersEnabled(false);
        list.setFooterDividersEnabled(false);
        list.setItemsCanFocus(true);
        list.setDescendantFocusability(ViewGroup.FOCUS_AFTER_DESCENDANTS);
        View top = top();
        list.addHeaderView(header(), null, false);
        list.addFooterView(footer(), null, false);
        list.setAdapter(results);
        list.setOnItemClickListener((p, v, position, id) -> {
            Object o = p.getItemAtPosition(position);
            if (o instanceof Offer) open(((Offer) o).url);
        });
        // Przewiniecie na sam dol dziala jak przycisk "Pokaz drozsze".
        list.setOnScrollListener(new AbsListView.OnScrollListener() {
            @Override public void onScrollStateChanged(AbsListView v, int state) {
                if (state == SCROLL_STATE_IDLE && v.getLastVisiblePosition() == v.getCount() - 1
                        && more.getVisibility() == View.VISIBLE) loadMore();
            }

            @Override public void onScroll(AbsListView v, int first, int visible, int total) { }
        });
        screen = column();
        screen.setBackgroundColor(getColor(R.color.bg));
        screen.setClickable(true); // dotyk nie trafia w strony pod spodem
        screen.addView(top);
        screen.addView(list, new LinearLayout.LayoutParams(-1, 0, 1));
        root.addView(screen, new FrameLayout.LayoutParams(-1, -1));

        checkBar = checkBar();
        root.addView(checkBar, new FrameLayout.LayoutParams(-1, dp(84), Gravity.TOP));
        setContentView(root);

        String script = SiteLoader.readScript(this);
        for (Site s : Site.values()) loaders.put(s, new SiteLoader(s, webs, script, this));
        showHistory();
        WatchJob.channel(this);
        Alerts.schedule(this);
        refresh();
        if (state == null) openAlert(getIntent());
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openAlert(intent);
    }

    @Override protected void onResume() {
        super.onResume();
        refresh(); // liczba alertow i zgoda na powiadomienia mogly sie zmienic
    }

    @Override protected void onDestroy() {
        for (SiteLoader l : loaders.values()) l.destroy();
        images.close();
        super.onDestroy();
    }

    // ---------- ekran ----------

    /** Pole wyszukiwania: zawsze widoczne nad lista. */
    private View top() {
        text = field("Czego szukasz?", InputType.TYPE_CLASS_TEXT, 100);
        text.setTextSize(18);
        text.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        text.setText(prefs.getString("text", ""));
        TextView go = button("Szukaj", true);
        go.setOnClickListener(v -> search());
        LinearLayout first = row();
        first.addView(text, new LinearLayout.LayoutParams(0, dp(52), 1));
        first.addView(go, margin(new LinearLayout.LayoutParams(-2, dp(52)), 8, 0));
        first.setPadding(dp(16), dp(12), dp(16), dp(4));
        first.setFocusableInTouchMode(true); // klawiatura nie wyskakuje od razu po starcie
        return first;
    }

    private View header() {
        LinearLayout box = column();
        box.setPadding(dp(16), 0, dp(16), dp(8));

        category = Category.of(prefs.getString("category", ""));
        categoryButton = label(16, R.color.text);
        categoryButton.setGravity(Gravity.CENTER_VERTICAL);
        categoryButton.setPadding(dp(12), 0, dp(12), 0);
        categoryButton.setBackground(ripple(shape(getColor(R.color.surface), getColor(R.color.line))));
        categoryButton.setOnClickListener(v -> chooseCategory());
        setCategory(category);
        box.addView(categoryButton, margin(new LinearLayout.LayoutParams(-1, dp(48)), 0, 4));

        LinearLayout modes = row();
        allChip = chip();
        allChip.setText("Wszystkie oferty");
        allChip.setOnClickListener(v -> setMode(false));
        dealsChip = chip();
        dealsChip.setText("Tylko okazje");
        dealsChip.setOnClickListener(v -> setMode(true));
        modes.addView(allChip, new LinearLayout.LayoutParams(0, dp(48), 1));
        modes.addView(dealsChip, margin(new LinearLayout.LayoutParams(0, dp(48), 1), 8, 0));
        box.addView(modes, margin(new LinearLayout.LayoutParams(-1, -2), 0, 8));

        from = field("Od zł", InputType.TYPE_CLASS_NUMBER, 7);
        from.setText(prefs.getString("from", ""));
        to = field("Do zł", InputType.TYPE_CLASS_NUMBER, 7);
        to.setText(prefs.getString("to", ""));
        skip = field("Pomiń słowa", InputType.TYPE_CLASS_TEXT, 100);
        skip.setText(prefs.getString("skip", ""));
        LinearLayout second = row();
        second.addView(from, new LinearLayout.LayoutParams(0, dp(48), 2));
        second.addView(to, margin(new LinearLayout.LayoutParams(0, dp(48), 2), 8, 0));
        second.addView(skip, margin(new LinearLayout.LayoutParams(0, dp(48), 4), 8, 0));
        box.addView(second, margin(new LinearLayout.LayoutParams(-1, -2), 0, 8));
        for (EditText e : new EditText[]{text, from, to, skip}) {
            e.setOnEditorActionListener((v, action, key) -> {
                if (action != EditorInfo.IME_ACTION_SEARCH) return false;
                search();
                return true;
            });
        }

        LinearLayout sites = row();
        for (Site s : Site.values()) {
            TextView c = chip();
            c.setOnClickListener(v -> tapSite(s));
            siteChips.put(s, c);
            sites.addView(c, margin(new LinearLayout.LayoutParams(-2, dp(48)), sites.getChildCount() == 0 ? 0 : 8, 0));
        }
        box.addView(scroll(sites), margin(new LinearLayout.LayoutParams(-1, -2), 0, 8));

        LinearLayout options = row();
        options.addView(option("byPercent", "Największa obniżka", false), margin(new LinearLayout.LayoutParams(-2, dp(48)), 0, 0));
        options.addView(option("allWords", "Wszystkie słowa w tytule"));
        options.addView(option("hideBroken", "Bez uszkodzonych"), margin(new LinearLayout.LayoutParams(-2, dp(48)), 8, 0));
        options.addView(option("shipping", "OLX: kup z przesyłką"), margin(new LinearLayout.LayoutParams(-2, dp(48)), 8, 0));
        options.addView(option("fees", "Licz z opłatą serwisu", false), margin(new LinearLayout.LayoutParams(-2, dp(48)), 8, 0));
        box.addView(scroll(options), margin(new LinearLayout.LayoutParams(-1, -2), 0, 4));

        history = row();
        box.addView(scroll(history));

        status = label(14, R.color.muted);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        status.setMinHeight(dp(32));
        // Komunikat o potwierdzeniu od razu otwiera strone, na ktorej trzeba je zrobic.
        status.setOnClickListener(v -> {
            for (Site s : Site.values()) {
                SiteLoader l = loaders.get(s);
                if (!enabled(s) || l.state != SiteLoader.State.CHECK || !l.asks && !l.blocked) continue;
                if (l.blocked) open(l.address()); else openCheck(l);
                return;
            }
        });
        box.addView(status, margin(new LinearLayout.LayoutParams(-1, -2), 0, 8));

        usualButton = button("", false);
        usualButton.setTextSize(15);
        usualButton.setVisibility(View.GONE);
        usualButton.setOnClickListener(v -> askUsual());
        box.addView(usualButton, margin(new LinearLayout.LayoutParams(-2, dp(48)), 0, 8));
        paintMode();

        brokenButton = button("Pokaż też uszkodzone", false);
        brokenButton.setTextSize(15);
        brokenButton.setVisibility(View.GONE);
        brokenButton.setOnClickListener(v -> optionChips.get("hideBroken").performClick());

        LinearLayout watch = row();
        TextView add = button("Powiadom o nowych", false);
        add.setTextSize(15);
        add.setOnClickListener(v -> newAlert());
        alertsButton = button("Alerty", false);
        alertsButton.setTextSize(15);
        alertsButton.setOnClickListener(v -> showAlerts());
        watch.addView(add, new LinearLayout.LayoutParams(-2, dp(48)));
        watch.addView(alertsButton, margin(new LinearLayout.LayoutParams(-2, dp(48)), 8, 0));
        box.addView(watch, margin(new LinearLayout.LayoutParams(-1, -2), 0, 10));
        box.addView(brokenButton, margin(new LinearLayout.LayoutParams(-2, dp(48)), 0, 2));
        ((LinearLayout.LayoutParams) brokenButton.getLayoutParams()).bottomMargin = dp(10);
        return box;
    }

    private View footer() {
        FrameLayout box = new FrameLayout(this);
        box.setPadding(dp(16), dp(12), dp(16), dp(24));
        more = button("Pokaż droższe", false);
        more.setOnClickListener(v -> loadMore());
        box.addView(more, new FrameLayout.LayoutParams(-1, dp(52)));
        return box;
    }

    private LinearLayout checkBar() {
        LinearLayout bar = row();
        bar.setBackgroundColor(getColor(R.color.surface));
        bar.setPadding(dp(16), dp(8), dp(12), dp(8));
        checkText = label(14, R.color.text);
        checkText.setMaxLines(3);
        bar.addView(checkText, new LinearLayout.LayoutParams(0, -2, 1));
        TextView done = button("Wróć", true);
        done.setOnClickListener(v -> closeCheck());
        bar.addView(done, margin(new LinearLayout.LayoutParams(-2, dp(48)), 12, 0));
        bar.setVisibility(View.GONE);
        return bar;
    }

    // ---------- szukanie ----------

    private void search() {
        String what = typed();
        if (what.isEmpty() && category == Category.ALL) {
            text.requestFocus();
            status.setText("Wpisz, czego szukasz, na przykład „thinkpad t480”, albo wybierz kategorię.");
            return;
        }
        int low = number(from), high = number(to);
        if (low >= 0 && high >= 0 && low > high) {
            status.setText("Cena „od” jest wyższa niż „do”. Popraw kwoty i szukaj ponownie.");
            return;
        }
        boolean any = false;
        for (Site s : Site.values()) any |= enabled(s);
        if (!any) {
            status.setText("Włącz co najmniej jeden serwis.");
            return;
        }
        if (dealMode() && what.isEmpty()) {
            text.requestFocus();
            status.setText("Wpisz konkretną rzecz, na przykład „iphone 13”. Okazję widać dopiero w porównaniu z takimi samymi ofertami.");
            return;
        }
        aim(what);
        InputMethodManager ime = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        ime.hideSoftInputFromWindow(text.getWindowToken(), 0);
        text.clearFocus();

        prefs.edit().putString("text", what).putString("from", from.getText().toString())
                .putString("to", to.getText().toString()).putString("skip", skip.getText().toString()).apply();
        if (!what.isEmpty()) remember(what);
        note = null;
        searched = true;
        offers.clear();
        results.notifyDataSetChanged();
        current = query();
        phase = NONE;
        deals = null;
        pool.clear();
        sample.clear();
        known.clear();
        hunted.clear();
        if (dealMode()) {
            if (!ownKey().equals(ownFor)) own = 0;
            // Zwykla cena nie moze zalezec od ceny "do", bo wtedy wyszlaby za niska.
            current = limits(low, -1);
        }
        for (SiteLoader l : loaders.values()) if (enabled(l.site) && l.site.supports(current)) launch(l); else l.stop();
        if (dealMode()) phase = SAMPLING; // dopiero teraz, bo loadery zglaszaja stan juz przy starcie
        refresh();
        judgeSoon();
    }

    private void launch(SiteLoader l) {
        if (!dealMode()) l.start(current);
        else if (phase == HUNTING) {
            hunted.add(l.site);
            l.hunt(current);
        } else l.sample(current);
    }

    // ---------- okazje ----------

    private boolean dealMode() { return on("deals", false); }

    private String ownKey() { return category.name() + "/" + typed().toLowerCase(java.util.Locale.ROOT); }

    private Query limits(int low, int high) {
        return new Query(category, typed(), low, high, skip.getText().toString(),
                on("allWords", true), on("hideBroken", true), on("shipping", true));
    }

    private void setMode(boolean only) {
        if (dealMode() == only) return;
        prefs.edit().putBoolean("deals", only).apply();
        paintMode();
        note = null;
        if (searched) search(); else refresh();
    }

    private void paintMode() {
        paint(allChip, !dealMode());
        paint(dealsChip, dealMode());
        optionChips.get("byPercent").setVisibility(dealMode() ? View.VISIBLE : View.GONE);
        ((LinearLayout.LayoutParams) optionChips.get("allWords").getLayoutParams()).setMarginStart(dealMode() ? dp(8) : 0);
    }

    private boolean busy() {
        for (SiteLoader l : loaders.values()) if (enabled(l.site) && l.state == SiteLoader.State.LOADING) return true;
        return false;
    }

    /** Osobno, bo stan zmienia sie w srodku pracy loadera. */
    private void judgeSoon() {
        if (dealMode() && phase != NONE) list.post(this::judge);
    }

    /** Gdy probka jest gotowa, liczy zwykla cene i zaczyna szukac tanszych ofert. */
    private void judge() {
        if (!dealMode() || isDestroyed()) return;
        if (phase == HUNTING) {
            // Serwis, ktory dolaczyl pozniej, np. po weryfikacji: on tez ma jeszcze poszukac tanszych.
            for (SiteLoader l : loaders.values()) if (enabled(l.site) && deals.ready() && l.state == SiteLoader.State.DONE && !hunted.contains(l.site)) launch(l);
            return;
        }
        if (phase != SAMPLING || busy() || checking != null) return;
        Deals d = new Deals(current, sample, own * 100L);
        boolean waiting = false;
        for (SiteLoader l : loaders.values()) if (enabled(l.site)) waiting |= l.state != SiteLoader.State.DONE;
        if (!d.ready() && waiting) return; // za malo danych, a ktorys serwis jeszcze moze je dac
        deals = d;
        phase = HUNTING;
        Log.i("Okazje", "zwykla cena " + d.usual / 100 + " (" + d.low / 100 + "-" + d.high / 100 + "), z " + d.count + " z " + sample.size() + " ofert, szukam " + d.from() + "-" + d.to());
        int low = number(from), high = number(to);
        if (d.ready()) {
            low = Math.max(low, d.from());
            high = high < 0 ? d.to() : Math.min(high, d.to());
        }
        current = limits(low, high);
        hunted.clear();
        rebuild();
        if (d.ready() && low <= high) {
            for (SiteLoader l : loaders.values()) if (enabled(l.site) && l.state == SiteLoader.State.DONE) launch(l);
        } else for (Site s : Site.values()) hunted.add(s);
        refresh();
    }

    /** Wybiera z zebranych ofert te do pokazania. */
    private void rebuild() {
        offers.clear();
        Query q = query();
        if (deals != null) for (Offer o : pool) {
            if (q.accepts(o) && (deals.ready() ? deals.isDeal(o) : !deals.hides(o))) offers.add(o);
        }
        sort();
    }

    private void askUsual() {
        EditText price = field("Zwykła cena (zł)", InputType.TYPE_CLASS_NUMBER, 7);
        if (deals != null && deals.usual > 0) price.setText(String.valueOf(deals.usual / 100));
        price.setSelectAllOnFocus(true);
        price.setImeOptions(EditorInfo.IME_ACTION_DONE);
        FrameLayout box = new FrameLayout(this);
        box.setPadding(dp(24), dp(12), dp(24), 0);
        box.addView(price, new FrameLayout.LayoutParams(-1, dp(52)));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("Zwykła cena")
                .setMessage("Do tej ceny porównuję oferty. Popraw ją, jeśli wiesz, ile to naprawdę kosztuje.")
                .setView(box).setNegativeButton("Anuluj", null)
                .setPositiveButton("Porównaj", (d, w) -> setUsual(Math.max(0, number(price))));
        if (own > 0) b.setNeutralButton("Policz z ofert", (d, w) -> setUsual(0));
        b.show();
    }

    private void setUsual(int zl) {
        own = zl;
        ownFor = ownKey();
        for (SiteLoader l : loaders.values()) if (l.state == SiteLoader.State.LOADING) {
            search(); // jeszcze cos sie wczytuje, wiec zaczynamy od nowa z ta cena
            return;
        }
        current = limits(number(from), -1);
        phase = SAMPLING;
        judge();
    }

    private String dealStatus(boolean loading, boolean canMore, int reached) {
        if (phase == SAMPLING || deals == null) return "Krok 1 z 2: sprawdzam, ile to zwykle kosztuje… Ofert do porównania: " + sample.size() + ".";
        if (!deals.ready()) return "Za mało ofert, żeby policzyć zwykłą cenę (" + deals.count + "). Pokazuję wszystkie od najtańszej. Znasz cenę? Wpisz ją poniżej.";
        String from = own > 0 ? "" : " Zwykła cena policzona z " + deals.count + " ofert.";
        String mixed = deals.mixed() ? " Uwaga: pod tą nazwą są rzeczy w bardzo różnych cenach. Wpisz dokładny model, żeby porównanie było trafne." : "";
        if (loading) return "Krok 2 z 2: szukam tańszych niż zwykle… Okazje: " + offers.size() + "." + range(reached) + mixed;
        if (offers.isEmpty()) return "Teraz nic nie jest wyraźnie tańsze niż zwykle." + from + (canMore ? range(reached) : "") + " Możesz ustawić powiadomienie." + mixed;
        return "Okazje: " + offers.size() + ", każda co najmniej " + Deals.GOOD + "% tańsza niż zwykle." + from
                + (canMore ? range(reached) + " Kolejne pokaże przycisk na dole." : "") + mixed;
    }

    /** Sama nazwa konsoli, np. "Playstation 4", w ogolnej kategorii: szukamy konsol, a nie gier. */
    private void aim(String what) {
        consoles = (category == Category.ALL || category == Category.GAMES) && !what.equalsIgnoreCase(asked) && Consoles.isName(what);
        if (consoles) setCategory(Category.CONSOLES);
    }

    /** Wpisana nazwa; pusta, gdy nie ma w niej zadnej litery ani cyfry. */
    private String typed() {
        String s = text.getText().toString().trim();
        return Query.plain(s).replaceAll("[^\\p{L}\\p{N}]", "").isEmpty() ? "" : s;
    }

    private void chooseCategory() {
        List<Category> all = Category.under(null);
        Category main = category.parent == null ? category : category.parent;
        String[] names = new String[all.size()];
        for (int i = 0; i < names.length; i++) {
            names[i] = all.get(i).label + (Category.under(all.get(i)).isEmpty() ? "" : "  ›");
        }
        new AlertDialog.Builder(this).setTitle("Kategoria")
                .setSingleChoiceItems(names, all.indexOf(main), (d, i) -> {
                    d.dismiss();
                    if (Category.under(all.get(i)).isEmpty()) pick(all.get(i)); else chooseSub(all.get(i));
                }).setNegativeButton("Anuluj", null).show();
    }

    private void chooseSub(Category main) {
        List<Category> all = Category.under(main);
        all.add(0, main);
        String[] names = new String[all.size()];
        names[0] = "Wszystko";
        for (int i = 1; i < names.length; i++) names[i] = all.get(i).label;
        new AlertDialog.Builder(this).setTitle(main.label)
                .setSingleChoiceItems(names, all.indexOf(category), (d, i) -> {
                    d.dismiss();
                    pick(all.get(i));
                }).setNegativeButton("Wróć", (d, w) -> chooseCategory()).show();
    }

    private void pick(Category c) {
        asked = typed();
        setCategory(c);
        if (searched && (c != Category.ALL || !typed().isEmpty())) search();
    }

    private void setCategory(Category c) {
        category = c;
        prefs.edit().putString("category", c.name()).apply();
        categoryButton.setText(c == Category.ALL ? "Kategoria: wszystkie"
                : "Kategoria: " + (c.parent == null ? "" : c.parent.label + " › ") + c.label);
    }

    private Query query() {
        return new Query(category, typed(), number(from), number(to), skip.getText().toString(),
                on("allWords", true), on("hideBroken", true), on("shipping", true));
    }

    @Override public void onOffers(List<Offer> fresh) {
        if (!dealMode()) {
            offers.addAll(fresh);
            sort();
            return;
        }
        for (Offer o : fresh) if (known.add(o.site + ":" + o.id)) {
            pool.add(o);
            if (phase != HUNTING) sample.add(o);
        }
        if (deals != null) rebuild();
    }

    @Override public void onState(SiteLoader l) {
        if (checking == l && l.state != SiteLoader.State.CHECK && l.state != SiteLoader.State.ERROR) closeCheck();
        refresh();
        judgeSoon();
    }

    private void sort() {
        boolean fees = on("fees", false);
        Comparator<Offer> order = Comparator.comparingLong((Offer o) -> fees ? o.total : o.price).thenComparingLong(o -> o.total);
        if (dealMode() && deals != null && on("byPercent", false)) {
            order = Comparator.comparingInt((Offer o) -> -deals.percent(o)).thenComparing(order);
        }
        Collections.sort(offers, order);
        results.notifyDataSetChanged();
    }

    private void tapSite(Site s) {
        SiteLoader l = loaders.get(s);
        if (enabled(s) && l.state == SiteLoader.State.CHECK && l.blocked) {
            open(l.address());
        } else if (enabled(s) && l.state == SiteLoader.State.CHECK && !l.asks && l.failed < 2) {
            l.retry();
        } else if (enabled(s) && l.state == SiteLoader.State.CHECK) {
            openCheck(l);
        } else if (enabled(s) && (l.state == SiteLoader.State.ERROR || l.state == SiteLoader.State.CHANGED)) {
            l.retry();
        } else {
            boolean now = !enabled(s);
            prefs.edit().putBoolean("site_" + s.name(), now).apply();
            if (!now) {
                l.stop();
                offers.removeIf(o -> o.site == s);
                pool.removeIf(o -> o.site == s);
                known.removeIf(k -> k.startsWith(s + ":"));
                results.notifyDataSetChanged();
            } else if (searched && s.supports(current)) {
                launch(l);
            }
            refresh();
            judgeSoon();
        }
    }

    private void refresh() {
        boolean loading = false, canMore = false;
        int reached = Integer.MAX_VALUE, broken = 0;
        String problem = null;
        for (SiteLoader l : loaders.values()) {
            boolean on = enabled(l.site);
            String name = l.site.label;
            if (on) switch (l.state) {
                case LOADING: loading = true; name += " …"; break;
                case DONE: name += " " + (dealMode() ? shown(l.site) : l.matched); canMore |= !l.end; break;
                case CHECK:
                    if (l.blocked) {
                        name += " – w przeglądarce";
                        problem = l.site.label + " nie wpuszcza teraz aplikacji. Dotknij tutaj, żeby zobaczyć te wyniki w przeglądarce.";
                    } else if (l.asks) {
                        name += " – potwierdź";
                        problem = l.site.label + " prosi o potwierdzenie, że jesteś człowiekiem. Dotknij tutaj i zrób to na stronie, a szukanie ruszy dalej.";
                    } else if (l.failed < 2) {
                        name += " – ponów";
                        problem = l.site.label + ": strona się nie wczytała. Dotknij jego nazwy powyżej, żeby spróbować jeszcze raz.";
                    } else {
                        name += " – otwórz";
                        problem = l.site.label + ": strona znów się nie wczytała. Dotknij jego nazwy powyżej, żeby zobaczyć, co na niej jest.";
                    }
                    break;
                case CHANGED:
                    name += " – ponów";
                    problem = "Nie umiem odczytać strony " + l.site.label + ". Serwis mógł zmienić jej budowę.";
                    break;
                case ERROR:
                    name += " – ponów";
                    problem = "Brak połączenia z " + l.site.label + ". Sprawdź internet i dotknij jego nazwy.";
                    break;
                default: break;
            }
            if (on && searched && l.state != SiteLoader.State.IDLE) broken += l.broken;
            if (on && searched && !l.end && l.site.supports(current)) reached = Math.min(reached, l.reached());
            if (on && searched && !l.site.supports(current)) name += " – wpisz nazwę";
            TextView c = siteChips.get(l.site);
            c.setText(name);
            paint(c, on);
        }
        status.setTextColor(getColor(problem != null ? R.color.warn : R.color.muted));
        if (note != null && !loading) {
            status.setTextColor(getColor(R.color.text));
            status.setText(note);
        } else if (problem != null) status.setText(problem + (offers.isEmpty() ? "" : " Znalezione do tej pory: " + offers.size() + (loading ? ", szukam dalej…" : ".")));
        else if (searched && dealMode()) status.setText(dealStatus(loading, canMore, reached) + hint());
        else if (loading) status.setText((offers.isEmpty() ? "Szukam najniższych cen…" : "Znalezione: " + offers.size() + ". Szukam dalej…")
                + range(reached) + hint());
        else if (!searched) status.setText(dealMode() ? "Policzę, ile to zwykle kosztuje, i pokażę oferty tańsze o co najmniej " + Deals.GOOD + "%."
                : "Tylko oferty „kup teraz”, od najniższej ceny.");
        else if (offers.isEmpty()) status.setText("Brak pasujących ofert. Zmień cenę, skróć nazwę albo wyłącz „Wszystkie słowa w tytule”."
                + hidden(broken) + (canMore ? range(reached) : ""));
        else status.setText("Ofert: " + offers.size() + ", od najtańszej. Ceny bez dostawy."
                + (canMore ? range(reached) + " Droższe pokaże przycisk na dole." : current.to >= 0 ? " Cały zakres cen sprawdzony." : "")
                + (current.from < 0 ? " Widzisz same części? Wpisz cenę „Od zł”." : "") + hidden(broken) + hint());
        int count = Alerts.all(this).size();
        alertsButton.setText("Alerty (" + count + ")");
        alertsButton.setVisibility(count > 0 ? View.VISIBLE : View.GONE);
        brokenButton.setVisibility(searched && on("hideBroken", true) ? View.VISIBLE : View.GONE);
        boolean usual = dealMode() && searched && deals != null;
        usualButton.setVisibility(usual ? View.VISIBLE : View.GONE);
        if (usual) usualButton.setText(!deals.ready() ? "Wpisz zwykłą cenę" : (own > 0 ? "Twoja zwykła cena: " : "Zwykła cena: ok. ")
                + Offer.money(deals.usual / 100 * 100) + "  ✎");
        more.setText(dealMode() ? "Szukaj dalej" : "Pokaż droższe");
        more.setVisibility(searched && !loading && canMore && phase != SAMPLING ? View.VISIBLE : View.GONE);
    }

    private int shown(Site s) {
        int n = 0;
        for (Offer o : offers) if (o.site == s) n++;
        return n;
    }

    private String range(int reached) {
        if (current == null || current.to < 0 || reached <= 0 || reached >= current.to) return "";
        return " Sprawdzone do " + reached + " z " + current.to + " zł.";
    }

    private String hidden(int broken) {
        return broken > 0 ? " Ukryte uszkodzone: " + broken + "." : "";
    }

    private String hint() {
        if (category.isSoftware() && !offers.isEmpty()) return " Uwaga: klucze za kilka złotych mogą nie dawać ważnej licencji.";
        return consoles ? " Szukam samych konsol; gry są w kategorii „Gry”." : "";
    }

    private void loadMore() {
        for (SiteLoader l : loaders.values()) if (enabled(l.site)) l.more();
    }

    // ---------- alerty ----------

    private void newAlert() {
        String what = typed();
        if (what.isEmpty() && category == Category.ALL) {
            note = "Najpierw wpisz u góry, czego szukasz, albo wybierz kategorię.";
            refresh();
            return;
        }
        aim(what);
        if (Alerts.all(this).size() >= Alerts.MAX) {
            note = "Możesz mieć najwyżej " + Alerts.MAX + " alertów. Usuń któryś, żeby dodać nowy.";
            refresh();
            return;
        }
        EditText limit = field("Cena do (zł)", InputType.TYPE_CLASS_NUMBER, 7);
        boolean judged = dealMode() && deals != null && deals.ready() && searched;
        int bargain = judged ? (int) (deals.usual * (100 - Deals.GOOD) / 10_000) : -1;
        // W trybie okazji proponujemy cene, od ktorej to juz okazja.
        if (judged && (number(to) < 0 || number(to) > bargain)) limit.setText(String.valueOf(bargain)); else limit.setText(to.getText());
        limit.setSelectAllOnFocus(true);
        limit.setImeOptions(EditorInfo.IME_ACTION_DONE);
        FrameLayout box = new FrameLayout(this);
        box.setPadding(dp(24), dp(12), dp(24), 0);
        box.addView(limit, new FrameLayout.LayoutParams(-1, dp(52)));
        int low = judged ? Math.max(number(from), (int) (deals.usual * Deals.FLOOR / 10_000)) : number(from);
        AlertDialog d = new AlertDialog.Builder(this).setTitle("Powiadom o nowych")
                .setMessage("Dam znać, gdy pojawi się nowa oferta „" + query().name() + "”" + (low > 0 ? " od " + low + " zł" : "")
                        + " do podanej ceny. Użyję włączonych teraz serwisów i filtrów.")
                .setView(box).setNegativeButton("Anuluj", null).setPositiveButton("Zapisz", null).create();
        d.show();
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            int high = number(limit);
            if (high <= 0 || high < low) {
                limit.setError(high <= 0 ? "Podaj cenę" : "Cena musi być wyższa niż „od”");
                return;
            }
            Set<Site> sites = EnumSet.noneOf(Site.class);
            for (Site s : Site.values()) if (enabled(s) && s.supports(query())) sites.add(s);
            if (sites.isEmpty()) {
                limit.setError("Włącz co najmniej jeden serwis");
                return;
            }
            Alerts.add(this, new Alert(Alerts.nextId(this), new Query(category, what, low, high, skip.getText().toString(),
                    on("allWords", true), on("hideBroken", true), on("shipping", true)), sites));
            note = "Alert zapisany. Pominę oferty, które już są, i dam znać o nowych.";
            d.dismiss();
            refresh();
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
            }
        });
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] granted) {
        super.onRequestPermissionsResult(code, names, granted);
        if (granted.length > 0 && granted[0] != PackageManager.PERMISSION_GRANTED) {
            note = "Alert zapisany, ale powiadomienia są wyłączone. Włączysz je w oknie „Alerty”.";
            refresh();
        }
    }

    private void showAlerts() {
        List<Alert> all = Alerts.all(this);
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("Alerty (co ok. " + Alerts.MINUTES + " min)")
                .setAdapter(new ArrayAdapter<Alert>(this, android.R.layout.simple_list_item_2, android.R.id.text1, all) {
                    @Override public View getView(int i, View old, ViewGroup parent) {
                        View v = super.getView(i, old, parent);
                        Alert a = all.get(i);
                        ((TextView) v.findViewById(android.R.id.text1)).setText(a.query.name() + ", " + a.price());
                        ((TextView) v.findViewById(android.R.id.text2)).setText(
                                (a.checked == 0 ? "Czeka na pierwsze sprawdzenie" : "Sprawdzono: "
                                        + DateUtils.getRelativeTimeSpanString(a.checked, System.currentTimeMillis(), DateUtils.MINUTE_IN_MILLIS))
                                + (a.problem.isEmpty() ? "" : "\nNie udało się: " + a.problem + ". Wyszukaj to w aplikacji."));
                        return v;
                    }
                }, (d, i) -> alertMenu(all.get(i)))
                .setNegativeButton("Zamknij", null);
        if (!WatchJob.channel(this).areNotificationsEnabled()) {
            b.setPositiveButton("Włącz powiadomienia", (d, w) -> startActivity(
                    new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())));
        }
        b.show();
    }

    private void alertMenu(Alert a) {
        new AlertDialog.Builder(this).setTitle(a.query.name() + ", " + a.price())
                .setPositiveButton("Pokaż oferty", (d, w) -> apply(a))
                .setNegativeButton("Zamknij", null)
                .setNeutralButton("Usuń alert", (d, w) -> {
                    Alerts.remove(this, a.id);
                    note = "Alert „" + a.query.name() + "” usunięty.";
                    refresh();
                }).show();
    }

    /** Dotkniecie powiadomienia o kilku ofertach. */
    private void openAlert(Intent intent) {
        Alert a = intent == null ? null : Alerts.find(this, intent.getIntExtra(WatchJob.EXTRA_ALERT, -1));
        if (a != null) apply(a);
    }

    private void apply(Alert a) {
        prefs.edit().putBoolean("deals", false).apply(); // alert pokazuje wszystko do swojej ceny
        paintMode();
        text.setText(a.query.text);
        setCategory(a.query.category);
        asked = a.query.text;
        from.setText(a.query.from >= 0 ? String.valueOf(a.query.from) : "");
        to.setText(String.valueOf(a.query.to));
        skip.setText(a.query.skipText);
        SharedPreferences.Editor e = prefs.edit().putBoolean("allWords", a.query.allWords)
                .putBoolean("hideBroken", a.query.hideBroken).putBoolean("shipping", a.query.shippingOnly);
        for (Site s : Site.values()) e.putBoolean("site_" + s.name(), a.sites.contains(s));
        e.apply();
        for (String key : new String[]{"allWords", "hideBroken", "shipping"}) paint(optionChips.get(key), on(key, true));
        search();
    }

    // ---------- weryfikacja na stronie serwisu ----------

    private void openCheck(SiteLoader l) {
        checking = l;
        checkText.setText(l.site.label + ": jeśli strona prosi o potwierdzenie, zrób to tutaj. Gdy pokażą się oferty, wrócę do listy.");
        webs.setPadding(0, dp(84), 0, 0);
        webs.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        checkBar.setVisibility(View.VISIBLE);
        screen.setVisibility(View.GONE);
        l.show(true);
        if (Build.VERSION.SDK_INT >= 33) {
            back = this::closeCheck;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back);
        }
    }

    private void closeCheck() {
        if (checking == null) return;
        SiteLoader l = checking;
        checking = null;
        l.show(false);
        webs.setPadding(0, 0, 0, 0);
        webs.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        checkBar.setVisibility(View.GONE);
        screen.setVisibility(View.VISIBLE);
        if (Build.VERSION.SDK_INT >= 33 && back != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(back);
            back = null;
        }
        judgeSoon();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (checking != null) closeCheck(); else super.onBackPressed();
    }

    // ---------- historia ----------

    private void remember(String what) {
        List<String> all = past();
        all.removeIf(s -> s.equalsIgnoreCase(what));
        all.add(0, what);
        prefs.edit().putString("history", TextUtils.join("\n", all.subList(0, Math.min(HISTORY, all.size())))).apply();
        showHistory();
    }

    private List<String> past() {
        List<String> all = new ArrayList<>();
        for (String s : prefs.getString("history", "").split("\n")) if (!s.isEmpty()) all.add(s);
        return all;
    }

    private void showHistory() {
        history.removeAllViews();
        for (String s : past()) {
            TextView t = label(15, R.color.accent);
            t.setText(s);
            t.setSingleLine();
            t.setGravity(Gravity.CENTER_VERTICAL);
            t.setPadding(0, 0, dp(20), 0);
            t.setMinHeight(dp(48));
            t.setOnClickListener(v -> {
                text.setText(s);
                search();
            });
            history.addView(t);
        }
    }

    // ---------- lista ----------

    private static final class Row {
        ImageView image;
        TextView title, price, deal, total, meta;
    }

    private final class Results extends BaseAdapter {
        @Override public int getCount() { return offers.size(); }
        @Override public Offer getItem(int i) { return offers.get(i); }
        @Override public long getItemId(int i) { return i; }

        @Override public View getView(int i, View old, ViewGroup parent) {
            LinearLayout line = (LinearLayout) old;
            if (line == null) {
                line = row();
                line.setGravity(Gravity.TOP);
                line.setPadding(dp(16), dp(12), dp(16), dp(12));
                Row r = new Row();
                r.image = new ImageView(MainActivity.this);
                r.image.setScaleType(ImageView.ScaleType.CENTER_CROP);
                r.image.setBackgroundColor(getColor(R.color.line));
                r.image.setClipToOutline(true);
                r.image.setOutlineProvider(new ViewOutlineProvider() {
                    @Override public void getOutline(View v, Outline o) {
                        o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), dp(8));
                    }
                });
                line.addView(r.image, new LinearLayout.LayoutParams(dp(92), dp(92)));
                LinearLayout words = column();
                r.price = label(20, R.color.text);
                r.price.setTypeface(Typeface.DEFAULT_BOLD);
                r.deal = label(14, R.color.accent);
                r.deal.setTypeface(Typeface.DEFAULT_BOLD);
                r.total = label(13, R.color.muted);
                r.title = label(15, R.color.text);
                r.title.setMaxLines(2);
                r.title.setEllipsize(TextUtils.TruncateAt.END);
                r.meta = label(13, R.color.muted);
                r.meta.setMaxLines(2);
                r.meta.setEllipsize(TextUtils.TruncateAt.END);
                words.addView(r.price);
                words.addView(r.deal);
                words.addView(r.total);
                words.addView(r.title, margin(new LinearLayout.LayoutParams(-1, -2), 0, 2));
                words.addView(r.meta, margin(new LinearLayout.LayoutParams(-1, -2), 0, 4));
                line.addView(words, margin(new LinearLayout.LayoutParams(0, -2, 1), 12, 0));
                line.setTag(r);
            }
            Row r = (Row) line.getTag();
            Offer o = offers.get(i);
            r.price.setText(Offer.money(o.price));
            r.total.setText(Offer.money(o.total) + " z opłatą serwisu");
            r.total.setVisibility(o.total > o.price ? View.VISIBLE : View.GONE);
            int percent = dealMode() && deals != null ? deals.percent(o) : 0;
            r.deal.setVisibility(percent >= Deals.GOOD ? View.VISIBLE : View.GONE);
            if (percent >= Deals.GOOD) {
                boolean bad = Deals.isBroken(o), odd = percent >= 45 || bad;
                r.deal.setTextColor(getColor(odd ? R.color.warn : R.color.accent));
                String usually = Offer.money(deals.reference(o) / 100 * 100);
                r.deal.setText(bad && deals.againstWorking(o) ? "Uszkodzone. Sprawne zwykle ok. " + usually
                        : bad ? "Uszkodzone: −" + percent + "%, uszkodzone zwykle ok. " + usually
                        : (percent >= Deals.GREAT ? "Duża okazja: " : "") + "−" + percent + "%, " + (deals.isNew(o) ? "nowe zwykle ok. " : "zwykle ok. ") + usually
                        + (odd ? ". Bardzo tanio, sprawdź opis" : ""));
            }
            r.title.setText(o.title);
            StringBuilder m = new StringBuilder(o.site.label);
            if (!o.condition.isEmpty()) m.append(" · ").append(o.condition);
            if (!o.place.isEmpty()) m.append(" · ").append(o.place);
            r.meta.setText(m);
            r.meta.setCompoundDrawablePadding(dp(6));
            GradientDrawable dot = new GradientDrawable();
            dot.setShape(GradientDrawable.OVAL);
            dot.setColor(o.site.color);
            dot.setSize(dp(8), dp(8));
            r.meta.setCompoundDrawablesRelativeWithIntrinsicBounds(dot, null, null, null);
            images.into(r.image, o.image, dp(92));
            return line;
        }
    }

    // ---------- drobiazgi ----------

    private void open(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Nie ma aplikacji, która otworzy ten link.", Toast.LENGTH_LONG).show();
        }
    }

    private static int number(EditText e) {
        String s = e.getText().toString().trim();
        return s.isEmpty() ? -1 : Integer.parseInt(s);
    }

    private boolean on(String key, boolean def) { return prefs.getBoolean(key, def); }
    private boolean enabled(Site s) { return prefs.getBoolean("site_" + s.name(), true); }
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private LinearLayout row() {
        LinearLayout l = new LinearLayout(this);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    private LinearLayout column() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    private HorizontalScrollView scroll(View v) {
        HorizontalScrollView s = new HorizontalScrollView(this);
        s.setHorizontalScrollBarEnabled(false);
        s.addView(v);
        return s;
    }

    private LinearLayout.LayoutParams margin(LinearLayout.LayoutParams p, int start, int top) {
        p.setMarginStart(dp(start));
        p.topMargin = dp(top);
        return p;
    }

    private TextView label(int sp, int color) {
        TextView t = new TextView(this);
        t.setTextSize(sp);
        t.setTextColor(getColor(color));
        return t;
    }

    private EditText field(String hint, int type, int max) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setInputType(type);
        e.setSingleLine();
        e.setTextSize(16);
        e.setTextColor(getColor(R.color.text));
        e.setHintTextColor(getColor(R.color.muted));
        e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(max)});
        e.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        e.setPadding(dp(12), 0, dp(12), 0);
        e.setBackground(shape(getColor(R.color.surface), getColor(R.color.line)));
        return e;
    }

    private TextView button(String s, boolean strong) {
        TextView b = label(16, strong ? R.color.on_accent : R.color.accent);
        b.setText(s);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(18), 0, dp(18), 0);
        b.setBackground(ripple(shape(getColor(strong ? R.color.accent : R.color.surface),
                getColor(strong ? R.color.accent : R.color.line))));
        return b;
    }

    private TextView chip() {
        TextView c = label(14, R.color.text);
        c.setGravity(Gravity.CENTER);
        c.setSingleLine();
        c.setPadding(dp(14), 0, dp(14), 0);
        return c;
    }

    private View option(String key, String name) { return option(key, name, true); }

    private View option(String key, String name, boolean def) {
        TextView c = chip();
        c.setText(name);
        c.setLayoutParams(new LinearLayout.LayoutParams(-2, dp(48)));
        optionChips.put(key, c);
        paint(c, on(key, def));
        c.setOnClickListener(v -> {
            boolean now = !on(key, def);
            prefs.edit().putBoolean(key, now).apply();
            paint(c, now);
            if (key.equals("fees") || key.equals("byPercent")) sort();
            else if (searched) search();
        });
        return c;
    }

    private void paint(TextView c, boolean on) {
        c.setSelected(on);
        c.setTextColor(getColor(on ? R.color.on_accent : R.color.muted));
        c.setBackground(ripple(shape(getColor(on ? R.color.accent : R.color.bg), getColor(on ? R.color.accent : R.color.line))));
    }

    private GradientDrawable shape(int fill, int line) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(fill);
        g.setCornerRadius(dp(10));
        g.setStroke(dp(1), line);
        return g;
    }

    private RippleDrawable ripple(GradientDrawable g) {
        return new RippleDrawable(ColorStateList.valueOf(0x33808080), g, null);
    }
}
