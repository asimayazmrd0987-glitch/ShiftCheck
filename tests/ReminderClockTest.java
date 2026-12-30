package com.shiftcheck.app;

public final class ReminderClockTest {
  private static int checks;

  static void check(long expected, long actual) {
    if (expected != actual) throw new AssertionError(expected + " vs " + actual);
    checks++;
  }

  public static void main(String[] args) {
    long start = 30000000L, minute = 60000L;
    long before = (start - 120) * minute;
    check(-1, ReminderClock.trigger(start, 0, -1, before, false));
    check(-1, ReminderClock.trigger(start, 25, 15, before, true));
    check(-1, ReminderClock.trigger(start, 25, 30, start * minute, false));
    check(-1, ReminderClock.trigger(start, 25, 30, (start + 1) * minute, false));
    check(0, ReminderClock.trigger(start, 25, 15, (start - 40) * minute, false));
    check(0, ReminderClock.trigger(start, 25, 15, (start - 1) * minute, false));
    check((start - 40) * minute, ReminderClock.trigger(start, 25, 15, before, false));
    check((start - 25) * minute, ReminderClock.trigger(start, 25, 0, before, false));
    check(0, ReminderClock.trigger(start, 0, 0, start * minute, false));
    check(0, ReminderClock.trigger(start, 0, 0, (start + 9) * minute, false));
    check(-1, ReminderClock.trigger(start, 0, 0, (start + 10) * minute, false));
    for (int travel = 0; travel <= 720; travel++) {
      for (int lead : new int[] {0, 15, 30, 60, 120}) {
        long target = (start - travel - lead) * minute;
        check(target, ReminderClock.trigger(start, travel, lead, target - 1, false));
        check(-1, ReminderClock.trigger(start, travel, lead, target, true));
      }
    }
    System.out.println("Reminder clock passed " + checks + " checks");
  }
}
