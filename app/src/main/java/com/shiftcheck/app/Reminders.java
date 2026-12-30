package com.shiftcheck.app;

import android.app.*;
import android.content.*;
import android.text.format.DateFormat;
import java.util.*;
import org.json.*;

/** One inexact alarm for the next deadline. Always re-read the current saved shifts. */
public final class Reminders extends BroadcastReceiver {
  private static final String CHANNEL = "shift_departures";

  @Override
  public void onReceive(Context c, Intent i) {
    reconcile(c);
  }

  static boolean enabled(Context c) {
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    nm.createNotificationChannel(
        new NotificationChannel(CHANNEL, "Shift reminders", NotificationManager.IMPORTANCE_HIGH));
    return nm.areNotificationsEnabled()
        && nm.getNotificationChannel(CHANNEL).getImportance()
            != NotificationManager.IMPORTANCE_NONE;
  }

  static void post(Context c, String uid, String title, String body) {
    Intent open =
        new Intent(c, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra("shift", uid);
    PendingIntent click =
        PendingIntent.getActivity(
            c,
            uid.hashCode(),
            open,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification notification =
        new Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.alert)
            .setContentTitle(title)
            .setContentText(body)
            .setCategory(Notification.CATEGORY_REMINDER)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(click)
            .setAutoCancel(true)
            .build();
    c.getSystemService(NotificationManager.class).notify(uid, 1, notification);
  }

  static void reconcile(Context c) {
    SharedPreferences prefs = c.getSharedPreferences("local", Context.MODE_PRIVATE);
    AlarmManager am = c.getSystemService(AlarmManager.class);
    PendingIntent alarm =
        PendingIntent.getBroadcast(
            c,
            0,
            new Intent(c, Reminders.class),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    long next = Long.MAX_VALUE, now = System.currentTimeMillis();
    Set<String> old = prefs.getStringSet("sent", Collections.emptySet());
    Set<String> sent = new HashSet<>();
    try {
      JSONArray records = new JSONObject(prefs.getString("v1", "{}")).optJSONArray("records");
      if (records != null && enabled(c)) {
        for (int i = 0; i < records.length(); i++) {
          JSONObject r = records.getJSONObject(i);
          long start = r.getLong("a");
          int trip = r.optInt("trip"), lead = r.optInt("lead", -1);
          String uid = r.getString("uid");
          String token = uid + "/" + start + "/" + trip + "/" + lead;
          if (r.getLong("b") * 60000L <= now) continue;
          if (old.contains(token)) sent.add(token);
          long target = ReminderClock.trigger(start, trip, lead, now, old.contains(token));
          if (target == ReminderClock.IGNORE) continue;
          if (target == ReminderClock.DUE) {
            java.text.DateFormat fmt = DateFormat.getTimeFormat(c);
            String message = "Starts " + fmt.format(new Date(start * 60000L));
            if (trip > 0) message += " · Leave by " + fmt.format(new Date((start - trip) * 60000L));
            post(c, uid, r.optString("name", "Upcoming shift"), message);
            sent.add(token);
          } else next = Math.min(next, target);
        }
      } else if (records != null) sent.addAll(old);
      if (!old.equals(sent)) prefs.edit().putStringSet("sent", sent).apply();
      if (next == Long.MAX_VALUE) am.cancel(alarm);
      else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm);
    } catch (JSONException | RuntimeException e) {
      android.util.Log.w("ShiftCheck", "Unable to refresh shift alerts", e);
    }
  }
}
