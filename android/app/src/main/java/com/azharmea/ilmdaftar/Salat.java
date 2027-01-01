package com.azharmea.ilmdaftar;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * নামাজের নোটিফিকেশন। সময়ের হিসাব পাতায় হয় (src/salat.js), এখানে ৯০ দিনের তালিকা জমা থাকে।
 * একবারে শুধু পরের ওয়াক্তের ঘণ্টা বসানো হয়; সেটা বাজলে তার পরেরটা। ফোন চালু হলে বা ঘড়ি বদলালে আবার বসে।
 */
public class Salat extends BroadcastReceiver {
    static final String RING = "com.azharmea.ilmdaftar.RING", TEST = "com.azharmea.ilmdaftar.TEST", CH = "salat";
    static SharedPreferences store(Context c) { return c.getSharedPreferences("salat", Context.MODE_PRIVATE); }

    static void save(Context c, String json) { store(c).edit().putString("plan", json).apply(); arm(c, json); }

    static boolean exact(Context c) { return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms(); }

    static void at(Context c, long t, Intent i, int id) {
        PendingIntent p = PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager a = c.getSystemService(AlarmManager.class); a.cancel(p); if (t <= 0) return;
        try { if (exact(c)) { a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); return; } } catch (SecurityException e) { /* অনুমতি এইমাত্র তুলে নেওয়া হয়েছে */ }
        a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
    }

    static void arm(Context c, String json) {
        Intent i = new Intent(c, Salat.class).setAction(RING); long when = 0, now = System.currentTimeMillis();
        try {
            JSONArray L = new JSONObject(json).getJSONArray("items");
            for (int k = 0; k < L.length(); k++) { JSONArray x = L.getJSONArray(k); if (x.getLong(0) > now + 500) { when = x.getLong(0); i.putExtra("t", when).putExtra("a", x.getString(1)).putExtra("b", x.getString(2)); break; } }
        } catch (Exception e) { when = 0; }
        at(c, when, i, 1);
    }

    static void test(Context c, String a, String b) { at(c, System.currentTimeMillis() + 10000, new Intent(c, Salat.class).setAction(TEST).putExtra("a", a).putExtra("b", b), 2); }

    static void channel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return; String name = "নামাজের সময়";
        try { name = new JSONObject(store(c).getString("plan", "{}")).optString("ch", name); } catch (Exception e) { /* পুরনো নামই থাকবে */ }
        NotificationChannel n = new NotificationChannel(CH, name, NotificationManager.IMPORTANCE_HIGH); n.enableVibration(true); n.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }

    static void show(Context c, String a, String b, int id) {
        channel(c);
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
        n.setSmallIcon(R.drawable.ic_note).setColor(0xFF141E56).setContentTitle(a).setContentText(b).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC).setShowWhen(true)
            .setContentIntent(PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if (Build.VERSION.SDK_INT >= 26) n.setTimeoutAfter(3 * 3600000L); // পুরনো ওয়াক্তের খবর নিজে সরে যায়
        try { c.getSystemService(NotificationManager.class).notify(id, n.build()); } catch (SecurityException e) { /* অনুমতি নেই */ }
    }

    @Override public void onReceive(Context c, Intent i) { String wh = i.getAction(); if (Intent.ACTION_BOOT_COMPLETED.equals(wh) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(wh)) Chalu.park(c);
        String a = i.getAction();
        if (TEST.equals(a)) { show(c, i.getStringExtra("a"), i.getStringExtra("b"), 2); return; }
        // ফোন বন্ধ থাকলে বা ঘুমিয়ে থাকলে অনেক পরে আসা খবর ভুল বোঝায়, তাই আধা ঘণ্টার বেশি পুরনো হলে দেখানো হয় না
        if (RING.equals(a) && System.currentTimeMillis() - i.getLongExtra("t", 0) < 30 * 60000L) show(c, i.getStringExtra("a"), i.getStringExtra("b"), 1);
        arm(c, store(c).getString("plan", "{}"));
    }
}
