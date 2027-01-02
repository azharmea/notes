package com.azharmea.ilmdaftar;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** পাতা (src/native.js) যা যা ফোনের কাছে চায়। শুধু নিজের ঠিকানার পাতা থেকেই ডাকা যায়, কারণ অন্য ঠিকানা এখানে খোলেই না। */
class Bridge {
    private final MainActivity m; private File file; private FileOutputStream out; private String mime = "", note;
    Bridge(MainActivity m) { this.m = m; }

    @JavascriptInterface public String info() {
        boolean n = (Build.VERSION.SDK_INT < 24 || m.getSystemService(NotificationManager.class).areNotificationsEnabled()), b = m.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(m.getPackageName());
        return "{\"code\":" + BuildConfig.VERSION_CODE + ",\"name\":\"" + BuildConfig.VERSION_NAME + "\",\"notif\":" + n + ",\"exact\":" + Salat.exact(m) + ",\"battery\":" + b + ",\"push\":" + Dak.ready(m) + ",\"store\":" + Update.store(m) + "}";
    }
    @JavascriptInterface public String pending() { String c = m.login; m.login = null; return c == null ? "" : c; }
    @JavascriptInterface public String link() { String p = m.aya; m.aya = null; return p == null ? "" : p; }
    @JavascriptInterface public void news(boolean on, String lang, int seen) { Khobor.set(m, on, lang, seen); }
    @JavascriptInterface public void pushToken() { Dak.token(m); }
    @JavascriptInterface public void clear(String book) { Dak.clear(m, book); }
    @JavascriptInterface public void autostart() { m.runOnUiThread(() -> Dak.autostart(m)); }
    @JavascriptInterface public void update() { m.runOnUiThread(() -> Update.start(m)); }
    @JavascriptInterface public void schedule(String json) { Salat.save(m, json); }
    @JavascriptInterface public void test(String a, String b) { Salat.test(m, a, b); }
    @JavascriptInterface public void bars(int r, int g, int b, int r2, int g2, int b2) { m.runOnUiThread(() -> m.bars(0xFF000000 | r << 16 | g << 8 | b, 0xFF000000 | r2 << 16 | g2 << 8 | b2)); }
    @JavascriptInterface public void full(boolean on) { m.runOnUiThread(() -> m.full(on)); }
    /** পর্দা নিজে না নেভা; ফোনের বার লুকায় না */
    @JavascriptInterface public void awake(boolean on) { m.runOnUiThread(() -> m.awake(on)); }
    @JavascriptInterface public void media(String title, String sub, boolean on) { m.runOnUiThread(() -> Chalu.show(m, title, sub, on)); }
    /** ভল্ট: আলাদা প্রসেসের আলাদা জানালা, এখানকার কিছুই সেখানে যায় না, শুধু তিনটি লেখা */
    // Android 8.1 বা তার আগে দুই প্রসেসের তথ্য আলাদা রাখা যায় না, তাই সেখানে ব্রাউজারে খোলে
    @JavascriptInterface public void vault(String back, String title, String off) { m.runOnUiThread(() -> { if (Build.VERSION.SDK_INT < 28) m.outside(Uri.parse(Vault.HOME)); else m.startActivity(new android.content.Intent(m, Vault.class).putExtra("back", back).putExtra("title", title).putExtra("off", off)); }); }
    @JavascriptInterface public void park(String title, String sub) { Chalu.keep(m.getApplicationContext(), title, sub); }
    @JavascriptInterface public void mediaOff() { m.runOnUiThread(() -> Chalu.off(m)); }
    @JavascriptInterface public void openUrl(String u) { m.runOnUiThread(() -> m.outside(Uri.parse(u))); }
    @JavascriptInterface public void contact() { m.runOnUiThread(m::contact); }
    @JavascriptInterface public void print(String title) { m.runOnUiThread(() -> m.print(title)); }

    @JavascriptInterface public void askNotif() {
        m.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 33 && !m.asked()) m.requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, MainActivity.NOTIF);
            else { m.go(Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, m.getPackageName()) : m.details()); m.tell("notif", "false"); }
        });
    }
    @JavascriptInterface public void askExact() { m.runOnUiThread(() -> { if (Build.VERSION.SDK_INT >= 31) m.go(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + m.getPackageName()))); }); }
    @JavascriptInterface public void askBattery() { m.runOnUiThread(() -> m.go(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))); }

    @JavascriptInterface public void shareText(String title, String text) { m.runOnUiThread(() -> m.go(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text), null))); }

    @JavascriptInterface public synchronized void fileStart(String name, String type) throws Exception {
        File d = new File(m.getCacheDir(), "out"); d.mkdirs(); File[] old = d.listFiles(); if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete();
        name = name.replaceAll("[/\\\\\\x00-\\x1f]", " ").trim(); if (name.isEmpty() || name.startsWith(".")) name = "note" + name;
        if (out != null) out.close(); mime = type; file = new File(d, name); out = new FileOutputStream(file);
    }
    /** ছবির সঙ্গে যে লেখা যাবে (আয়াতের লিঙ্ক); শুধু পরের একটি শেয়ারের জন্য */
    @JavascriptInterface public synchronized void fileNote(String s) { note = s; }
    @JavascriptInterface public synchronized void filePart(String b64) throws Exception { if (out != null) out.write(Base64.decode(b64, Base64.DEFAULT)); }
    @JavascriptInterface public synchronized boolean fileEnd(String how) {
        try {
            if (out == null) return false; out.close(); out = null;
            if (how.equals("save") && Build.VERSION.SDK_INT >= 29) { // Download/Ilm Daftar ফোল্ডারে, অনুমতি ছাড়াই
                ContentResolver r = m.getContentResolver(); ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, file.getName()); v.put(MediaStore.MediaColumns.MIME_TYPE, mime); v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Ilm Daftar"); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); if (u == null) return false;
                try (InputStream i = new FileInputStream(file); OutputStream o = r.openOutputStream(u)) { byte[] b = new byte[65536]; for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n); }
                v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); r.update(u, v, null, null); return true;
            }
            Uri u = FileProvider.getUriForFile(m, m.getPackageName() + ".files", file); // পুরনো Android-এ "সেভ"ও শেয়ারের তালিকা খোলে
            Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri(null, u)); if (note != null) { i.putExtra(Intent.EXTRA_TEXT, note); note = null; }
            m.runOnUiThread(() -> m.go(Intent.createChooser(i, null))); return true;
        } catch (Exception e) { android.util.Log.e("IlmDaftar", "file", e); return false; }
    }
}
