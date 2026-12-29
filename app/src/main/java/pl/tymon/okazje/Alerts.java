package pl.tymon.okazje;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;

import java.util.ArrayList;
import java.util.List;

/** Lista alertow w pamieci telefonu i plan sprawdzania w tle. */
final class Alerts {
    static final int MAX = 5, MINUTES = 30;
    private static final int PERIODIC = 1, NOW = 2;

    private Alerts() { }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("alerty", Context.MODE_PRIVATE);
    }

    static List<Alert> all(Context c) {
        List<Alert> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs(c).getString("lista", "[]"));
            for (int i = 0; i < a.length(); i++) out.add(Alert.fromJson(a.getJSONObject(i)));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        return out;
    }

    static Alert find(Context c, int id) {
        for (Alert a : all(c)) if (a.id == id) return a;
        return null;
    }

    static int nextId(Context c) {
        int id = prefs(c).getInt("numer", 0) + 1;
        prefs(c).edit().putInt("numer", id).apply();
        return id;
    }

    static void add(Context c, Alert alert) {
        List<Alert> all = all(c);
        all.add(alert);
        save(c, all);
        schedule(c);
        scheduler(c).schedule(new JobInfo.Builder(NOW, new ComponentName(c, WatchJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
    }

    /** Zapisuje wynik sprawdzenia, o ile alert nie zostal w miedzyczasie usuniety. */
    static void update(Context c, Alert alert) {
        List<Alert> all = all(c);
        for (int i = 0; i < all.size(); i++) if (all.get(i).id == alert.id) all.set(i, alert);
        save(c, all);
    }

    static void remove(Context c, int id) {
        List<Alert> all = all(c);
        all.removeIf(a -> a.id == id);
        save(c, all);
        schedule(c);
    }

    /** Pilnuje, zeby sprawdzanie dzialalo tylko wtedy, gdy sa alerty. */
    static void schedule(Context c) {
        JobScheduler s = scheduler(c);
        if (all(c).isEmpty()) {
            s.cancelAll();
        } else if (s.getPendingJob(PERIODIC) == null) {
            s.schedule(new JobInfo.Builder(PERIODIC, new ComponentName(c, WatchJob.class))
                    .setPeriodic(MINUTES * 60_000L)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPersisted(true).build());
        }
    }

    private static JobScheduler scheduler(Context c) {
        return (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
    }

    private static void save(Context c, List<Alert> all) {
        JSONArray a = new JSONArray();
        try {
            for (Alert x : all) a.put(x.toJson());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        prefs(c).edit().putString("lista", a.toString()).commit();
    }
}
