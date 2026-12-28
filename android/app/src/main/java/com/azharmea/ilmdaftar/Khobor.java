package com.azharmea.ilmdaftar;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** অ্যাডমিনের খবর: নেট থাকলে কিছুক্ষণ পরপর দেখে, নতুন থাকলে নোটিফিকেশন। কে দেখছে তা সার্ভারকে জানানো হয় না, শুধু গোনা হয় */
public class Khobor extends JobService {
    static final int JOB = 77; static final String CH = "khobor", API = BuildConfig.PEEK ? BuildConfig.NEWS : MainActivity.HOME + "api/khobor";
    static SharedPreferences store(Context c) { return c.getSharedPreferences("khobor", Context.MODE_PRIVATE); }

    /** পাতা থেকে: চালু কি না, ভাষা, আর অ্যাপে যেটুকু দেখা হয়ে গেছে */
    static void set(Context c, boolean on, String lang, int seen) { SharedPreferences s = store(c); s.edit().putBoolean("on", on).putString("lang", lang).putInt("last", Math.max(seen, s.getInt("last", -1))).apply(); plan(c, s.getInt("every", 30)); Dak.topics(c, on, lang); }
    /** Google-এর ডাকে সোজা আসা খবর। শেষ দেখা নম্বর একই, তাই পরে নিজে দেখতে গিয়ে দ্বিতীয়বার দেখায় না */
    static synchronized void direct(Context c, JSONObject x) throws Exception {
        SharedPreferences s = store(c); int id = x.getInt("id"); if (id <= s.getInt("last", -1) || !s.getBoolean("on", true)) return; s.edit().putInt("last", id).apply(); if (!show(c, x, s.getString("lang", "bn"))) return;
        try { Thread.sleep((long) (Math.random() * 6000)); ask(API + "/shown", "{\"id\":" + id + "}"); } catch (Exception e) { /* সবাই একসাথে সার্ভারে না গিয়ে একটু ছড়িয়ে যায় */ }
    }

    static void plan(Context c, int every) {
        JobScheduler j = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE); if (!store(c).getBoolean("on", true)) { j.cancel(JOB); return; }
        long ms = Math.max(15, every) * 60000L; for (JobInfo x : j.getAllPendingJobs()) if (x.getId() == JOB && x.getIntervalMillis() == ms) return; // বারবার বসালে ঘড়ি নতুন করে শুরু হয়, তাই আগেরটাই থাকে
        j.schedule(new JobInfo.Builder(JOB, new ComponentName(c, Khobor.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(ms).setPersisted(true).build());
    }

    private volatile boolean stopped;
    @Override public boolean onStartJob(JobParameters p) { stopped = false; new Thread(() -> { try { look(this); } catch (Exception e) { android.util.Log.w("IlmDaftar", "khobor " + e); } if (!stopped) jobFinished(p, false); }).start(); return true; }
    @Override public boolean onStopJob(JobParameters p) { stopped = true; return false; }

    static synchronized void look(Context c) throws Exception {
        JSONObject r = new JSONObject(ask(API, null)); JSONArray l = r.getJSONArray("list"); SharedPreferences s = store(c); int last = s.getInt("last", -1), top = l.length() > 0 ? l.getJSONObject(0).getInt("id") : 0, every = r.optInt("every", 30);
        if (every != s.getInt("every", 30)) { s.edit().putInt("every", every).apply(); plan(c, every); }
        s.edit().putInt("last", Math.max(last, top)).apply(); if (last < 0 || top <= last || !s.getBoolean("on", true)) return; // প্রথমবার শুধু মনে রাখা, পুরনো খবর নয়
        JSONObject x = l.getJSONObject(0); if (!show(c, x, s.getString("lang", "bn"))) return;
        try { ask(API + "/shown", "{\"id\":" + top + "}"); } catch (Exception e) { /* গোনা না গেলেও ক্ষতি নেই */ }
    }

    private static String word(JSONObject o, String lang) { String v = o.optString(lang, ""); return v.isEmpty() ? o.optString("bn", "") : v; }

    static boolean show(Context c, JSONObject x, String lang) throws Exception {
        NotificationManager m = c.getSystemService(NotificationManager.class); if (Build.VERSION.SDK_INT >= 24 && !m.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) { m.createNotificationChannel(new NotificationChannel(CH, lang.equals("ar") ? "الأخبار" : lang.equals("en") ? "News" : "খবর", NotificationManager.IMPORTANCE_DEFAULT)); if (m.getNotificationChannel(CH).getImportance() == NotificationManager.IMPORTANCE_NONE) return false; }
        String a = word(x.getJSONObject("t"), lang), b = word(x.getJSONObject("b"), lang);
        // ইলমের বাক্সের পাঠ হলে চাপ দিলে সোজা সেই পাঠ খোলে, অন্য খবরে শুধু অ্যাপ
        Intent go = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); String k = x.optString("link", ""); if (k.matches("https://[\\w.-]+/ilm-\\d{1,9}")) go.setAction(Intent.ACTION_VIEW).setData(Uri.parse(MainActivity.HOME + k.substring(k.lastIndexOf('/') + 1)));
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c).setDefaults(Notification.DEFAULT_ALL);
        n.setSmallIcon(R.drawable.ic_news).setColor(0xFF1F2F8A).setContentTitle(a).setContentText(b).setStyle(new Notification.BigTextStyle().bigText(b)).setAutoCancel(true).setShowWhen(true).setWhen(x.optLong("at", System.currentTimeMillis()))
            .setContentIntent(PendingIntent.getActivity(c, 1000 + x.getInt("id"), go, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.notify(1000 + x.getInt("id"), n.build()); return true;
    }

    private static String ask(String url, String body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection(); h.setConnectTimeout(15000); h.setReadTimeout(15000); h.setRequestProperty("User-Agent", "IlmDaftarApp/" + BuildConfig.VERSION_NAME);
        try {
            if (body != null) { h.setRequestMethod("POST"); h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/json"); h.setRequestProperty("x-app", "1"); h.getOutputStream().write(body.getBytes(StandardCharsets.UTF_8)); }
            if (h.getResponseCode() != 200) throw new java.io.IOException("http " + h.getResponseCode()); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; try (InputStream i = h.getInputStream()) { for (int n; (n = i.read(b)) > 0 && o.size() < 262144; ) o.write(b, 0, n); } return o.toString("UTF-8");
        } finally { h.disconnect(); }
    }
}
