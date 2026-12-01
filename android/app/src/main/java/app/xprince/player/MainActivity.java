package app.xprince.player;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.KeyEvent;
import android.view.PixelCopy;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Tam ekran oynatıcı. Arayüz APK içine gömülü web sayfasıdır (assets/player);
 * bu sınıf ona cihaz bilgisi, medya önbelleği, parlaklık ve ekran görüntüsü köprüsü sağlar.
 */
public class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/player/index.html";
    private WebView web;
    private SharedPreferences prefs;
    private File mediaDir;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService downloader = Executors.newSingleThreadExecutor();
    private long lastBack;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("xp", MODE_PRIVATE);
        mediaDir = new File(getFilesDir(), "media");
        //noinspection ResultOfMethodCallIgnored
        mediaDir.mkdirs();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        createWeb();
    }

    private void createWeb() {
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        // Gömülü sayfa (file://) sunucuya ve cihazdaki önbelleğe erişebilsin
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public Bitmap getDefaultVideoPoster() {
                // Varsayılan gri "oynat" simgesi yerine saydam tek piksel: video yüklenirken ekranda simge görünmez
                return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // WebView işlemi çökerse ekran boş kalmasın: yeniden kur
                ui.post(() -> { try { view.destroy(); } catch (Exception ignored) {} createWeb(); });
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "XPNative");
        setContentView(web);
        web.loadUrl(PAGE);
        web.requestFocus();
    }

    @Override
    protected void onResume() {
        super.onResume();
        immersive();
        if (web != null) web.onResume();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            web.evaluateJavascript("window.__xpMenu&&window.__xpMenu()", null);
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            // Tek basışta ayar menüsü, 2 sn içinde ikinci basışta çıkış
            long now = SystemClock.elapsedRealtime();
            if (now - lastBack < 2000) finish();
            else web.evaluateJavascript("window.__xpMenu&&window.__xpMenu()", null);
            lastBack = now;
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        downloader.shutdownNow();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private static String sha1(String s) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-1").digest(s.getBytes("UTF-8"));
            StringBuilder b = new StringBuilder();
            for (byte x : d) b.append(String.format("%02x", x));
            return b.toString();
        } catch (Exception e) {
            return String.valueOf(s.hashCode());
        }
    }

    private File cacheFile(String src) {
        int dot = src.lastIndexOf('.');
        String ext = dot >= 0 && src.length() - dot <= 6 ? src.substring(dot).replaceAll("[^.A-Za-z0-9]", "") : "";
        return new File(mediaDir, sha1(src) + ext);
    }

    private void js(String fn, String... args) {
        StringBuilder b = new StringBuilder("window.").append(fn).append("&&window.").append(fn).append("(");
        for (int i = 0; i < args.length; i++) {
            if (i > 0) b.append(',');
            b.append(JSONObject.quote(args[i]));
        }
        b.append(")");
        ui.post(() -> { if (web != null) web.evaluateJavascript(b.toString(), null); });
    }

    private void download(String src, String base) {
        File out = cacheFile(src);
        if (out.exists() && out.length() > 0) return;
        File part = new File(out.getPath() + ".part");
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + src).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            if (c.getResponseCode() != 200) return;
            try (InputStream in = c.getInputStream(); FileOutputStream fo = new FileOutputStream(part)) {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) fo.write(buf, 0, n);
            }
            if (part.renameTo(out)) js("__xpCached", src, "file://" + out.getAbsolutePath());
        } catch (Exception e) {
            //noinspection ResultOfMethodCallIgnored
            part.delete();
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private String localIp() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses()))
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) return a.getHostAddress();
            }
        } catch (Exception ignored) {
        }
        return "";
    }

    private void sendShot(Bitmap bmp) {
        if (bmp == null) return;
        int w = bmp.getWidth(), h = bmp.getHeight();
        float k = Math.min(1f, 960f / Math.max(w, h));
        Bitmap small = k < 1f ? Bitmap.createScaledBitmap(bmp, Math.round(w * k), Math.round(h * k), true) : bmp;
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        small.compress(Bitmap.CompressFormat.JPEG, 72, bo);
        js("__xpShot", "data:image/jpeg;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP));
    }

    /** Web sayfasının çağırdığı köprü (window.XPNative). */
    private class Bridge {
        @JavascriptInterface
        public String getStore(String key) {
            String v = prefs.getString(key, "");
            if ("server".equals(key) && v.isEmpty()) return BuildConfig.DEFAULT_SERVER;
            return v;
        }

        @JavascriptInterface
        public void setStore(String key, String value) {
            prefs.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        public String getCached(String src) {
            File f = cacheFile(src);
            return f.exists() && f.length() > 0 ? "file://" + f.getAbsolutePath() : "";
        }

        /** Listedeki dosyaları indirir, listede olmayanları siler. */
        @JavascriptInterface
        public void cacheMedia(String listJson, String base) {
            try {
                JSONArray arr = new JSONArray(listJson);
                Set<String> keep = new HashSet<>();
                String[] srcs = new String[arr.length()];
                for (int i = 0; i < arr.length(); i++) {
                    srcs[i] = arr.getString(i);
                    keep.add(cacheFile(srcs[i]).getName());
                }
                downloader.execute(() -> {
                    File[] files = mediaDir.listFiles();
                    if (files != null) for (File f : files) if (!keep.contains(f.getName())) //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    for (String s : srcs) download(s, base);
                });
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String getInfo() {
            JSONObject o = new JSONObject();
            try {
                DisplayMetrics dm = new DisplayMetrics();
                getWindowManager().getDefaultDisplay().getRealMetrics(dm);
                o.put("platform", "Android " + Build.VERSION.RELEASE);
                o.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
                o.put("appVersion", BuildConfig.VERSION_NAME);
                o.put("resolution", dm.widthPixels + "×" + dm.heightPixels);
                o.put("uptime", SystemClock.elapsedRealtime() / 1000);
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                ((ActivityManager) getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(mi);
                o.put("freeMem", Math.round(mi.availMem / 1048576.0));
                StatFs st = new StatFs(getFilesDir().getPath());
                o.put("freeStorage", Math.round(st.getAvailableBytes() / 1073741824.0 * 10) / 10.0);
                o.put("ip", localIp());
                String net = "";
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm != null && Build.VERSION.SDK_INT >= 23) {
                    NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
                    if (nc != null) net = nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) ? "Ethernet"
                            : nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ? "WiFi"
                            : nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "Mobil" : "";
                }
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wm != null && !"Ethernet".equals(net)) {
                    WifiInfo wi = wm.getConnectionInfo();
                    if (wi != null && wi.getNetworkId() != -1) {
                        if (net.isEmpty()) net = "WiFi";
                        o.put("wifiSignal", wi.getRssi());
                        String ssid = wi.getSSID();
                        if (ssid != null && !ssid.contains("unknown")) net = "WiFi · " + ssid.replace("\"", "");
                    }
                }
                o.put("network", net);
            } catch (Exception ignored) {
            }
            return o.toString();
        }

        @JavascriptInterface
        public void setBrightness(final float value) {
            ui.post(() -> {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.screenBrightness = value < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : Math.max(0.01f, Math.min(1f, value));
                getWindow().setAttributes(lp);
            });
        }

        @JavascriptInterface
        public void screenshot() {
            ui.post(() -> {
                try {
                    View v = getWindow().getDecorView();
                    if (v.getWidth() == 0) return;
                    final Bitmap bmp = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
                    if (Build.VERSION.SDK_INT >= 26) {
                        // PixelCopy video yüzeyini de yakalar
                        HandlerThread ht = new HandlerThread("shot");
                        ht.start();
                        PixelCopy.request(getWindow(), bmp, r -> {
                            if (r == PixelCopy.SUCCESS) sendShot(bmp);
                            ht.quitSafely();
                        }, new Handler(ht.getLooper()));
                    } else {
                        v.draw(new Canvas(bmp));
                        downloader.execute(() -> sendShot(bmp));
                    }
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void openWifi() {
            ui.post(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_WIFI_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception e) {
                    try { startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void reload() {
            // "Ekranı Yenile": web sayfalarının eski kopyası kalmasın diye WebView önbelleği de temizlenir
            ui.post(() -> { if (web != null) { web.clearCache(true); web.loadUrl(PAGE); } });
        }

        @JavascriptInterface
        public void exit() {
            ui.post(MainActivity.this::finish);
        }
    }
}
