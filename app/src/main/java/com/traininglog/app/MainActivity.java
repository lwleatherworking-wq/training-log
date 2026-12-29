package com.traininglog.app;

import android.Manifest;
import android.accounts.Account;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.CalendarContract;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.TimeZone;

/**
 * Hosts the Graft app. The whole app (HTML, fonts) is bundled inside the APK
 * under assets/ and served locally, so it works with no internet connection.
 * Workout data is kept in the app's private storage on the phone.
 *
 * Native extras the page can use through AndroidBridge:
 *  - a rest-timer countdown notification, and an alert when rest ends while the app is in the background
 *  - sharing a workout summary picture
 *  - saving backups, including automatic backups to a folder the user picks
 *  - putting planned workouts into the phone's calendar as repeating events
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/assets/index.html";
    private static final int REQ_OPEN_FILE = 1;
    private static final int REQ_SAVE_FILE = 2;
    private static final int REQ_TREE = 3;
    private static final int REQ_NOTIFY = 7;
    private static final int REQ_CAL = 8;
    private static final int REQ_CALINS = 9;
    private JSONArray calQueue;
    private int calIdx, calShown;

    private static final String CH_COUNT = "rest_countdown";
    private static final String CH_DONE = "rest_done";
    private static final int ID_COUNT = 1;
    private static final int ID_DONE = 2;

    private WebView web;
    private Health health;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingBackup;
    private boolean resumed;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable restDone = this::onRestDone;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createChannels();

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Choose a backup file"), REQ_OPEN_FILE);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        health = new Health(this, this::js);
        takeIntent(getIntent());
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.loadUrl(START_URL);
    }

    /** Functions the web page can call. */
    private class Bridge {
        @JavascriptInterface
        public void saveBackup(final String json, final String fileName) {
            runOnUiThread(() -> {
                pendingBackup = json;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, fileName);
                try {
                    startActivityForResult(i, REQ_SAVE_FILE);
                } catch (ActivityNotFoundException e) {
                    pendingBackup = null;
                    toast("No app available to save files");
                }
            });
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public int getVersionCode() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (Exception e) {
                return 0;
            }
        }

        /** Opens the new APK's download link in the phone's browser. */
        @JavascriptInterface
        public void openUrl(final String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (ActivityNotFoundException e) {
                    toast("No browser found to download the update");
                }
            });
        }

        @JavascriptInterface
        public void keepScreenOn(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /* ---- rest timer ---- */
        @JavascriptInterface
        public void restStart(final int seconds) {
            runOnUiThread(() -> startRestTimer(seconds));
        }

        @JavascriptInterface
        public void restCancel() {
            runOnUiThread(MainActivity.this::cancelRestTimer);
        }

        /* ---- sharing ---- */
        @JavascriptInterface
        public void shareImage(final String base64Png) {
            runOnUiThread(() -> sharePng(base64Png));
        }

        /* ---- automatic backups ---- */
        @JavascriptInterface
        public boolean hasBackupFolder() {
            return prefs().getString("tree", null) != null;
        }

        @JavascriptInterface
        public String backupFolderName() {
            return prefs().getString("treeName", "");
        }

        @JavascriptInterface
        public void chooseBackupFolder() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try {
                    startActivityForResult(i, REQ_TREE);
                } catch (ActivityNotFoundException e) {
                    toast("This phone can't pick a folder");
                }
            });
        }

        @JavascriptInterface
        public void writeAutoBackup(final String json) {
            new Thread(() -> {
                final boolean ok = writeBackupFile(json);
                runOnUiThread(() -> js("window.__backupDone&&window.__backupDone(" + ok + ",'auto')"));
            }).start();
        }

        /** Asks for calendar access if needed, then calls window.__calReady(ok, calendarsJson). */
        @JavascriptInterface
        public void calendars() {
            runOnUiThread(() -> {
                if (hasCal()) sendCalendars();
                else requestPermissions(new String[]{Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR}, REQ_CAL);
            });
        }

        /** Adds repeating events. Each: {title, notes, start(ms), mins, weeks, remind}.
         *  Returns {"ids":[...], "errors":[...]} so the page can say exactly what happened. */
        @JavascriptInterface
        public String calendarAdd(long calId, String json) {
            JSONArray ids = new JSONArray();
            JSONArray errors = new JSONArray();
            JSONObject out = new JSONObject();
            try {
                if (!hasCal()) throw new SecurityException("Calendar access is off");
                JSONArray a = new JSONArray(json);
                ContentResolver cr = getContentResolver();
                String tz = TimeZone.getDefault().getID();
                String[] acct = calAccount(calId);
                for (int i = 0; i < a.length(); i++) {
                    JSONObject e = a.optJSONObject(i);
                    if (e == null) continue;
                    String title = e.optString("title", "Workout");
                    try {
                        long start = e.getLong("start");
                        int mins = Math.max(5, e.optInt("mins", 60));
                        int weeks = Math.max(1, e.optInt("weeks", 1));
                        ContentValues v = new ContentValues();
                        v.put(CalendarContract.Events.CALENDAR_ID, calId);
                        v.put(CalendarContract.Events.TITLE, title);
                        v.put(CalendarContract.Events.DESCRIPTION, e.optString("notes", ""));
                        v.put(CalendarContract.Events.DTSTART, start);
                        v.put(CalendarContract.Events.EVENT_TIMEZONE, tz);
                        v.put(CalendarContract.Events.EVENT_END_TIMEZONE, tz);
                        if (acct != null && acct[2] != null) v.put(CalendarContract.Events.ORGANIZER, acct[2]);
                        v.put(CalendarContract.Events.AVAILABILITY, CalendarContract.Events.AVAILABILITY_BUSY);
                        v.put(CalendarContract.Events.STATUS, CalendarContract.Events.STATUS_CONFIRMED);
                        if (weeks > 1) {
                            // Repeating events need a DURATION and no DTEND.
                            v.put(CalendarContract.Events.DURATION, "PT" + mins + "M");
                            v.put(CalendarContract.Events.RRULE, "FREQ=WEEKLY;COUNT=" + weeks);
                        } else {
                            v.put(CalendarContract.Events.DTEND, start + mins * 60000L);
                        }
                        Uri u = cr.insert(CalendarContract.Events.CONTENT_URI, v);
                        if (u == null) { errors.put(title + ": the calendar refused it"); continue; }
                        long id = ContentUris.parseId(u);
                        ids.put(id);
                        int remind = e.optInt("remind", -1);
                        if (remind >= 0) {
                            try {
                                ContentValues r = new ContentValues();
                                r.put(CalendarContract.Reminders.EVENT_ID, id);
                                r.put(CalendarContract.Reminders.MINUTES, remind);
                                r.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT);
                                cr.insert(CalendarContract.Reminders.CONTENT_URI, r);
                            } catch (Exception re) {
                                errors.put(title + " reminder: " + re.getMessage());
                            }
                        }
                    } catch (Exception ex) {
                        errors.put(title + ": " + ex.getClass().getSimpleName() + " " + ex.getMessage());
                    }
                }
            } catch (Exception ex) {
                errors.put(ex.getClass().getSimpleName() + " " + ex.getMessage());
            }
            syncCalendar(calId);
            try { out.put("ids", ids); out.put("errors", errors); } catch (Exception ignored) { }
            return out.toString();
        }

        /** Reads back events this app made, plus any "Graft:" (or older "Ironbook:") events, so problems can be seen. */
        @JavascriptInterface
        public String calendarCheck(String idsJson) {
            JSONArray out = new JSONArray();
            if (!hasCal()) return "[]";
            String[] cols = {CalendarContract.Events._ID, CalendarContract.Events.TITLE, CalendarContract.Events.DTSTART,
                    CalendarContract.Events.RRULE, CalendarContract.Events.DELETED, CalendarContract.Events.CALENDAR_DISPLAY_NAME,
                    CalendarContract.Events.ACCOUNT_NAME, CalendarContract.Events.ACCOUNT_TYPE, CalendarContract.Events.CALENDAR_ID,
                    CalendarContract.Events._SYNC_ID, CalendarContract.Events.DIRTY, CalendarContract.Events.ORGANIZER};
            try (Cursor c = getContentResolver().query(CalendarContract.Events.CONTENT_URI, cols,
                    "(" + CalendarContract.Events.TITLE + " LIKE 'Graft:%' OR " + CalendarContract.Events.TITLE + " LIKE 'Ironbook:%')", null, CalendarContract.Events.DTSTART)) {
                java.util.HashSet<Long> shown = new java.util.HashSet<>();
                long now = System.currentTimeMillis();
                Uri.Builder ib = CalendarContract.Instances.CONTENT_URI.buildUpon();
                ContentUris.appendId(ib, now - 7L * 86400000L);
                ContentUris.appendId(ib, now + 400L * 86400000L);
                try (Cursor ic = getContentResolver().query(ib.build(), new String[]{CalendarContract.Instances.EVENT_ID}, null, null, null)) {
                    while (ic != null && ic.moveToNext()) shown.add(ic.getLong(0));
                } catch (Exception ignored) { }
                while (c != null && c.moveToNext()) {
                    JSONObject o = new JSONObject();
                    o.put("shown", shown.contains(c.getLong(0)));
                    o.put("id", c.getLong(0)); o.put("title", c.getString(1)); o.put("start", c.getLong(2));
                    o.put("rrule", c.getString(3) == null ? "" : c.getString(3)); o.put("deleted", c.getInt(4) == 1);
                    o.put("cal", c.getString(5) == null ? "" : c.getString(5)); o.put("account", c.getString(6) == null ? "" : c.getString(6));
                    o.put("type", c.getString(7) == null ? "" : c.getString(7)); o.put("calId", c.getLong(8));
                    o.put("synced", c.getString(9) != null); o.put("dirty", c.getInt(10) == 1); o.put("org", c.getString(11) == null ? "" : c.getString(11));
                    out.put(o);
                }
            } catch (Exception ex) {
                JSONObject o = new JSONObject();
                try { o.put("error", ex.getClass().getSimpleName() + " " + ex.getMessage()); } catch (Exception ignored) { }
                out.put(o);
            }
            return out.toString();
        }

        /** Deletes every upcoming "Graft:" (or older "Ironbook:") event (from the start of today), so re-planning never leaves doubles. */
        @JavascriptInterface
        public int calendarClearUpcoming() {
            if (!hasCal()) return -1;
            java.util.Calendar d = java.util.Calendar.getInstance();
            d.set(java.util.Calendar.HOUR_OF_DAY, 0); d.set(java.util.Calendar.MINUTE, 0); d.set(java.util.Calendar.SECOND, 0); d.set(java.util.Calendar.MILLISECOND, 0);
            try {
                return getContentResolver().delete(CalendarContract.Events.CONTENT_URI,
                        "(" + CalendarContract.Events.TITLE + " LIKE 'Graft:%' OR " + CalendarContract.Events.TITLE + " LIKE 'Ironbook:%') AND " + CalendarContract.Events.DTSTART + ">=?",
                        new String[]{String.valueOf(d.getTimeInMillis())});
            } catch (Exception ex) { return -1; }
        }

        /** Opens each event in the phone's calendar app, pre-filled, one after another. Calls window.__calAppDone(n). */
        @JavascriptInterface
        public void calendarAddViaApp(String json) {
            runOnUiThread(() -> {
                try { calQueue = new JSONArray(json); } catch (Exception e) { calQueue = new JSONArray(); }
                calIdx = 0; calShown = 0;
                nextCalInsert();
            });
        }

        @JavascriptInterface
        public void calendarSyncNow(long calId) { syncCalendar(calId); }

        @JavascriptInterface public void achNotify(String json) { runOnUiThread(() -> notifyAchievements(json)); }
        /** What a tapped notification asked to open ("achievements" or ""), cleared once read. */
        @JavascriptInterface public String takeOpenTarget() { String t = openTarget; openTarget = null; return t == null ? "" : t; }

        /* ---- Google account backup: a copy in Graft's private files that Android backs up ---- */
        @JavascriptInterface
        public boolean saveCloudCopy(String json) {
            File dir = getFilesDir(), tmp = new File(dir, "graft-backup.tmp"), out = new File(dir, "graft-backup.json");
            try (OutputStream o = new FileOutputStream(tmp)) {
                o.write(json.getBytes(StandardCharsets.UTF_8));
            } catch (Exception e) { return false; }
            if (!tmp.renameTo(out)) { out.delete(); if (!tmp.renameTo(out)) return false; }
            try { new android.app.backup.BackupManager(MainActivity.this).dataChanged(); } catch (Exception ignored) { }
            return true;
        }

        @JavascriptInterface
        public String readCloudCopy() {
            File f = new File(getFilesDir(), "graft-backup.json");
            if (!f.exists()) return "";
            try (java.io.FileInputStream in = new java.io.FileInputStream(f)) {
                byte[] b = new byte[(int) f.length()];
                int off = 0, n;
                while (off < b.length && (n = in.read(b, off, b.length - off)) > 0) off += n;
                return new String(b, 0, off, StandardCharsets.UTF_8);
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public long cloudCopyTime() {
            File f = new File(getFilesDir(), "graft-backup.json");
            return f.exists() ? f.lastModified() : 0;
        }

        @JavascriptInterface
        public void openBackupSettings() {
            runOnUiThread(() -> {
                Intent[] tries = {
                    new Intent().setClassName("com.google.android.gms", "com.google.android.gms.backup.component.BackupSettingsActivity"),
                    new Intent("android.settings.BACKUP_AND_RESET_SETTINGS"),
                    new Intent(android.provider.Settings.ACTION_SETTINGS),
                };
                for (Intent i : tries) {
                    try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; } catch (Exception ignored) { }
                }
            });
        }

        /* ---- Health Connect (see Health.kt); each answers through a window.__hc… callback ---- */
        @JavascriptInterface public void hcStatus() { runOnUiThread(() -> health.status()); }
        @JavascriptInterface public void hcConnect() { runOnUiThread(() -> health.connect()); }
        @JavascriptInterface public void hcSettings() { runOnUiThread(() -> health.openSettings()); }
        @JavascriptInterface public void hcWriteWorkouts(String json) { runOnUiThread(() -> health.writeWorkouts(json)); }
        @JavascriptInterface public void hcWriteWeights(String json) { runOnUiThread(() -> health.writeWeights(json)); }
        @JavascriptInterface public void hcRead() { runOnUiThread(() -> health.read()); }

        /** Deletes events this app created earlier (whole repeating series). Returns how many were removed. */
        @JavascriptInterface
        public int calendarRemove(String json) {
            if (!hasCal()) return -1;
            int n = 0;
            try {
                JSONArray a = new JSONArray(json);
                for (int i = 0; i < a.length(); i++)
                    n += getContentResolver().delete(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, a.getLong(i)), null, null);
            } catch (Exception ignored) { }
            return n;
        }

        @JavascriptInterface
        public void openCalendar(long when) {
            runOnUiThread(() -> {
                Uri.Builder b = CalendarContract.CONTENT_URI.buildUpon().appendPath("time");
                ContentUris.appendId(b, when);
                try { startActivity(new Intent(Intent.ACTION_VIEW).setData(b.build())); }
                catch (ActivityNotFoundException ignored) { }
            });
        }
    }

    /* ---------------- calendar ---------------- */

    private void nextCalInsert() {
        if (calQueue == null) return;
        while (calIdx < calQueue.length()) {
            JSONObject e = calQueue.optJSONObject(calIdx++);
            if (e == null) continue;
            long start = e.optLong("start");
            int mins = Math.max(5, e.optInt("mins", 60));
            int weeks = Math.max(1, e.optInt("weeks", 1));
            Intent i = new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI)
                    .putExtra(CalendarContract.Events.TITLE, e.optString("title", "Workout"))
                    .putExtra(CalendarContract.Events.DESCRIPTION, e.optString("notes", ""))
                    .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start)
                    .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, start + mins * 60000L);
            if (weeks > 1) i.putExtra(CalendarContract.Events.RRULE, "FREQ=WEEKLY;COUNT=" + weeks);
            try {
                startActivityForResult(i, REQ_CALINS);
                calShown++;
                return;
            } catch (ActivityNotFoundException ex) {
                Toast.makeText(this, "No calendar app found", Toast.LENGTH_LONG).show();
                break;
            }
        }
        int n = calShown;
        calQueue = null;
        js("window.__calAppDone&&window.__calAppDone(" + n + ")");
    }

    /** {account name, account type, owner account} of a calendar, or null. */
    private String[] calAccount(long calId) {
        try (Cursor c = getContentResolver().query(ContentUris.withAppendedId(CalendarContract.Calendars.CONTENT_URI, calId),
                new String[]{CalendarContract.Calendars.ACCOUNT_NAME, CalendarContract.Calendars.ACCOUNT_TYPE, CalendarContract.Calendars.OWNER_ACCOUNT},
                null, null, null)) {
            if (c != null && c.moveToFirst()) return new String[]{c.getString(0), c.getString(1), c.getString(2)};
        } catch (Exception ignored) { }
        return null;
    }

    /** Asks Android to upload calendar changes to the account (e.g. Google) straight away. */
    private void syncCalendar(long calId) {
        try {
            String[] a = calAccount(calId);
            if (a == null || a[0] == null || a[1] == null || CalendarContract.ACCOUNT_TYPE_LOCAL.equals(a[1])) return;
            Bundle b = new Bundle();
            b.putBoolean(ContentResolver.SYNC_EXTRAS_MANUAL, true);
            b.putBoolean(ContentResolver.SYNC_EXTRAS_EXPEDITED, true);
            ContentResolver.requestSync(new Account(a[0], a[1]), CalendarContract.AUTHORITY, b);
        } catch (Exception ignored) { }
    }

    private boolean hasCal() {
        return checkSelfPermission(Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED;
    }

    private void sendCalendars() {
        JSONArray out = new JSONArray();
        String[] cols = {CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
                CalendarContract.Calendars.ACCOUNT_NAME, CalendarContract.Calendars.IS_PRIMARY};
        String sel = CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + ">=" + CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR
                + " AND " + CalendarContract.Calendars.VISIBLE + "=1";
        try (Cursor c = getContentResolver().query(CalendarContract.Calendars.CONTENT_URI, cols, sel, null, null)) {
            while (c != null && c.moveToNext()) {
                JSONObject o = new JSONObject();
                o.put("id", c.getLong(0));
                o.put("name", c.getString(1) == null ? "" : c.getString(1));
                o.put("account", c.getString(2) == null ? "" : c.getString(2));
                o.put("primary", c.getInt(3) == 1);
                out.put(o);
            }
        } catch (Exception ignored) { }
        js("window.__calReady&&window.__calReady(true," + JSONObject.quote(out.toString()) + ")");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == Health.REQ) { health.status(); return; }
        if (code != REQ_CAL) return;
        if (hasCal()) sendCalendars();
        else js("window.__calReady&&window.__calReady(false,'[]')");
    }

    /* ---------------- rest timer ---------------- */

    private void createChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel count = new NotificationChannel(CH_COUNT, "Rest countdown", NotificationManager.IMPORTANCE_LOW);
        count.setDescription("Shows the time left on your rest timer");
        count.setShowBadge(false);
        NotificationChannel done = new NotificationChannel(CH_DONE, "Rest finished", NotificationManager.IMPORTANCE_HIGH);
        done.setDescription("Alerts you when your rest is over");
        done.enableVibration(true);
        done.setVibrationPattern(new long[]{0, 300, 150, 300});
        nm.createNotificationChannel(count);
        nm.createNotificationChannel(done);
        NotificationChannel ach = new NotificationChannel(CH_ACH, "Achievements", NotificationManager.IMPORTANCE_DEFAULT);
        ach.setDescription("Tells you when you unlock an achievement");
        nm.createNotificationChannel(ach);
    }

    /* ---------------- achievements ---------------- */

    private static final String CH_ACH = "achievements";
    private String openTarget = null;

    private PendingIntent openAchievementsIntent(int code) {
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        i.putExtra("open", "achievements");
        return PendingIntent.getActivity(this, 5000 + code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** One notification per unlocked achievement: [{id, title, desc, png (data URL of the medal)}]. */
    @SuppressWarnings("deprecation")
    private void notifyAchievements(String json) {
        if (!canNotify()) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        try {
            JSONArray a = new JSONArray(json);
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                int id = 2000 + (o.optString("id").hashCode() & 0xfff);
                Notification.Builder b = builder(CH_ACH)
                        .setSmallIcon(R.drawable.ic_stat_medal)
                        .setColor(0xFFE0582F)
                        .setContentTitle("Achievement unlocked: " + o.optString("title"))
                        .setContentText(o.optString("desc"))
                        .setAutoCancel(true)
                        .setGroup("graft-achievements")
                        .setContentIntent(openAchievementsIntent(k));
                String png = o.optString("png");
                if (png.startsWith("data:image/png;base64,")) {
                    byte[] raw = Base64.decode(png.substring(22), Base64.DEFAULT);
                    android.graphics.Bitmap bm = android.graphics.BitmapFactory.decodeByteArray(raw, 0, raw.length);
                    if (bm != null) b.setLargeIcon(bm);
                }
                if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_DEFAULT);
                nm.notify(id, b.build());
            }
        } catch (Exception ignored) { }
    }

    private void takeIntent(Intent i) {
        if (i != null && "achievements".equals(i.getStringExtra("open"))) {
            openTarget = "achievements";
            i.removeExtra("open");
            if (web != null) js("window.__openTarget&&window.__openTarget()");
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        takeIntent(intent);
    }

    @SuppressWarnings("deprecation")
    private Notification.Builder builder(String channel) {
        if (Build.VERSION.SDK_INT >= 26) return new Notification.Builder(this, channel);
        return new Notification.Builder(this);
    }

    private PendingIntent openAppIntent() {
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private boolean canNotify() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            if (!prefs().getBoolean("askedNotify", false)) {
                prefs().edit().putBoolean("askedNotify", true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
            }
            return false;
        }
        return true;
    }

    @SuppressWarnings("deprecation")
    private void startRestTimer(int seconds) {
        handler.removeCallbacks(restDone);
        if (seconds <= 0) return;
        handler.postDelayed(restDone, seconds * 1000L);
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.cancel(ID_DONE);
        if (!canNotify()) return;
        long endAt = System.currentTimeMillis() + seconds * 1000L;
        Notification.Builder b = builder(CH_COUNT)
                .setSmallIcon(R.drawable.ic_stat_rest)
                .setContentTitle("Resting")
                .setContentText("Your next set is up when the timer ends")
                .setWhen(endAt)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(openAppIntent());
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_LOW);
        nm.notify(ID_COUNT, b.build());
    }

    private void cancelRestTimer() {
        handler.removeCallbacks(restDone);
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.cancel(ID_COUNT);
    }

    @SuppressWarnings("deprecation")
    private void onRestDone() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.cancel(ID_COUNT);
        if (resumed) return; // the app is on screen and beeps by itself
        if (!canNotify()) return;
        Notification.Builder b = builder(CH_DONE)
                .setSmallIcon(R.drawable.ic_stat_rest)
                .setContentTitle("Rest over")
                .setContentText("Time for your next set")
                .setAutoCancel(true)
                .setContentIntent(openAppIntent());
        if (Build.VERSION.SDK_INT < 26) {
            b.setPriority(Notification.PRIORITY_HIGH);
            b.setDefaults(Notification.DEFAULT_ALL);
        }
        nm.notify(ID_DONE, b.build());
    }

    /* ---------------- sharing ---------------- */

    private void sharePng(String base64Png) {
        try {
            byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
            File dir = new File(getCacheDir(), "share");
            if (!dir.exists() && !dir.mkdirs()) throw new java.io.IOException("No share folder");
            File f = new File(dir, "graft-workout.png");
            try (FileOutputStream out = new FileOutputStream(f)) {
                out.write(bytes);
            }
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("image/png");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(send, "Share workout"));
        } catch (Exception e) {
            toast("Couldn't share the picture");
        }
    }

    /* ---------------- backups ---------------- */

    private SharedPreferences prefs() {
        return getSharedPreferences("ironbook", MODE_PRIVATE);
    }

    private String folderName(Uri tree) {
        try {
            Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
            try (Cursor c = getContentResolver().query(doc,
                    new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
                if (c != null && c.moveToFirst()) return c.getString(0);
            }
        } catch (Exception ignored) {
        }
        return "your chosen folder";
    }

    /** Writes the backup over the same file each time; makes the file if it's missing. */
    private synchronized boolean writeBackupFile(String json) {
        String tree = prefs().getString("tree", null);
        if (tree == null) return false;
        ContentResolver cr = getContentResolver();
        byte[] data = json.getBytes(StandardCharsets.UTF_8);
        String doc = prefs().getString("doc", null);
        if (doc != null) {
            Uri d = Uri.parse(doc);
            try (OutputStream out = cr.openOutputStream(d, "wt")) {
                if (out != null) {
                    out.write(data);
                    return true;
                }
            } catch (Exception e) {
                try {
                    DocumentsContract.deleteDocument(cr, d);
                } catch (Exception ignored) {
                }
            }
        }
        try {
            Uri t = Uri.parse(tree);
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(t, DocumentsContract.getTreeDocumentId(t));
            Uri d = DocumentsContract.createDocument(cr, parent, "application/json", "Graft backup.json");
            if (d == null) return false;
            prefs().edit().putString("doc", d.toString()).apply();
            try (OutputStream out = cr.openOutputStream(d, "wt")) {
                if (out == null) return false;
                out.write(data);
                return true;
            }
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_CALINS) { nextCalInsert(); return; }
        if (requestCode == Health.REQ) { health.status(); return; }
        if (requestCode == REQ_OPEN_FILE) {
            if (fileCallback != null) {
                fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                fileCallback = null;
            }
        } else if (requestCode == REQ_SAVE_FILE) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingBackup != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    if (out == null) throw new java.io.IOException("No output stream");
                    out.write(pendingBackup.getBytes(StandardCharsets.UTF_8));
                    toast("Backup saved");
                    js("window.__backupDone&&window.__backupDone(true,'manual')");
                } catch (Exception e) {
                    toast("Couldn't save the backup");
                }
            }
            pendingBackup = null;
        } else if (requestCode == REQ_TREE) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                Uri tree = data.getData();
                try {
                    getContentResolver().takePersistableUriPermission(tree,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                } catch (Exception ignored) {
                }
                String name = folderName(tree);
                prefs().edit().putString("tree", tree.toString()).putString("treeName", name).remove("doc").apply();
                js("window.__folderPicked&&window.__folderPicked(" + JSONObject.quote(name) + ")");
            }
        }
    }

    private void js(String code) {
        if (web != null) web.evaluateJavascript(code, null);
    }

    @Override
    public void onBackPressed() {
        // Let the page close an open panel first, then step back through tabs, then exit.
        web.evaluateJavascript("window.__back ? window.__back() : false", result -> {
            if ("true".equals(result)) return;
            if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        resumed = true;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.cancel(ID_DONE);
    }

    @Override
    protected void onPause() {
        resumed = false;
        js("window.__flush && window.__flush()");
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(restDone);
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }
}
