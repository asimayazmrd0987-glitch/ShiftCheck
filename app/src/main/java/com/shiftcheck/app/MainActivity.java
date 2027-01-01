package com.shiftcheck.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.provider.CalendarContract;
import android.provider.CalendarContract.*;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Offline Android host. Only the packaged page can use the limited JS interface. */
public final class MainActivity extends Activity {
  private static final int READ = 81, PICK = 82;
  private static final String ROOT = "file:///android_asset/";
  private final ExecutorService worker = Executors.newSingleThreadExecutor();
  private WebView web;
  private PlayStore store;
  private ReportFile pendingReport;
  private static final int SAVE_REPORT = 83;

  private boolean scanAllowed(boolean count) {
    if (!store.limitScans()) return true;
    String today = java.time.LocalDate.now().toString();
    int used = today.equals(prefs.getString("scanDay","")) ? prefs.getInt("scanCount",0) : 0;
    if (used >= 5) {
      send("limit","");
      return false;
    }
    if (count) prefs.edit().putString("scanDay",today).putInt("scanCount",used+1).apply();
    return true;
  }
  private TextRecognizer recognizer;
  private boolean ready;
  private Intent incoming;
  private JSONObject range;
  private SharedPreferences prefs;
  private boolean sampleAlert;
  private FrameLayout frame;

  @Override
  public void onConfigurationChanged(android.content.res.Configuration config) {
    super.onConfigurationChanged(config);
    if (ready) send("systemTheme", "");
  }

  private void paint(boolean dark) {
    int bg = dark ? 0xff0b1c1b : 0xfff4f6f2;
    getWindow().setStatusBarColor(bg);
    getWindow().setNavigationBarColor(dark ? 0xff142a27 : Color.WHITE);
    getWindow()
        .getDecorView()
        .setSystemUiVisibility(
            dark
                ? 0
                : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    frame.setBackgroundColor(bg);
    web.setBackgroundColor(bg);
  }

  @Override
  protected void onResume() {
    super.onResume();
    if (ready) store.refresh();
    Reminders.reconcile(this);
    if (ready) send("alerts", Reminders.enabled(this) ? "on" : "off");
  }

  private void alertPermission(boolean test) {
    sampleAlert = test;
    if (Build.VERSION.SDK_INT >= 33
        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED) {
      requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 83);
    } else finishAlert();
  }

  private void finishAlert() {
    boolean on = Reminders.enabled(this);
    send("alerts", on ? "on" : "off");
    if (!on) send("notice", "Notifications blocked. Open reminder settings to allow them.");
    else {
      Reminders.reconcile(this);
      if (sampleAlert) {
        Reminders.post(
            this, "demo", "ShiftCheck is ready", "Your shift reminders will appear here.");
        send("notice", "Test notification sent. Check your notification panel.");
      }
    }
    sampleAlert = false;
  }

  @Override
  public void onCreate(Bundle b) {
    super.onCreate(b);
    store = new PlayStore(this, this::send);
    prefs = getSharedPreferences("local", MODE_PRIVATE);
    getWindow().setStatusBarColor(0xfff6f7f3);
    getWindow().setNavigationBarColor(Color.WHITE);
    getWindow()
        .getDecorView()
        .setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    frame = new FrameLayout(this);
    frame.setBackgroundColor(0xfff6f7f3);
    if (Build.VERSION.SDK_INT >= 35)
      frame.setOnApplyWindowInsetsListener(
          (v, insets) -> {
            Insets i =
                insets.getInsets(
                    WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return insets;
          });
    web = new WebView(this);
    web.setWebChromeClient(new WebChromeClient());
    frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
    setContentView(frame);
    WebSettings s = web.getSettings();
    s.setAllowContentAccess(false);
    s.setAllowFileAccess(false);
    s.setJavaScriptEnabled(true);
    s.setBlockNetworkLoads(true);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    web.setWebViewClient(
        new WebViewClient() {
          @Override
          public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return true;
          }

          @Override
          public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            // Android serves packaged assets directly, with filesystem access disabled.
            if (r.getUrl().toString().startsWith(ROOT)) return null;
            return new WebResourceResponse(
                "text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
          }

          @Override
          public void onPageFinished(WebView v, String url) {
            if ((ROOT + "index.html").equals(url)) {
              ready = true;
              store.refresh();
              consume();
            }
          }
        });
    web.addJavascriptInterface(new Bridge(), "Device");
    if (b == null) incoming = getIntent();
    web.loadUrl(ROOT + "index.html");
  }

  @Override
  protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    incoming = i;
    consume();
  }

  private void consume() {
    if (!ready || incoming == null) return;
    Intent i = incoming;
    incoming = null;
    if (i.hasExtra("shift")) {
      send("shift", i.getStringExtra("shift"));
      return;
    }
    if (!Intent.ACTION_SEND.equals(i.getAction())) return;
    try {
      if ("text/plain".equals(i.getType())) send("text", i.getStringExtra(Intent.EXTRA_TEXT));
      else scan((Uri) i.getParcelableExtra(Intent.EXTRA_STREAM));
    } catch (Exception e) {
      send("error", "Could not read this shared item.");
    }
  }

  private void send(String kind, Object data) {
    String js =
        "window.receive("
            + JSONObject.quote(kind)
            + ","
            + (data instanceof JSONArray
                ? data.toString()
                : JSONObject.quote(
                    Objects.toString(data, "").replace("\u2028", " ").replace("\u2029", " ")))
            + ")";
    runOnUiThread(
        () -> {
          if (web != null) web.evaluateJavascript(js, null);
        });
  }

  private final class Bridge {
    @JavascriptInterface
    public String read() {
      return prefs.getString("v1", "");
    }

    @JavascriptInterface
    public boolean save(String content) {
      if (content == null || content.length() > 4000000) return false;
      if (!prefs.edit().putString("v1", content).commit()) return false;
      runOnUiThread(
          () -> {
            if (web != null) Reminders.reconcile(MainActivity.this);
          });
      return true;
    }

    @JavascriptInterface
    public boolean systemDark() {
      return (getResources().getConfiguration().uiMode
              & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
          == android.content.res.Configuration.UI_MODE_NIGHT_YES;
    }

    @JavascriptInterface
    public boolean alertsEnabled() {
      return Reminders.enabled(MainActivity.this);
    }

    @JavascriptInterface
    public void action(String name, String data) {
      runOnUiThread(
          () -> {
            try {
              JSONObject o = new JSONObject(data);
              switch (name) {
                case "restore":
                  store.refresh();
                  break;
                case "manage":
                  startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/account/subscriptions")));
                  break;
                case "buy":
                  store.buy(o.getString("id"));
                  break;
                case "reportFile":
                  if (!store.active()) {
                    send("notice","Restore Pro before exporting.");
                    break;
                  }
                  pendingReport = new ReportFile(o);
                  startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                      .addCategory(Intent.CATEGORY_OPENABLE)
                      .setType(pendingReport.pdf ? "application/pdf" : "text/csv")
                      .putExtra(Intent.EXTRA_TITLE,"ShiftCheck-"+pendingReport.start+"-"+pendingReport.currency+
                          (pendingReport.pdf ? ".pdf" : ".csv")), SAVE_REPORT);
                  break;
                case "theme":
                  paint(o.getBoolean("dark"));
                  break;
                case "alerts":
                  alertPermission(o.optBoolean("test"));
                  break;
                case "settings":
                  startActivity(
                      new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                          .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName()));
                  break;
                case "clearAlert":
                  getSystemService(NotificationManager.class).cancel(o.getString("uid"), 1);
                  break;
                case "clearAll":
                  getSystemService(NotificationManager.class).cancelAll();
                  break;
                case "scan":
                  if (!scanAllowed(false)) break;
                  startActivityForResult(
                      new Intent(Intent.ACTION_OPEN_DOCUMENT)
                          .setType("image/*")
                          .addCategory(Intent.CATEGORY_OPENABLE),
                      PICK);
                  break;
                case "busy":
                  range = o;
                  if (checkSelfPermission(Manifest.permission.READ_CALENDAR)
                      == PackageManager.PERMISSION_GRANTED) readCalendar(o);
                  else requestPermissions(new String[] {Manifest.permission.READ_CALENDAR}, READ);
                  break;
                case "add":
                  startActivity(
                      new Intent(Intent.ACTION_INSERT, Events.CONTENT_URI)
                          .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, o.getLong("start"))
                          .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, o.getLong("end"))
                          .putExtra(Events.TITLE, o.getString("title")));
                  break;
                case "copy":
                  getSystemService(ClipboardManager.class)
                      .setPrimaryClip(ClipData.newPlainText("ShiftCheck", o.getString("text")));
                  send("notice", "Copied");
                  break;
                case "share":
                  startActivity(
                      Intent.createChooser(
                          new Intent(Intent.ACTION_SEND)
                              .setType("text/plain")
                              .putExtra(Intent.EXTRA_TEXT, o.getString("text")),
                          "Share via"));
                  break;
              }
            } catch (ActivityNotFoundException e) {
              send("error", "No compatible app found. Check your calendar or file manager.");
            } catch (Exception e) {
              send("error", "This action could not be completed.");
            }
          });
    }
  }

  @Override
  public void onRequestPermissionsResult(int id, String[] names, int[] grants) {
    super.onRequestPermissionsResult(id, names, grants);
    if (id == 83) {
      finishAlert();
      return;
    }
    if (id == READ) {
      if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED && range != null)
        readCalendar(range);
      else send("calendarError", "Calendar unavailable. You can still enter your availability.");
    }
  }

  private void readCalendar(JSONObject o) {
    worker.execute(
        () -> {
          try {
            long a = o.getLong("start"), z = o.getLong("end");
            if (z <= a || z - a > 4 * 86400000L) throw new IllegalArgumentException();
            String[] columns = {
              Instances.BEGIN,
              Instances.END,
              Instances.AVAILABILITY,
              Instances.SELF_ATTENDEE_STATUS,
              Instances.ALL_DAY
            };
            JSONArray list = new JSONArray().put(o.getString("key"));
            try (Cursor c = Instances.query(getContentResolver(), columns, a, z)) {
              if (c == null) throw new IllegalStateException();
              while (c.moveToNext()) {
                if (c.getInt(2) == Events.AVAILABILITY_FREE
                    || c.getInt(3) == Attendees.ATTENDEE_STATUS_DECLINED) continue;
                long begin = c.getLong(0), end = c.getLong(1);
                if (c.getInt(4) == 1) {
                  begin = localDay(begin);
                  end = localDay(end);
                }
                list.put(new JSONArray().put(begin).put(end));
              }
            }
            send("calendar", list);
          } catch (Exception e) {
            send("calendarError", "Could not load calendar. Check access in Android settings.");
          }
        });
  }

  private long localDay(long utc) {
    return java.time.Instant.ofEpochMilli(utc)
        .atZone(java.time.ZoneOffset.UTC)
        .toLocalDate()
        .atStartOfDay(java.time.ZoneId.systemDefault())
        .toInstant()
        .toEpochMilli();
  }

  @Override
  protected void onActivityResult(int id, int result, Intent data) {
    super.onActivityResult(id, result, data);
    if (id == SAVE_REPORT) {
      ReportFile report = pendingReport;
      pendingReport = null;
      if (result != RESULT_OK || data == null || data.getData() == null) return;
      if (report == null) { send("notice","Select your report again."); return; }
      worker.execute(() -> {
        try (OutputStream output = getContentResolver().openOutputStream(data.getData(),"wt")) {
          report.write(output);
        } catch (Exception ex) {
          send("notice","Could not save report. Try another folder.");
          return;
        }
        send("notice","Report saved.");
      });
      return;
    }
    if (id == PICK && result == RESULT_OK && data != null) scan(data.getData());
  }

  private void scan(Uri uri) {
    if (!scanAllowed(false)) return;
    if (uri == null
        || !"content".equals(uri.getScheme())
        || checkUriPermission(
                uri,
                android.os.Process.myPid(),
                android.os.Process.myUid(),
                Intent.FLAG_GRANT_READ_URI_PERMISSION)
            != PackageManager.PERMISSION_GRANTED) {
      send("error", "Share an image with read access or pick it from Files.");
      return;
    }
    send("scanning", "");
    worker.execute(
        () -> {
          try {
            Bitmap bmp =
                ImageDecoder.decodeBitmap(
                    ImageDecoder.createSource(getContentResolver(), uri),
                    (decoder, info, source) -> {
                      int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                      double scale = Math.min(1d, 2600d / Math.max(w, h));
                      decoder.setTargetSize(
                          Math.max(1, (int) (w * scale)), Math.max(1, (int) (h * scale)));
                      decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    });
            runOnUiThread(
                () -> {
                  if (web == null) {
                    bmp.recycle();
                    return;
                  }
                  try {
                    if (recognizer == null)
                      recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                    recognizer
                        .process(InputImage.fromBitmap(bmp, 0))
                        .addOnSuccessListener(x -> {
                          if (x.getText().trim().isEmpty() || scanAllowed(true)) send("text", x.getText());
                        })
                        .addOnFailureListener(
                            e ->
                                send(
                                    "error",
                                    "Recognition failed. Try a clearer crop or paste the text."))
                        .addOnCompleteListener(task -> bmp.recycle());
                  } catch (Exception e) {
                    bmp.recycle();
                    send("error", "Text recognition unavailable. Paste the message instead.");
                  }
                });
          } catch (Exception | OutOfMemoryError e) {
            send("error", "Could not decode this image. Try a smaller screenshot.");
          }
        });
  }

  @Override
  public void onBackPressed() {
    if (ready && web != null)
      web.evaluateJavascript(
          "window.goBack()",
          v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
          });
    else super.onBackPressed();
  }

  @Override
  protected void onDestroy() {
    store.close();
    worker.shutdownNow();
    if (recognizer != null) recognizer.close();
    if (web != null) {
      web.removeJavascriptInterface("Device");
      web.destroy();
      web = null;
    }
    super.onDestroy();
  }
}
