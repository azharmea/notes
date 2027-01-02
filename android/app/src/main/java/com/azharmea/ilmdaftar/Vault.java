package com.azharmea.ilmdaftar;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * আমানাহ ভল্টের জানালা। ইচ্ছে করে মূল অ্যাপ থেকে আলাদা রাখা:
 *  - আলাদা প্রসেস (:vault) ও আলাদা ভাণ্ডার: নোটের লগইন, কুকি বা তথ্য এখানে নেই, এখানকারটিও ওখানে নেই।
 *  - মূল অ্যাপের সেতু (IlmApp) এখানে কখনো দেওয়া যাবে না। এখানে শুধু ফাইল নামানোর ছোট একটি দরজা আছে (Nama)।
 *  - শুধু HOST খোলে; বাকি সব ঠিকানা ফোনের ব্রাউজারে যায়।
 *  - পর্দার ছবি তোলা যায় না, সাম্প্রতিক অ্যাপের তালিকায়ও ভেতরটা দেখায় না (FLAG_SECURE)।
 */
public class Vault extends Activity {
    static final String HOST = "amanah.ilmchat.com", HOME = "https://" + HOST + "/";
    private static final int FILES = 3; private static boolean split;
    private WebView web; private LinearLayout root; private View top, bottom; private TextView sorry; private boolean failed; private int gone;
    private ValueCallback<Uri[]> chosen; private Uri photo;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); if (!BuildConfig.PEEK) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE); sweep();
        try { if (!split && Build.VERSION.SDK_INT >= 28) { WebView.setDataDirectorySuffix("vault"); split = true; } build(); if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back); }
        catch (RuntimeException e) { android.util.Log.e("IlmDaftar", "vault", e); Toast.makeText(this, "Android System WebView আপডেট করে আবার খুলুন", Toast.LENGTH_LONG).show(); finish(); }
    }
    private int dp(float x) { return Math.round(x * getResources().getDisplayMetrics().density); }
    private TextView text(String s, int size, int color) { TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color); t.setGravity(Gravity.CENTER_VERTICAL); return t; }
    private String extra(String k, String or) { String s = getIntent().getStringExtra(k); return s == null || s.isEmpty() ? or : s; }

    private void build() {
        int navy = 0xFF0B1222, gold = 0xFFE9CD8A; root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(navy); top = new View(this); bottom = new View(this);
        LinearLayout bar = new LinearLayout(this); bar.setGravity(Gravity.CENTER_VERTICAL); bar.setPadding(dp(6), 0, dp(14), 0);
        TextView back = text("‹  " + extra("back", "ফিরে যাও"), 15, Color.WHITE); back.setPadding(dp(12), 0, dp(16), 0); back.setContentDescription(extra("back", "ফিরে যাও")); back.setOnClickListener(v -> finish()); bar.addView(back, new LinearLayout.LayoutParams(-2, -1));
        TextView name = text(extra("title", "ভল্ট"), 14, gold); name.setGravity(Gravity.CENTER_VERTICAL | Gravity.END); bar.addView(name, new LinearLayout.LayoutParams(0, -1, 1));
        web = new WebView(this); web.setBackgroundColor(navy); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        sorry = text("", 16, Color.WHITE); sorry.setGravity(Gravity.CENTER); sorry.setLineSpacing(0, 1.35f); sorry.setPadding(dp(28), dp(28), dp(28), dp(28)); sorry.setVisibility(View.GONE); sorry.setOnClickListener(v -> { failed = false; if (web == null) { build(); return; } sorry.setVisibility(View.GONE); web.setVisibility(View.VISIBLE); web.loadUrl(HOME); });
        root.addView(top, new LinearLayout.LayoutParams(-1, 0)); root.addView(bar, new LinearLayout.LayoutParams(-1, dp(46))); root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1)); root.addView(sorry, new LinearLayout.LayoutParams(-1, 0, 1)); root.addView(bottom, new LinearLayout.LayoutParams(-1, 0)); setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false); getWindow().setStatusBarColor(0); getWindow().setNavigationBarColor(0); getWindow().setNavigationBarContrastEnforced(false); getWindow().getInsetsController().setSystemBarsAppearance(0, 8 | 16);
            root.setOnApplyWindowInsetsListener((v, in) -> { Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), k = in.getInsets(WindowInsets.Type.ime()); high(top, s.top); high(bottom, Math.max(s.bottom, k.bottom)); root.setPadding(s.left, 0, s.right, 0); return WindowInsets.CONSUMED; });
        } else { getWindow().setStatusBarColor(navy); getWindow().setNavigationBarColor(0xFF000000); }
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportMultipleWindows(false); s.setSaveFormData(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.PEEK); android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        if (Build.VERSION.SDK_INT >= 26) web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_YES);
        web.addJavascriptInterface(new Nama(), "IlmNama"); web.setWebViewClient(new Client()); web.setWebChromeClient(new Chrome()); web.setDownloadListener((u, a, d, m, l) -> { if (u.startsWith("http")) outside(Uri.parse(u)); }); web.loadUrl(HOME);
    }
    private static void high(View v, int px) { if (v.getLayoutParams().height != px) { v.getLayoutParams().height = px; v.requestLayout(); } }
    private void back() { if (web != null && !failed && web.canGoBack()) web.goBack(); else finish(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
    private void outside(Uri u) { String s = u.getScheme(); if (s == null || !s.matches("https?|mailto|tel")) return; try { startActivity(new Intent(s.startsWith("http") ? Intent.ACTION_VIEW : s.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_SENDTO, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException e) { /* খোলার অ্যাপ নেই */ } }
    private static boolean ours(Uri u) { return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && (u.getPort() == -1 || u.getPort() == 443); }

    private class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.isForMainFrame() ? !ours(r.getUrl()) : away(r.getUrl()); }
        @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return away(Uri.parse(u)); }
        private boolean away(Uri u) { String p = u.getPath(); if (ours(u) && (p == null || !p.endsWith(".apk"))) return false; outside(u); return true; }
        @Override public void onPageStarted(WebView v, String u, Bitmap f) { if (!ours(Uri.parse(u)) && !u.equals("about:blank")) { v.stopLoading(); v.loadUrl(HOME); return; } v.evaluateJavascript(HOOK, null); }
        @Override public void onPageFinished(WebView v, String u) { if (ours(Uri.parse(u))) v.evaluateJavascript(HOOK, null); }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (!r.isForMainFrame()) return; failed = true; v.setVisibility(View.GONE); sorry.setText(extra("off", "ভল্ট খোলা গেল না। নেট দেখে এখানে চাপ দিন।")); sorry.setVisibility(View.VISIBLE); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // ফোন ভেতরের পাতা মেরে দিলে জানালা বন্ধ হয় না: দুবার নিজে খোলে, তারপরও না হলে চাপ দিতে বলে
            android.util.Log.w("IlmDaftar", "vault page gone " + gone); if (v != web) { v.destroy(); return true; } root.removeView(v); v.destroy(); web = null; if (chosen != null) { chosen.onReceiveValue(null); chosen = null; } if (isFinishing() || isDestroyed()) return true; if (++gone <= 2) build(); else { failed = true; sorry.setText(extra("off", "ভল্ট খোলা গেল না। এখানে চাপ দিন।")); sorry.setVisibility(View.VISIBLE); } return true; }
    }

    // ---------- ছবি বা ফাইল দেওয়া ----------
    private File dir() { File d = new File(getCacheDir(), "out/vault"); d.mkdirs(); return d; }
    private void sweep() { File[] l = dir().listFiles(); if (l != null) for (File f : l) f.delete(); } // দলিলের তোলা ছবি ফোনের অস্থায়ী জায়গায় পড়ে থাকে না
    private class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (chosen != null) chosen.onReceiveValue(null); chosen = cb; photo = null; Set<String> t = new LinkedHashSet<>(); boolean any = false;
            for (String a : p.getAcceptTypes()) for (String x : a.split(",")) { x = x.trim(); if (x.isEmpty()) continue; if (x.startsWith(".")) x = MimeTypeMap.getSingleton().getMimeTypeFromExtension(x.substring(1).toLowerCase()); if (x == null) any = true; else t.add(x); }
            boolean pic = t.isEmpty() && !any; for (String x : t) if (x.startsWith("image/") || x.equals("*/*")) pic = true; Intent cam = null;
            if (pic) { photo = FileProvider.getUriForFile(Vault.this, getPackageName() + ".files", new File(dir(), "photo-" + System.currentTimeMillis() + ".jpg")); cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); cam.setClipData(android.content.ClipData.newRawUri(null, photo)); }
            boolean only = !any && !t.isEmpty(); for (String x : t) if (!x.startsWith("image/")) only = false; // শুধু ছবি হলে গ্যালারি; PDF-ও চাইলে ফাইলের ঘর, নইলে Android 13+ শুধু ছবিই দেখায়
            Intent i = new Intent(only ? Intent.ACTION_GET_CONTENT : Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(!any && t.size() == 1 ? t.iterator().next() : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE); if (!any && t.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, t.toArray(new String[0]));
            try { if (cam != null && p.isCaptureEnabled()) { startActivityForResult(cam, FILES); return true; } Intent c = Intent.createChooser(i, null); if (cam != null) c.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] { cam }); startActivityForResult(c, FILES); } catch (ActivityNotFoundException | SecurityException e) { chosen = null; return false; } return true;
        }
    }
    @Override protected void onActivityResult(int q, int r, Intent d) {
        if (q != FILES || chosen == null) return; Uri[] u = null;
        if (r == RESULT_OK) { if (d != null && d.getClipData() != null && (photo == null || !photo.equals(d.getClipData().getItemAt(0).getUri()))) { u = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < u.length; i++) u[i] = d.getClipData().getItemAt(i).getUri(); } else if (d != null && d.getData() != null) u = new Uri[] { d.getData() }; else if (photo != null) { File[] l = dir().listFiles(); if (l != null) for (File f : l) if (f.getName().equals(photo.getLastPathSegment()) && f.length() > 0) u = new Uri[] { photo }; } }
        chosen.onReceiveValue(u); chosen = null; photo = null;
    }

    // ---------- ব্যাকআপ বা ফাইল নামানো ----------
    // ভল্ট ফাইল বানায় blob দিয়ে, WebView তা নিজে নামাতে পারে না। বানানো ফাইলগুলো মনে রেখে "নামাও"-এর সময় টুকরো করে পাঠানো হয়
    private static final String HOOK = "(()=>{if(window.__nama||!window.IlmNama)return;window.__nama=1;const M=new Map(),C=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{const u=C(b);if(b instanceof Blob){M.set(u,b);if(M.size>40)M.delete(M.keys().next().value)}return u};"
        + "const blob=u=>{if(M.has(u))return M.get(u);if(!u.startsWith('data:'))return null;const i=u.indexOf(','),h=u.slice(5,i),s=/;base64$/.test(h)?atob(u.slice(i+1)):unescape(encodeURIComponent(decodeURIComponent(u.slice(i+1))));return new Blob([Uint8Array.from(s,c=>c.charCodeAt(0))],{type:h.split(';')[0]})};"
        + "const send=async(b,n)=>{const k=IlmNama.start(n||'amanah-vault',b.type||'application/octet-stream');if(!k)return;for(let i=0;i<b.size;i+=393216){const u=new Uint8Array(await b.slice(i,i+393216).arrayBuffer());let s='';for(let j=0;j<u.length;j+=8192)s+=String.fromCharCode(...u.subarray(j,j+8192));IlmNama.part(k,btoa(s))}IlmNama.end(k)};"
        + "const take=a=>{if(!a||!a.hasAttribute('download'))return false;const b=blob(a.href);if(!b)return false;send(b,a.download).catch(console.error);return true};const K=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(!take(this))K.call(this)};addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(a&&take(a))e.preventDefault()},true)})()";
    private class Nama {
        private String key, name, type; private File f; private OutputStream o;
        @JavascriptInterface public synchronized String start(String n, String t) {
            try { if (o != null) o.close(); name = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]+", " ").trim(); if (name.isEmpty()) name = "amanah-vault"; if (name.length() > 90) name = name.substring(name.length() - 90); type = t.split(";")[0]; f = new File(dir(), "nama-" + System.nanoTime()); o = new FileOutputStream(f); return key = java.util.UUID.randomUUID().toString(); } catch (java.io.IOException e) { return ""; }
        }
        @JavascriptInterface public synchronized void part(String k, String b) { if (o == null || !k.equals(key)) return; try { o.write(Base64.decode(b, Base64.DEFAULT)); } catch (java.io.IOException | IllegalArgumentException e) { drop(); } }
        private void drop() { try { if (o != null) o.close(); } catch (java.io.IOException e) { /* বন্ধই */ } o = null; if (f != null) f.delete(); }
        @JavascriptInterface public synchronized void end(String k) {
            if (o == null || !k.equals(key)) { say(false); return; } boolean y = false;
            try { o.close(); o = null; y = keep(); } catch (java.io.IOException | RuntimeException e) { android.util.Log.w("IlmDaftar", "nama " + e); } drop(); say(y);
        }
        private boolean keep() throws java.io.IOException {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, name); v.put(MediaStore.Downloads.MIME_TYPE, type); v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Amanah Vault"); Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); if (u == null) return false;
                try (InputStream i = new FileInputStream(f); OutputStream t = getContentResolver().openOutputStream(u)) { copy(i, t); } return true;
            }
            File g = new File(dir(), name); try (InputStream i = new FileInputStream(f); OutputStream t = new FileOutputStream(g)) { copy(i, t); } // পুরনো Android: কোথায় রাখবেন নিজে বাছেন, বাড়তি অনুমতি লাগে না
            Uri u = FileProvider.getUriForFile(Vault.this, getPackageName() + ".files", g); startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), name)); return true;
        }
        private void copy(InputStream i, OutputStream t) throws java.io.IOException { byte[] b = new byte[65536]; for (int n; (n = i.read(b)) > 0;) t.write(b, 0, n); }
        private void say(boolean y) { runOnUiThread(() -> Toast.makeText(Vault.this, y ? (Build.VERSION.SDK_INT >= 29 ? "Download / Amanah Vault: " + name : name) : "ফাইলটি রাখা গেল না", Toast.LENGTH_LONG).show()); }
    }
    @Override protected void onPause() { super.onPause(); android.webkit.CookieManager.getInstance().flush(); }
    @Override protected void onDestroy() { if (web != null) { root.removeView(web); web.destroy(); web = null; } sweep(); super.onDestroy(); }
}
