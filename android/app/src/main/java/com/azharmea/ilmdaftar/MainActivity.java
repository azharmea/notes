package com.azharmea.ilmdaftar;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.MimeTypeMap;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.InputStream;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String HOST = "notes.ilmchat.com", HOME = "https://" + HOST + "/";
    static final int NOTIF = 1, GEO = 2, CONTACT = 77, FILES = 3;
    static volatile MainActivity front, last; // front: পর্দায় থাকলে; তখন নোটিফিকেশনের বদলে পাতাই জানায়
    String aya; // notes.ilmchat.com/2.255 থেকে আসা আয়াত
    String login; // ব্রাউজার থেকে আসা একবারের কোড, পাতা নিজে চেয়ে নেয়
    private WebView web; private View top, bottom; private LinearLayout root;
    private ValueCallback<Uri[]> chosen; private Uri photo; private GeolocationPermissions.Callback geo; private String geoFrom;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); last = this; take(getIntent()); Chalu.park(this); Khobor.plan(this, Khobor.store(this).getInt("every", 30));
        try { build(); } catch (RuntimeException e) { // WebView আপডেট হতে থাকলে কয়েক সেকেন্ড পাওয়া যায় না
            android.util.Log.e("IlmDaftar", "webview", e); android.widget.Toast.makeText(this, "Android System WebView আপডেট করে আবার খুলুন", android.widget.Toast.LENGTH_LONG).show(); finish();
        }
    }

    private void build() {
        root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); top = new View(this); bottom = new View(this);
        web = new WebView(this); web.setBackgroundColor(Color.TRANSPARENT); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(top, new LinearLayout.LayoutParams(-1, 0)); root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1)); root.addView(bottom, new LinearLayout.LayoutParams(-1, 0)); setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) { // পর্দার কিনারা পর্যন্ত; ফোনের বার ও কীবোর্ডের জায়গা নিজে ছেড়ে দেওয়া হয়
            getWindow().setDecorFitsSystemWindows(false); android.view.WindowManager.LayoutParams wl = getWindow().getAttributes(); wl.layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS; getWindow().setAttributes(wl); getWindow().setStatusBarColor(0); getWindow().setNavigationBarColor(0); getWindow().setNavigationBarContrastEnforced(false);
            root.setOnApplyWindowInsetsListener((v, in) -> { Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), k = in.getInsets(WindowInsets.Type.ime()); high(top, s.top); high(bottom, Math.max(s.bottom, k.bottom)); root.setPadding(s.left, 0, s.right, 0); return WindowInsets.CONSUMED; });
        }
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setGeolocationEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportMultipleWindows(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " IlmDaftarApp/" + BuildConfig.VERSION_NAME); WebView.setWebContentsDebuggingEnabled(BuildConfig.PEEK); CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        java.util.regex.Matcher ver = java.util.regex.Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString()); if (ver.find() && Integer.parseInt(ver.group(1)) < 100) { old(); return; }
        if (Build.VERSION.SDK_INT >= 24) ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() { @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return own(r, true); } });
        web.addJavascriptInterface(new Bridge(this), "IlmApp"); web.setWebViewClient(new Client()); web.setWebChromeClient(new Chrome()); web.loadUrl(HOME);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back); // Android 16-এ onBackPressed আর ডাকা হয় না
    }
    /** ফোনের WebView বহু পুরনো হলে পাতা চলে না; আটকে না থেকে কী করতে হবে বলা হয় */
    private void old() {
        root.removeAllViews(); web.destroy(); web = null; root.setGravity(android.view.Gravity.CENTER); root.setBackgroundColor(0xFF141E56); int p = (int) (28 * getResources().getDisplayMetrics().density); root.setPadding(p, p, p, p); root.setOnApplyWindowInsetsListener(null);
        android.widget.TextView t = new android.widget.TextView(this); t.setTextColor(Color.WHITE); t.setTextSize(18); t.setLineSpacing(0, 1.3f); t.setGravity(android.view.Gravity.CENTER);
        t.setText("ফোনের একটি অংশ পুরনো হয়ে গেছে। নিচের বোতামে চাপ দিয়ে \"Android System WebView\" আপডেট করুন, তারপর অ্যাপটি আবার খুলুন।\n\nPlease update \"Android System WebView\", then open the app again.\n\nيرجى تحديث \"Android System WebView\" ثم إعادة فتح التطبيق.");
        android.widget.Button b = new android.widget.Button(this); b.setText("আপডেট করুন  ·  Update"); b.setOnClickListener(v -> outside(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview")));
        root.addView(t, new LinearLayout.LayoutParams(-1, -2)); LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2); lp.topMargin = p; root.addView(b, lp);
    }
    private static void high(View v, int px) { if (v.getLayoutParams().height != px) { v.getLayoutParams().height = px; v.requestLayout(); } }

    // ---------- APK-র ভেতরের ফাইল ----------
    // প্রথমবার নেট ছাড়াও খোলে। পরে নতুন সংস্করণ এলে পাতার নিজের ব্যবস্থাই (sw.js) তা নামিয়ে চালু করে, তখন এখানকার index.html আর লাগে না।
    private WebResourceResponse own(WebResourceRequest r, boolean worker) {
        Uri u = r.getUrl(); if (!"GET".equals(r.getMethod()) || !"https".equals(u.getScheme()) || !HOST.equals(u.getHost())) return null;
        String p = u.getPath(); if (p == null || p.contains("..") || p.startsWith("/api/")) return null; boolean home = p.equals("/");
        if (worker ? !p.matches("/([\\w-]+-[A-Z0-9]{8}\\.(js|css)|fonts/.+|ocr/.+|(quran|mushaf)-\\d+\\.json)") : home ? !r.isForMainFrame() : p.equals("/sw.js") || p.equals("/apk.json") || p.equals("/privacy")) return null;
        try {
            InputStream i = getAssets().open("www" + (home ? "/index.html" : p)); Map<String, String> h = new HashMap<>(); String e = MimeTypeMap.getFileExtensionFromUrl(p), t = home ? "text/html" : mime(e);
            h.put("Content-Security-Policy", BuildInfo.CSP); h.put("X-Content-Type-Options", "nosniff"); h.put("Referrer-Policy", "no-referrer"); h.put("Cache-Control", "no-cache"); h.put("Content-Type", t + (t.startsWith("text/") || t.contains("json") ? "; charset=utf-8" : ""));
            return new WebResourceResponse(t, t.startsWith("text/") || t.contains("json") ? "utf-8" : null, 200, "OK", h, i);
        } catch (java.io.IOException e) { return null; }
    }
    private static String mime(String e) { switch (e) { case "js": case "mjs": return "text/javascript"; case "css": return "text/css"; case "json": return "application/json"; case "webmanifest": return "application/manifest+json"; case "wasm": return "application/wasm"; case "woff2": return "font/woff2"; case "svg": return "image/svg+xml"; case "png": return "image/png"; case "html": return "text/html"; case "txt": return "text/plain"; default: return "application/octet-stream"; } }

    private class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return own(r, false); }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return away(r.getUrl()); }
        @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return away(Uri.parse(u)); }
        private boolean away(Uri u) { if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && "/".equals(u.getPath())) return false; outside(u); return true; } // অ্যাপের ভেতরে শুধু নিজের পাতা
        @Override public void onPageStarted(WebView v, String u, Bitmap f) { full(false); if (!u.startsWith(HOME) && !u.equals("about:blank")) { v.stopLoading(); v.loadUrl(HOME); } }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) v.postDelayed(() -> v.loadUrl(HOME), 1500); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { root.removeView(v); v.destroy(); recreate(); return true; } // মেমোরি কম থাকলে Android পাতা বন্ধ করে দেয়; খসড়া জমা থাকে
    }

    private class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (chosen != null) chosen.onReceiveValue(null); chosen = cb; photo = null;
            if (p.isCaptureEnabled()) try {
                File d = new File(getCacheDir(), "out"); d.mkdirs(); photo = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", new File(d, "photo-" + System.currentTimeMillis() + ".jpg"));
                Intent c = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); c.setClipData(android.content.ClipData.newRawUri(null, photo)); startActivityForResult(c, FILES); return true;
            } catch (ActivityNotFoundException | SecurityException e) { photo = null; }
            Set<String> t = new LinkedHashSet<>(); boolean any = false;
            for (String a : p.getAcceptTypes()) for (String x : a.split(",")) { x = x.trim(); if (x.isEmpty()) continue; if (x.startsWith(".")) x = MimeTypeMap.getSingleton().getMimeTypeFromExtension(x.substring(1).toLowerCase()); if (x == null) any = true; else t.add(x); }
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(!any && t.size() == 1 ? t.iterator().next() : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            if (!any && t.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, t.toArray(new String[0]));
            try { startActivityForResult(i, FILES); } catch (ActivityNotFoundException e) { chosen = null; return false; } return true;
        }
        @Override public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback cb) {
            if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) cb.invoke(o, true, false);
            else { geo = cb; geoFrom = o; requestPermissions(new String[] { Manifest.permission.ACCESS_COARSE_LOCATION }, GEO); }
        }
    }

    // কন্ট্যাক্ট: ফোনের নিজের তালিকা খোলে, আর শুধু বাছা নম্বরটিই পড়া যায়। তাই READ_CONTACTS অনুমতি লাগে না, চাওয়াও হয় না
    void contact() { try { startActivityForResult(new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI), CONTACT); } catch (ActivityNotFoundException | SecurityException e) { tell("contact", "{\"no\":1}"); } }
    private String person(Intent d) {
        if (d == null || d.getData() == null) return "null";
        try (Cursor c = getContentResolver().query(d.getData(), new String[] { ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER }, null, null, null)) {
            if (c == null || !c.moveToFirst()) return "{\"no\":1}"; String n = c.getString(0), t = c.getString(1);
            return new JSONObject().put("name", n == null ? "" : n).put("tel", t == null ? "" : t).toString().replace("\u2028", " ").replace("\u2029", " ");
        } catch (Exception e) { return "{\"no\":1}"; }
    }
    @Override protected void onActivityResult(int q, int r, Intent d) {
        if (q == CONTACT) { tell("contact", r == RESULT_OK ? person(d) : "null"); return; }
        if (q != FILES || chosen == null) return; Uri[] u = null;
        if (r == RESULT_OK) { if (photo != null) u = new Uri[] { photo }; else if (d != null && d.getClipData() != null) { u = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < u.length; i++) u[i] = d.getClipData().getItemAt(i).getUri(); } else if (d != null && d.getData() != null) u = new Uri[] { d.getData() }; }
        chosen.onReceiveValue(u); chosen = null; photo = null;
    }
    boolean asked() { return Build.VERSION.SDK_INT >= 33 && getPreferences(0).getBoolean("asked", false) && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS); }
    @Override public void onRequestPermissionsResult(int q, String[] p, int[] g) {
        boolean y = g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED;
        if (q == NOTIF) { getPreferences(0).edit().putBoolean("asked", true).apply(); tell("notif", String.valueOf(y)); }
        if (q == GEO && geo != null) { geo.invoke(geoFrom, y, false); geo = null; }
    }

    // ---------- পাতাকে জানানো ও ফোনের কাজ ----------
    void tell(String k, String v) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript("dispatchEvent(new CustomEvent('ilm-app',{detail:{k:'" + k + "',v:" + v + "}}))", null); }); }
    void go(Intent i) { try { startActivity(i); } catch (ActivityNotFoundException | SecurityException e) { try { startActivity(details()); } catch (ActivityNotFoundException x) { /* কিছু করার নেই */ } } }
    Intent details() { return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())); }
    void outside(Uri u) { String s = u.getScheme(); if (s == null || !s.matches("https?|mailto|tel")) return; try { startActivity(new Intent(s.startsWith("http") ? Intent.ACTION_VIEW : s.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_SENDTO, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException e) { /* খোলার অ্যাপ নেই */ } }
    @SuppressWarnings("deprecation") void bars(int a, int b) {
        root.setBackgroundColor(b); top.setBackgroundColor(a); bottom.setBackgroundColor(b); boolean la = light(a), lb = light(b);
        if (Build.VERSION.SDK_INT >= 30) { int s = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, n = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; getWindow().getInsetsController().setSystemBarsAppearance((la ? s : 0) | (lb ? n : 0), s | n); }
        else { // পুরনো Android: হালকা রঙের বারে কালো চিহ্ন (নিচের বারে তা Android 8 থেকে)
            View d = getWindow().getDecorView(); int f = d.getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 16); boolean nav = Build.VERSION.SDK_INT >= 26; d.setSystemUiVisibility(f | (la ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0) | (lb && nav ? 16 : 0));
            getWindow().setStatusBarColor(a); getWindow().setNavigationBarColor(lb && !nav ? 0xFF000000 : b);
        }
    }
    void awake(boolean on) { if (web != null) web.setKeepScreenOn(on); }
    /** পুরনো পাতার জন্য রাখা (এখন awake)। ফোনের উপর-নিচের বার লুকায়, পর্দা নিজে নেভে না। কিনারা থেকে টানলে বার একটু সময়ের জন্য আসে */
    @SuppressWarnings("deprecation") void full(boolean on) {
        if (web == null) return; web.setKeepScreenOn(on);
        if (Build.VERSION.SDK_INT >= 30) { WindowInsetsController c = getWindow().getInsetsController(); if (c == null) return; c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); if (on) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars()); }
        else getWindow().getDecorView().setSystemUiVisibility(getWindow().getDecorView().getSystemUiVisibility() & (View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 16) | (on ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0));
    }
    private static boolean light(int c) { return Color.red(c) * .299 + Color.green(c) * .587 + Color.blue(c) * .114 > 150; }
    void print(String title) {
        PrintDocumentAdapter in = web.createPrintDocumentAdapter(title);
        getSystemService(PrintManager.class).print(title, new PrintDocumentAdapter() { // শেষ হলে পাতাকে জানানো হয়, তখন সে ছাপার সাজ সরায়
            @Override public void onStart() { in.onStart(); }
            @Override public void onLayout(PrintAttributes a, PrintAttributes b, CancellationSignal s, LayoutResultCallback c, Bundle e) { in.onLayout(a, b, s, c, e); }
            @Override public void onWrite(PageRange[] p, ParcelFileDescriptor f, CancellationSignal s, WriteResultCallback c) { in.onWrite(p, f, s, c); }
            @Override public void onFinish() { in.onFinish(); web.evaluateJavascript("dispatchEvent(new Event('afterprint'))", null); }
        }, new PrintAttributes.Builder().build());
    }

    private void take(Intent i) { if (i != null && i.getBooleanExtra("chalao", false)) { aya = "/chalao"; i.removeExtra("chalao"); } Uri u = i == null ? null : i.getData(); if (u != null && "ilmdaftar".equals(u.getScheme()) && "login".equals(u.getHost())) { String c = u.getQueryParameter("c"); if (c != null && c.matches("[\\w-]{4,64}")) login = c; i.setData(null); } if (u != null && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().matches("/(\\d{1,3}[.:]\\d{1,3}(-\\d{1,3})?|p-[\\w-]{16,64}|ilm-\\d{1,9})/?")) { aya = u.getPath(); i.setData(null); } }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); if (BuildConfig.PEEK && i.hasExtra("up")) Update.start(this); /* শুধু এমুলেটরের পরীক্ষায় */ if (login != null) tell("login", "true"); if (aya != null) tell("aya", "true"); }
    @Override protected void onResume() { super.onResume(); front = this; if (web != null) { web.onResume(); tell("resume", "true"); } Salat.arm(this, Salat.store(this).getString("plan", "{}")); }
    @Override protected void onPause() { super.onPause(); if (front == this) front = null; CookieManager.getInstance().flush(); if (web != null && !Chalu.live) web.onPause(); }
    @Override protected void onDestroy() { if (last == this) { last = null; Chalu.off(this); } if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
    @SuppressWarnings("deprecation") @android.annotation.SuppressLint("GestureBackNavigation") @Override public void onBackPressed() { back(); }
    private void back() {
        if (web == null) return;
        web.evaluateJavascript("window.ilmBack?ilmBack():false", v -> { if ("true".equals(v) || web == null) return; if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); });
    }
}
