package com.azharmea.ilmdaftar;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import org.json.JSONObject;

/** অ্যাপের ভেতরেই আপডেট: নামায়, ছাপ (sha256), সই ও সংখ্যা মেলায়, তারপর Android-কে বসাতে দেয়। Play Store-এর সংস্করণে এটি থাকে না */
public class Update extends BroadcastReceiver {
    static final String DONE = "com.azharmea.ilmdaftar.PUT", BASE = BuildConfig.PEEK ? BuildConfig.NEWS.replace("api/khobor", "") : MainActivity.HOME; private static volatile boolean busy;

    static boolean store(Context c) {
        if (BuildConfig.STORE) return true; try { String p = Build.VERSION.SDK_INT >= 30 ? c.getPackageManager().getInstallSourceInfo(c.getPackageName()).getInstallingPackageName() : c.getPackageManager().getInstallerPackageName(c.getPackageName()); return "com.android.vending".equals(p); } catch (Exception e) { return false; }
    }
    static void start(MainActivity m) {
        if (store(m) || busy) return;
        if (Build.VERSION.SDK_INT >= 26 && !m.getPackageManager().canRequestPackageInstalls()) { m.go(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + m.getPackageName()))); m.tell("apk", "\"allow\""); return; }
        busy = true; new Thread(() -> { try { put(m, get(m)); m.tell("apk", "\"wait\""); } catch (Exception e) { android.util.Log.w("IlmDaftar", "update " + e); m.tell("apk", "\"bad\""); } busy = false; }).start();
    }
    private static HttpURLConnection open(String u) throws Exception { HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection(); h.setConnectTimeout(20000); h.setReadTimeout(30000); h.setUseCaches(false); if (h.getResponseCode() != 200) throw new java.io.IOException("http " + h.getResponseCode()); return h; }

    private static File get(MainActivity m) throws Exception {
        JSONObject j; HttpURLConnection h = open(BASE + "apk.json"); try (InputStream i = h.getInputStream()) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; for (int n; (n = i.read(b)) > 0 && o.size() < 65536; ) o.write(b, 0, n); j = new JSONObject(o.toString("UTF-8")); }
        int code = j.getInt("code"); String sha = j.getString("sha"); long size = j.getLong("size"); if (code <= BuildConfig.VERSION_CODE || size <= 0 || size > 80000000L) throw new Exception("old");
        File d = new File(m.getCacheDir(), "up"); d.mkdirs(); File f = new File(d, "new.apk"); MessageDigest md = MessageDigest.getInstance("SHA-256"); long got = 0; int said = -1; h = open(BASE + "ilm-daftar.apk");
        try (InputStream i = h.getInputStream(); OutputStream o = new FileOutputStream(f)) { byte[] b = new byte[65536]; for (int n; (n = i.read(b)) > 0; ) { got += n; if (got > size) throw new Exception("size"); o.write(b, 0, n); md.update(b, 0, n); int p = (int) (got * 100 / size); if (p != said && p < 100) { said = p; m.tell("apk", String.valueOf(p)); } } }
        StringBuilder x = new StringBuilder(); for (byte y : md.digest()) x.append(String.format("%02x", y)); if (got != size || !x.toString().equals(sha)) throw new Exception("sha");
        // ছাপ মিললেও দেখা হয় এটি আমাদেরই সই করা, আর সত্যিই নতুন
        PackageManager pm = m.getPackageManager(); PackageInfo a = pm.getPackageArchiveInfo(f.getPath(), 0);
        if (a == null || !m.getPackageName().equals(a.packageName) || a.versionCode <= BuildConfig.VERSION_CODE) throw new Exception("pkg");
        Signature[] p = signs(pm, f), q = signs(pm, null); if (p == null || p.length == 0 || !Arrays.equals(p, q)) throw new Exception("sign"); return f;
    }
    /** f null হলে বসানো অ্যাপের সই। Android 9 ফাইলের সই নতুন পথে দেয় না (null), তাই ১০-এর নিচে দুটোই পুরনো পথে */
    @SuppressWarnings("deprecation") private static Signature[] signs(PackageManager pm, File f) throws Exception {
        boolean n = Build.VERSION.SDK_INT >= 29; int fl = n ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES; PackageInfo i = f != null ? pm.getPackageArchiveInfo(f.getPath(), fl) : pm.getPackageInfo(BuildConfig.APPLICATION_ID, fl);
        return i == null ? null : n ? i.signingInfo == null ? null : i.signingInfo.getApkContentsSigners() : i.signatures;
    }

    private static void put(MainActivity m, File f) throws Exception {
        m.tell("apk", "100"); PackageInstaller pi = m.getPackageManager().getPackageInstaller(); for (PackageInstaller.SessionInfo s : pi.getMySessions()) try { pi.abandonSession(s.getSessionId()); } catch (RuntimeException e) { /* আগেই শেষ */ }
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); p.setAppPackageName(m.getPackageName()); p.setSize(f.length()); if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED); // এই অ্যাপ নিজে একবার বসানোর পর Android 12+ আর জিজ্ঞেস করে না
        int id = pi.createSession(p); try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream i = new FileInputStream(f); OutputStream o = s.openWrite("a", 0, f.length())) { byte[] b = new byte[65536]; for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n); s.fsync(o); }
            Khobor.store(m).edit().putBoolean("updating", true).apply();
            s.commit(PendingIntent.getBroadcast(m, id, new Intent(m, Update.class).setAction(DONE), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
        }
    }
    @SuppressWarnings("deprecation") @Override public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) { new File(c.getCacheDir(), "up/new.apk").delete(); if (Khobor.store(c).getBoolean("updating", false)) { Khobor.store(c).edit().remove("updating").apply(); fresh(c); } return; }
        if (!DONE.equals(i.getAction())) return; int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE); MainActivity m = MainActivity.last;
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) { Intent q = i.getParcelableExtra(Intent.EXTRA_INTENT); if (q != null) try { if (m != null) m.startActivity(q); else c.startActivity(q.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (RuntimeException e) { android.util.Log.w("IlmDaftar", "update " + e); } }
        else if (st != PackageInstaller.STATUS_SUCCESS) { Khobor.store(c).edit().remove("updating").apply(); android.util.Log.w("IlmDaftar", "update " + st + " " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)); if (m != null) m.tell("apk", "\"bad\""); }
    }
    /** বসানোর সময় Android অ্যাপটি বন্ধ করে দেয়; তাই চাপ দিয়ে ফিরে আসার পথ রাখা হয় */
    private static void fresh(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class); String l = Khobor.store(c).getString("lang", "bn"); if (Build.VERSION.SDK_INT >= 26) m.createNotificationChannel(new NotificationChannel(Khobor.CH, l.equals("ar") ? "الأخبار" : l.equals("en") ? "News" : "খবর", NotificationManager.IMPORTANCE_DEFAULT));
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, Khobor.CH) : new Notification.Builder(c);
        m.notify(900, n.setSmallIcon(R.drawable.ic_news).setColor(0xFF1F2F8A).setContentTitle(l.equals("ar") ? "تم تحديث دفتر العلم" : l.equals("en") ? "Ilm Daftar is updated" : "ইলম দফতর আপডেট হয়েছে").setContentText(l.equals("ar") ? "اضغط لفتحه" : l.equals("en") ? "Tap to open" : "চাপ দিয়ে খুলুন").setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, 4, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
    }
}
