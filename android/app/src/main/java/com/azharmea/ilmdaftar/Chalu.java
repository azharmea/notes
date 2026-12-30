package com.azharmea.ilmdaftar;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;

/** তিলাওয়াত বা যিক্‌র চলার সময় নোটিফিকেশন: পর্দা নিভলে বা অন্য অ্যাপে গেলেও চলে, নোটিফিকেশন, লক-পর্দা ও হেডফোন থেকে থামানো-চালানো যায়।
 *  আওয়াজ বাজে পাতাতেই (src/chalu.js); এখান থেকে শুধু বোতামের খবর পাতায় যায়। */
public class Chalu extends Service {
    static final String CH = "chalu", ACT = "com.azharmea.ilmdaftar.CHALU"; static final int ID = 7;
    static volatile boolean live; // চললে পাতাকে ঘুম পাড়ানো হয় না (MainActivity.onPause)
    private static volatile String title = "", sub = ""; private static volatile boolean on; private static volatile Chalu self;
    private MediaSession ses;

    /** পাতা থেকে: নাম, কারি, চলছে কি না। প্রথমবার অ্যাপ পর্দায় থাকতেই ডাকা হয়, তাই Android সার্ভিস চালু করতে দেয় */
    static void show(Context c, String t, String s, boolean y) {
        title = t; sub = s; on = y; Chalu x = self; if (x != null) { x.paint(); return; } if (!y) return;
        try { Intent i = new Intent(c, Chalu.class); if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); live = true; } catch (RuntimeException e) { android.util.Log.w("IlmDaftar", "chalu " + e); }
    }
    static void off(Context c) { live = false; on = false; c.stopService(new Intent(c, Chalu.class)); }
    private static void press(String k) { MainActivity m = MainActivity.last; if (m != null) m.tell("media", "\"" + k + "\""); }

    @Override public IBinder onBind(Intent i) { return null; }
    @Override public void onCreate() {
        super.onCreate(); self = this; live = true;
        if (Build.VERSION.SDK_INT >= 26) { NotificationChannel n = new NotificationChannel(CH, "তিলাওয়াত ও যিক্‌র চলছে", NotificationManager.IMPORTANCE_LOW); n.setShowBadge(false); getSystemService(NotificationManager.class).createNotificationChannel(n); }
        ses = new MediaSession(this, "ilm"); if (Build.VERSION.SDK_INT < 26) ses.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        ses.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { press("play"); } @Override public void onPause() { press("pause"); } @Override public void onSkipToNext() { press("next"); } @Override public void onSkipToPrevious() { press("prev"); } @Override public void onStop() { press("stop"); }
        });
        ses.setActive(true); paint();
    }
    @Override public int onStartCommand(Intent i, int f, int id) { String k = i == null ? null : i.getStringExtra("k"); if (k != null) { press(k); if (k.equals("stop") && MainActivity.last == null) stopSelf(); } else paint(); return START_NOT_STICKY; }
    private PendingIntent to(String k, int n) { return PendingIntent.getService(this, 700 + n, new Intent(this, Chalu.class).setAction(ACT + n).putExtra("k", k), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    @SuppressWarnings("deprecation") private Notification.Action act(int icon, String name, String k, int n) { return new Notification.Action.Builder(icon, name, to(k, n)).build(); }
    @SuppressWarnings("deprecation") private synchronized void paint() {
        if (ses == null) return; boolean y = on;
        ses.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, title).putString(MediaMetadata.METADATA_KEY_ARTIST, sub).build());
        ses.setPlaybackState(new PlaybackState.Builder().setState(y ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f).setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP).build());
        Intent open = new Intent(this, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this).setPriority(Notification.PRIORITY_LOW);
        b.setSmallIcon(R.drawable.ic_note).setLargeIcon(BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher)).setColor(0xFF0F6B52).setContentTitle(title).setContentText(sub).setShowWhen(false).setOnlyAlertOnce(true).setOngoing(y).setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_TRANSPORT)
            .setContentIntent(PendingIntent.getActivity(this, 700, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).setDeleteIntent(to("stop", 9))
            .addAction(act(android.R.drawable.ic_media_previous, "আগের", "prev", 1)).addAction(y ? act(android.R.drawable.ic_media_pause, "থামাও", "pause", 2) : act(android.R.drawable.ic_media_play, "চালাও", "play", 3)).addAction(act(android.R.drawable.ic_media_next, "পরের", "next", 4)).addAction(act(android.R.drawable.ic_menu_close_clear_cancel, "বন্ধ", "stop", 5))
            .setStyle(new Notification.MediaStyle().setMediaSession(ses.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        try { if (Build.VERSION.SDK_INT >= 29) startForeground(ID, b.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); else startForeground(ID, b.build()); } catch (RuntimeException e) { android.util.Log.w("IlmDaftar", "chalu " + e); try { getSystemService(NotificationManager.class).notify(ID, b.build()); } catch (RuntimeException x) { /* দেখানো না গেলেও আওয়াজ চলে */ } }
    }
    /** অ্যাপটি তালিকা থেকে সরালে আওয়াজও শেষ */
    @Override public void onTaskRemoved(Intent i) { stopSelf(); super.onTaskRemoved(i); }
    @Override public void onDestroy() { live = false; self = null; if (ses != null) { ses.setActive(false); ses.release(); ses = null; } super.onDestroy(); }
}
