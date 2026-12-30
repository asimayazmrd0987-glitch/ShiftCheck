package com.shiftcheck.app;

/** The stored start is epoch minutes. Lead is measured before departure. */
final class ReminderClock {
  static final long IGNORE = -1, DUE = 0;

  static long trigger(long start, int travel, int lead, long now, boolean delivered) {
    // At-departure with zero commute targets the actual start instant.
    // Allow a small delivery window for inexact Android alarms in that case.
    long grace = travel == 0 && lead == 0 ? 10 : 0;
    if (lead < 0 || delivered || (start + grace) * 60000L <= now) return IGNORE;
    long target = (start - travel - lead) * 60000L;
    return target <= now ? DUE : target;
  }
}
