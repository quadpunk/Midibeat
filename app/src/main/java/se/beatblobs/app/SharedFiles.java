package se.beatblobs.app;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Songs that another app shares with the game ("Share" or "Open with" in a file manager, also one that reads a NAS).
 * The page fetches them from its own address: shared/list, shared/NUMBER and shared/done?last=NUMBER. Nothing is stored here.
 * A challenge from another player ("midibeat:", opened from the game's web page) is handed out once at shared/text.
 */
final class SharedFiles {
    private static final String PATH = "/assets/www/shared/";
    private static final int MAX = 1000;

    private static final class Item {
        final int id;
        final Uri uri;
        volatile String displayName;
        Item(int id, Uri uri) { this.id = id; this.uri = uri; }
    }

    private final Context context;
    private final List<Item> items = new ArrayList<>();
    private int next = 1;
    private String challenge = "";

    SharedFiles(Context context) { this.context = context.getApplicationContext(); }

    /** Notes the files of an intent. True if there were any. */
    @SuppressWarnings("deprecation")
    synchronized boolean take(Intent i) {
        if (i == null) return false;
        List<Uri> found = new ArrayList<>();
        try {
            String action = i.getAction();
            if (Intent.ACTION_VIEW.equals(action) && i.getData() != null && "midibeat".equals(i.getData().getScheme())) {
                String link = i.getData().toString();
                if (link.length() > 8000) return false;
                challenge = link;
                return true;
            } else if (Intent.ACTION_VIEW.equals(action)) {
                found.add(i.getData());
            } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
                ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (l != null) found.addAll(l);
            } else if (Intent.ACTION_SEND.equals(action)) {
                found.add(i.getParcelableExtra(Intent.EXTRA_STREAM));
            } else return false;
            ClipData clip = i.getClipData();
            if (clip != null) for (int k = 0; k < clip.getItemCount(); k++) {
                Uri u = clip.getItemAt(k).getUri();
                if (u != null && !found.contains(u)) found.add(u);
            }
        } catch (RuntimeException damaged) {
            return false;
        }
        boolean any = false;
        for (Uri u : found) {
            // Only what another app hands out: never a path, and nothing of our own.
            if (u == null || !ContentResolver.SCHEME_CONTENT.equals(u.getScheme()) || items.size() >= MAX) continue;
            String owner = u.getAuthority();
            if (owner == null || owner.startsWith(context.getPackageName())) continue;
            items.add(new Item(next++, u));
            any = true;
        }
        return any;
    }

    /** Called on WebView's own background thread. null: not one of these addresses. */
    WebResourceResponse answer(Uri page) {
        String path = page.getPath();
        if (path == null || !path.startsWith(PATH) || !"appassets.androidplatform.net".equals(page.getHost())) return null;
        String what = path.substring(PATH.length());
        try {
            if ("list".equals(what)) {
                JSONArray a = new JSONArray();
                for (Item it : copy()) {
                    // Providers may query a NAS for the display name. Resolve it once per handoff.
                    if (it.displayName == null) it.displayName = name(it.uri);
                    a.put(new JSONObject().put("id", it.id).put("name", it.displayName));
                }
                return new WebResourceResponse("application/json", "utf-8", new ByteArrayInputStream(a.toString().getBytes(StandardCharsets.UTF_8)));
            }
            if ("text".equals(what)) {
                String text;
                synchronized (this) { text = challenge; challenge = ""; }
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8)));
            }
            if ("done".equals(what)) {
                int last = Integer.parseInt(String.valueOf(page.getQueryParameter("last")));
                synchronized (this) {
                    for (int k = items.size() - 1; k >= 0; k--) if (items.get(k).id <= last) items.remove(k);
                }
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }
            int id = Integer.parseInt(what);
            for (Item it : copy()) if (it.id == id) {
                InputStream in = context.getContentResolver().openInputStream(it.uri);
                if (in != null) return new WebResourceResponse("application/octet-stream", null, in);
            }
        } catch (Exception unreadable) {
            // the file is gone, or the other app no longer lets us read it
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
    }

    private synchronized List<Item> copy() { return new ArrayList<>(items); }

    private String name(Uri u) {
        String n = null;
        try (Cursor c = context.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) n = c.getString(0);
        } catch (RuntimeException ignored) { }
        if (n == null || n.isEmpty()) n = u.getLastPathSegment();
        if (n == null || n.isEmpty()) n = "song";
        n = n.substring(n.lastIndexOf('/') + 1);
        if (n.lastIndexOf('.') < 1) {
            String type = null;
            try { type = context.getContentResolver().getType(u); } catch (RuntimeException ignored) { }
            String ext = type == null ? null : MimeTypeMap.getSingleton().getExtensionFromMimeType(type);
            n += "." + (ext == null ? "mp3" : ext);
        }
        return n;
    }
}
