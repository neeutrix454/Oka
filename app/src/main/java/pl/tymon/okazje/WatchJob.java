package pl.tymon.okazje;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.util.Log;
import android.widget.FrameLayout;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** Sprawdza alerty w tle, jeden po drugim, i powiadamia o nowych ofertach. */
public class WatchJob extends JobService implements SiteLoader.Listener {
    static final String CHANNEL = "okazje", EXTRA_ALERT = "alert";

    private final Map<Site, SiteLoader> loaders = new EnumMap<>(Site.class);
    private final List<Offer> found = new ArrayList<>();
    private JobParameters running;
    private Alert alert;
    private long began;

    @Override public boolean onStartJob(JobParameters p) {
        if (running != null) return false; // trwajace sprawdzanie obejmie tez nowo dodany alert
        running = p;
        began = System.currentTimeMillis();
        FrameLayout holder = new FrameLayout(this);
        String script = SiteLoader.readScript(this);
        for (Site s : Site.values()) loaders.put(s, new SiteLoader(s, holder, script, this));
        next();
        return running != null;
    }

    @Override public boolean onStopJob(JobParameters p) {
        if (running == null || p.getJobId() != running.getJobId()) return false;
        close();
        return true; // dokonczymy pozniej, zaczynajac od najdawniej sprawdzanych
    }

    @Override public void onDestroy() {
        close();
        super.onDestroy();
    }

    private void close() {
        running = null;
        alert = null;
        for (SiteLoader l : loaders.values()) l.destroy();
        loaders.clear();
    }

    private void next() {
        found.clear();
        alert = null;
        Alert oldest = null;
        for (Alert a : Alerts.all(this)) {
            if (a.checked < began && (oldest == null || a.checked < oldest.checked)) oldest = a;
        }
        if (oldest == null) {
            JobParameters done = running;
            close();
            jobFinished(done, false);
            return;
        }
        Alert now = oldest;
        // Najpierw wszystkie w stan "laduje", zeby szybki blad jednego serwisu nie zakonczyl sprawdzania.
        for (Site s : now.sites) loaders.get(s).watch(now.query, !now.ready.contains(s));
        alert = now;
        finishIfReady();
    }

    @Override public void onOffers(List<Offer> offers) {
        found.addAll(offers);
    }

    @Override public void onState(SiteLoader l) {
        if (alert != null) finishIfReady();
    }

    private void finishIfReady() {
        for (Site s : alert.sites) if (loaders.get(s).state == SiteLoader.State.LOADING) return;
        Alert a = alert;
        alert = null;
        List<Offer> fresh = new ArrayList<>();
        for (Offer o : found) if (a.isNew(o)) fresh.add(o);
        StringBuilder problem = new StringBuilder(), log = new StringBuilder();
        for (Site s : a.sites) {
            SiteLoader l = loaders.get(s);
            log.append(' ').append(s).append('=').append(l.state).append('/').append(l.matched);
            if (l.state == SiteLoader.State.DONE) a.ready.add(s);
            else problem.append(problem.length() == 0 ? "" : ", ").append(s.label);
        }
        a.problem = problem.toString();
        a.checked = System.currentTimeMillis();
        Log.i("Okazje", "alert " + a.id + " „" + a.query.name() + "” " + a.price() + ":" + log + ", nowe " + fresh.size());
        if (Alerts.find(this, a.id) != null) {
            Alerts.update(this, a);
            if (!fresh.isEmpty()) tell(a, fresh);
        }
        // Osobno, bo jestesmy w srodku wywolania z SiteLoader.
        new Handler(getMainLooper()).post(() -> {
            if (running != null) next();
        });
    }

    private void tell(Alert a, List<Offer> fresh) {
        fresh.sort((x, y) -> Long.compare(x.price, y.price));
        Offer best = fresh.get(0);
        Notification.Builder b = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.icon_bg)).setAutoCancel(true);
        Intent tap;
        if (fresh.size() == 1) {
            String where = best.site.label + (best.condition.isEmpty() ? "" : " · " + best.condition)
                    + (best.place.isEmpty() ? "" : " · " + best.place);
            b.setContentTitle(Offer.money(best.price) + " – " + best.title).setContentText(where)
                    .setStyle(new Notification.BigTextStyle().bigText(best.title + "\n" + where));
            tap = new Intent(Intent.ACTION_VIEW, Uri.parse(best.url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        } else {
            Notification.InboxStyle lines = new Notification.InboxStyle();
            for (Offer o : fresh.subList(0, Math.min(6, fresh.size()))) {
                lines.addLine(Offer.money(o.price) + " – " + o.title + " (" + o.site.label + ")");
            }
            b.setContentTitle("Nowe oferty (" + fresh.size() + "): " + a.query.name())
                    .setContentText("Najtańsza: " + Offer.money(best.price) + " – " + best.title).setStyle(lines);
            tap = new Intent(this, MainActivity.class).putExtra(EXTRA_ALERT, a.id)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        }
        String tag = a.id + ":" + best.site + ":" + best.id;
        b.setContentIntent(PendingIntent.getActivity(this, tag.hashCode(), tap,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        channel(this).notify(tag, a.id, b.build());
    }

    static NotificationManager channel(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel(CHANNEL, "Nowe okazje", NotificationManager.IMPORTANCE_DEFAULT));
        return m;
    }
}
