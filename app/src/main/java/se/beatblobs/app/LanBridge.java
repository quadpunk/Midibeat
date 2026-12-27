package se.beatblobs.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/**
 * Versus on two devices: finds the other device on the local network and carries messages for the page (lan.js).
 * Runs only while the player has the invitation or search open, plays such a match, or has chosen to be visible in the menus. Everything on Android's main thread
 * except the sockets in LanLink.
 */
public final class LanBridge {
    private static final String TYPE = "_midibeat._tcp", OPEN = "_midibeat-open._tcp";
    private final Activity activity;
    private final WebView web;
    private final NsdManager nsd;
    private LanLink link;
    private NsdManager.RegistrationListener registered;
    private NsdManager.DiscoveryListener searching;
    private final Map<String, NsdServiceInfo> found = new HashMap<>();
    private final ArrayDeque<NsdServiceInfo> waiting = new ArrayDeque<>();
    private boolean resolving, gone;

    public LanBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        nsd = (NsdManager) activity.getSystemService(Context.NSD_SERVICE);
    }

    /** Opens for one guest and announces the name on the local network. */
    @JavascriptInterface
    public void host(String name) { announce(name, TYPE); }

    /** The same for a player who is only in the menus and has chosen to be visible. */
    @JavascriptInterface
    public void open(String name) { announce(name, OPEN); }

    private void announce(String name, String type) {
        ui(() -> {
            stopNow();
            try {
                link = new LanLink(listener());
                int port = link.host();
                tell("address", address() + ":" + port);
                if (nsd == null) return;
                NsdServiceInfo i = new NsdServiceInfo();
                i.setServiceName(shorten(name));
                i.setServiceType(type);
                i.setPort(port);
                registered = new NsdManager.RegistrationListener() {
                    @Override public void onServiceRegistered(NsdServiceInfo info) { }
                    @Override public void onRegistrationFailed(NsdServiceInfo info, int error) { ui(() -> { if (registered == this) registered = null; tell("hidden", ""); }); }
                    @Override public void onServiceUnregistered(NsdServiceInfo info) { }
                    @Override public void onUnregistrationFailed(NsdServiceInfo info, int error) { }
                };
                nsd.registerService(i, NsdManager.PROTOCOL_DNS_SD, registered);
            } catch (Exception e) { stopNow(); tell("error", ""); }
        });
    }

    /** Looks for hosts. Each one comes as "found" with its name, and "lost" when it goes away. */
    @JavascriptInterface
    public void find() { ui(() -> { stopNow(); search(TYPE, "found", "lost"); }); }

    /** While hosting: looks for visible players, who come as "near" and "away". */
    @JavascriptInterface
    public void look() { ui(() -> { if (link != null && searching == null && nsd != null) search(OPEN, "near", "away"); }); }

    private void search(String type, String come, String go) {
        if (nsd == null) { tell("hidden", ""); return; }
        searching = new NsdManager.DiscoveryListener() {
            @Override public void onDiscoveryStarted(String t) { }
            @Override public void onDiscoveryStopped(String t) { }
            @Override public void onStartDiscoveryFailed(String t, int error) { ui(() -> { if (searching == this) searching = null; tell("hidden", ""); }); }
            @Override public void onStopDiscoveryFailed(String t, int error) { }
            @Override public void onServiceFound(NsdServiceInfo info) { ui(() -> { if (searching != this) return; waiting.add(info); resolve(come); }); }
            @Override public void onServiceLost(NsdServiceInfo info) { ui(() -> { if (searching == this && found.remove(info.getServiceName()) != null) tell(go, info.getServiceName()); }); }
        };
        try { nsd.discoverServices(type, NsdManager.PROTOCOL_DNS_SD, searching); }
        catch (RuntimeException e) { searching = null; tell("hidden", ""); }
    }

    // Older Android versions can only look up one address at a time.
    @SuppressWarnings("deprecation")
    private void resolve(String come) {
        if (resolving || waiting.isEmpty() || nsd == null) return;
        resolving = true;
        final NsdManager.DiscoveryListener by = searching;
        try {
            nsd.resolveService(waiting.poll(), new NsdManager.ResolveListener() {
                @Override public void onResolveFailed(NsdServiceInfo info, int error) { ui(() -> next()); }
                @Override public void onServiceResolved(NsdServiceInfo info) {
                    ui(() -> {
                        if (searching != null && searching == by && LanLink.local(info.getHost())) {
                            found.put(info.getServiceName(), info);
                            tell(come, info.getServiceName());
                        }
                        next();
                    });
                }
                // A search begun meanwhile has its own word for what it finds.
                private void next() { resolving = false; resolve(searching == by ? come : come.equals("near") ? "found" : "near"); }
            });
        } catch (RuntimeException e) { resolving = false; }
    }

    /** The page of the system's settings where a hotspot is turned on or a Wi-Fi is chosen. The game changes nothing itself. */
    @JavascriptInterface
    public void settings(String what) {
        ui(() -> {
            Intent[] ways = "hotspot".equals(what)
                ? new Intent[]{new Intent("android.settings.TETHER_SETTINGS"), new Intent().setClassName("com.android.settings", "com.android.settings.TetherSettings"), new Intent(Settings.ACTION_WIRELESS_SETTINGS)}
                : new Intent[]{new Intent(Settings.ACTION_WIFI_SETTINGS), new Intent(Settings.ACTION_WIRELESS_SETTINGS)};
            for (Intent i : ways) {
                try { activity.startActivity(i); return; } catch (RuntimeException ignored) { } // not on this device: the next one
            }
            tell("nosettings", "");
        });
    }

    /** A name that came with "found". */
    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public void join(String name) {
        ui(() -> {
            NsdServiceInfo i = found.get(name);
            if (i == null) { tell("error", ""); return; }
            go(i.getHost(), i.getPort());
        });
    }

    /** The address the host's screen shows, for networks that do not let devices find each other: 192.168.1.5:41234 */
    @JavascriptInterface
    public void joinAddress(String text) {
        ui(() -> {
            try {
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3}):(\\d{1,5})").matcher(text.trim());
                if (!m.matches()) throw new IllegalArgumentException();
                byte[] b = new byte[4];
                for (int i = 0; i < 4; i++) {
                    int v = Integer.parseInt(m.group(i + 1));
                    if (v > 255) throw new IllegalArgumentException();
                    b[i] = (byte) v;
                }
                go(InetAddress.getByAddress(b), Integer.parseInt(m.group(5))); // no name lookup
            } catch (Exception e) { tell("error", ""); }
        });
    }

    private void go(InetAddress address, int port) {
        stopNow();
        link = new LanLink(listener());
        link.join(address, port);
    }

    /** The player said yes to the guest. The device is no longer announced. */
    @JavascriptInterface public void accept() { ui(() -> { if (link != null) link.accept(); quiet(); }); }
    @JavascriptInterface public void drop() { ui(() -> { if (link != null) link.drop(); }); }
    @JavascriptInterface public void stop() { ui(this::stopNow); }

    @JavascriptInterface
    public void send(String text) { ui(() -> { if (link != null) link.text(text); }); }

    @JavascriptInterface
    public void sendData(String base64) {
        ui(() -> {
            try { if (link != null) link.data(Base64.decode(base64, Base64.NO_WRAP)); } catch (IllegalArgumentException ignored) { }
        });
    }

    /** Called by the Activity on the main thread. */
    public void close() { gone = true; stopNow(); }

    private LanLink.Listener listener() {
        return new LanLink.Listener() {
            private boolean mine() { return link != null && this == current; }
            @Override public void state(String s) { ui(() -> { if (mine()) tell(s, ""); }); }
            @Override public void text(String s) { ui(() -> { if (mine()) tell("text", s); }); }
            @Override public void data(byte[] b) {
                final String s = Base64.encodeToString(b, Base64.NO_WRAP);
                ui(() -> { if (mine()) tell("data", s); });
            }
            { current = this; }
        };
    }
    private LanLink.Listener current;

    private void stopNow() {
        quiet();
        if (link != null) link.close();
        link = null;
        current = null;
        found.clear();
        waiting.clear();
    }

    private void quiet() {
        try { if (registered != null) nsd.unregisterService(registered); } catch (RuntimeException ignored) { }
        try { if (searching != null) nsd.stopServiceDiscovery(searching); } catch (RuntimeException ignored) { }
        registered = null;
        searching = null;
    }

    private void ui(Runnable r) { activity.runOnUiThread(() -> { if (!gone) r.run(); }); }

    private void tell(String type, String detail) {
        web.evaluateJavascript("window.__bbLan&&window.__bbLan(" + JSONObject.quote(type) + "," + JSONObject.quote(detail) + ")", null);
    }

    private static String shorten(String name) {
        String n = name == null ? "" : name.trim();
        if (n.isEmpty()) n = "MIDI-Beat";
        return n.substring(0, n.offsetByCodePoints(0, Math.min(15, n.codePointCount(0, n.length()))));
    }

    /** This device on the Wi-Fi or its own hotspot. */
    private static String address() {
        String best = "";
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress() && (best.isEmpty() || n.getName().startsWith("wlan") || n.getName().startsWith("ap"))) best = a.getHostAddress();
            }
        } catch (Exception ignored) { }
        return best;
    }
}
