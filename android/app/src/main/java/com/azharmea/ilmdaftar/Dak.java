package com.azharmea.ilmdaftar;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.net.Uri;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.ArrayList;
import java.util.Map;
import org.json.JSONObject;

/** Google-এর ডাক: অ্যাপ বন্ধ থাকলেও সঙ্গে সঙ্গে আসে। দুই রকম: পাকা নোটের খবর, আর অ্যাডমিনের খবর */
public class Dak extends FirebaseMessagingService {
    static final String CH = "paka", LOW = "paka-q", TAG = "paka"; private static final String[] LANGS = { "bn", "en", "ar" };

    /** Firebase-এর পরিচয় ছাড়া বানানো APK-তে সব চুপচাপ বাদ যায় */
    static boolean ready(Context c) { try { return !FirebaseApp.getApps(c).isEmpty() || FirebaseApp.initializeApp(c) != null; } catch (RuntimeException e) { return false; } }

    static void token(MainActivity m) {
        if (!ready(m)) { m.tell("token", "null"); return; }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> m.tell("token", t.isSuccessful() && t.getResult() != null ? JSONObject.quote(t.getResult()) : "null"));
    }
    /** অ্যাডমিনের খবর ভাষা ধরে আসে; একই ভাষায় আগে যোগ দেওয়া থাকলে আর কিছু করতে হয় না */
    static void topics(Context c, boolean on, String lang) {
        String want = on ? lang : ""; android.content.SharedPreferences s = Khobor.store(c); if (want.equals(s.getString("topic", null)) || !ready(c)) return;
        ArrayList<com.google.android.gms.tasks.Task<Void>> l = new ArrayList<>(); FirebaseMessaging f = FirebaseMessaging.getInstance();
        for (String x : LANGS) if (x.equals(want)) l.add(f.subscribeToTopic("khobor-" + x)); else if (x.equals(s.getString("topic", null))) l.add(f.unsubscribeFromTopic("khobor-" + x));
        com.google.android.gms.tasks.Tasks.whenAll(l).addOnSuccessListener(v -> s.edit().putString("topic", want).apply());
    }
    @Override public void onNewToken(String t) { Khobor.store(this).edit().remove("topic").apply(); } // নতুন ঠিকানা অ্যাপ খুললেই পাতা সার্ভারকে জানায়

    @Override public void onMessageReceived(RemoteMessage r) {
        Map<String, String> d = r.getData();
        try {
            if ("khobor".equals(d.get("k"))) Khobor.direct(this, new JSONObject(d.get("x")));
            else if ("paka".equals(d.get("k"))) {
                MainActivity a = MainActivity.front; if (a != null) { a.tell("dak", new JSONObject().put("book", or(d, "book")).put("t", or(d, "t")).put("b", or(d, "b")).toString()); if (!or(d, "book").isEmpty()) return; }
                show(this, or(d, "book"), or(d, "t"), or(d, "b"), d.containsKey("at") ? Long.parseLong(d.get("at")) : System.currentTimeMillis(), "1".equals(d.get("quiet")));
            }
        } catch (Exception e) { android.util.Log.w("IlmDaftar", "dak " + e); }
    }
    private static String or(Map<String, String> d, String k) { String v = d.get(k); return v == null ? "" : v; }

    static void show(Context c, String book, String t, String b, long at, boolean quiet) {
        NotificationManager m = c.getSystemService(NotificationManager.class); String lang = Khobor.store(c).getString("lang", "bn"); int id = book.hashCode();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel h = new NotificationChannel(CH, lang.equals("ar") ? "الدفتر الموثّق" : lang.equals("en") ? "Sealed ledger" : "পাকা নোট", NotificationManager.IMPORTANCE_HIGH); h.enableVibration(true); h.enableLights(true); h.setLightColor(0xFF1F2F8A); h.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE); m.createNotificationChannel(h);
            m.createNotificationChannel(new NotificationChannel(LOW, lang.equals("ar") ? "تذكير" : lang.equals("en") ? "Reminders" : "মনে করানো", NotificationManager.IMPORTANCE_LOW));
        }
        // একই খাতার আগের না-দেখা খবরের নিচে নতুনটি যোগ হয়, আলাদা আলাদা সারি জমে না
        ArrayList<CharSequence> l = new ArrayList<>(); for (StatusBarNotification n : m.getActiveNotifications()) if (TAG.equals(n.getTag()) && n.getId() == id) { CharSequence[] o = n.getNotification().extras.getCharSequenceArray("ilm.lines"); if (o != null) for (CharSequence x : o) l.add(x); }
        l.add(b); while (l.size() > 6) l.remove(0);
        Notification.InboxStyle st = new Notification.InboxStyle(); for (CharSequence x : l) st.addLine(x);
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (book.matches("[\\w-]{16,64}")) i.setAction(Intent.ACTION_VIEW).setData(Uri.parse(MainActivity.HOME + "p-" + book));
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, quiet ? LOW : CH) : new Notification.Builder(c).setPriority(quiet ? Notification.PRIORITY_LOW : Notification.PRIORITY_HIGH).setDefaults(quiet ? 0 : Notification.DEFAULT_ALL);
        n.setSmallIcon(R.drawable.ic_news).setLargeIcon(face(t)).setColor(0xFF1F2F8A).setContentTitle(t).setContentText(b).setStyle(l.size() > 1 ? st : new Notification.BigTextStyle().bigText(b)).setNumber(l.size()).setCategory(Notification.CATEGORY_MESSAGE).setAutoCancel(true).setShowWhen(true).setWhen(at)
            .setContentIntent(PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).getExtras().putCharSequenceArray("ilm.lines", l.toArray(new CharSequence[0]));
        m.notify(TAG, id, n.build());
    }
    /** নামের প্রথম অক্ষরের গোল ছবি; বাংলা যুক্তাক্ষর ভাঙে না */
    private static Bitmap face(String t) {
        java.text.BreakIterator w = java.text.BreakIterator.getCharacterInstance(); t = t.trim(); w.setText(t); int e = w.next(); String a = e > 0 ? t.substring(0, e) : "?";
        Bitmap b = Bitmap.createBitmap(128, 128, Bitmap.Config.ARGB_8888); Canvas c = new Canvas(b); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(0xFF1F2F8A); c.drawCircle(64, 64, 64, p); p.setColor(Color.WHITE); p.setTextSize(60); p.setTextAlign(Paint.Align.CENTER); Paint.FontMetrics f = p.getFontMetrics(); c.drawText(a, 64, 64 - (f.ascent + f.descent) / 2, p); return b;
    }
    static void clear(Context c, String book) { c.getSystemService(NotificationManager.class).cancel(TAG, book.hashCode()); }

    /** অটোস্টার্টের পাতা একেক কোম্পানির একেক জায়গায়; না পেলে অ্যাপের নিজের সেটিং */
    static void autostart(MainActivity m) {
        String[][] l = { { "com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity" }, { "com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity" }, { "com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity" }, { "com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity" }, { "com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity" }, { "com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager" }, { "com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity" }, { "com.transsion.phonemanager", "com.itel.autobootmanager.activity.AutoBootMgrActivity" } };
        for (String[] x : l) try { m.startActivity(new Intent().setClassName(x[0], x[1])); return; } catch (RuntimeException e) { /* এই ফোনে নেই */ }
        m.go(m.details());
    }
}
