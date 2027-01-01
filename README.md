# ShiftCheck 1.2 · Pro preview

Read [START-HERE.md](START-HERE.md) for the Android preview build, Google Play setup, verification gaps and testing plan. The default debug build previews Pro without charges. The default release disables billing. This project has not been published.

## Previous beta notes

The following 1.1 documentation is historical. For current package IDs, dependencies and release steps use the guide above and app/build.gradle.

# ShiftCheck 1.1 · Android beta

**Can I fit this shift into my day, and what will I earn after the trip?**

ShiftCheck reads a shift offer, compares the work and travel times with your availability and shows how much you can earn. You can edit a reply, save confirmed hours and review the week. The beta runs locally without an account, API key or subscription.

| Welcome | Check a shift | Set a reminder |
|:--:|:--:|:--:|
| ![Tour](docs/welcome.png) | ![Dark theme](docs/dark.png) | ![Departure reminder](docs/reminder.png) |

*Screens captured from the packaged interface in a mobile browser test. The Android system picker and calendar editor depend on your device.*

## Install 1.1

Open **ShiftCheck-1.1.apk** on Android 9 or later with an up-to-date Android System WebView. The app is labeled **ShiftCheck 1.1**. This debug build uses a separate application ID, `com.shiftcheck.app.beta11`, so it can coexist with the original without sharing a signing key. The old app keeps its own shifts and profiles. Keep it installed until you have re-entered any important records. Calendar events exported by 1.0 may still appear in busy checks. Avoid exporting duplicates.

The three-step welcome tour can be skipped. Tap the sliders in the top bar to open **Preferences**. Choose **Auto**, **Light** or **Dark**, replay the tour, or manage reminders. Auto follows the Android system setting.

### Check notifications in under a minute

1. In **Preferences**, tap **Send test notification**. Allow notifications when prompted. Check the notification panel. Tap the test alert to reopen Preferences.
2. Choose a default for new shifts, or leave reminders off and set them individually in **Schedule → saved shift**.
3. Save a future shift. A 5 PM start with 25 minutes of travel and a 15-minute reminder should show 4:20 PM. Edit the start to 6 PM and verify the planned reminder moves to 5:20 PM.
4. Choose **Off** or delete the test shift to cancel future reminders. Disabling the default leaves existing shifts unchanged.

### How reminders behave

The app schedules one local, inexact Android alarm for the next reminder and recalculates after edits, reboot, package replacement or device clock changes. When a reminder is due, it checks the latest shift and opens its details when tapped. A reminder time already past can trigger an immediate alert for a future shift. Android power management can delay delivery. Expired reminders are skipped at shift start, with a 10-minute grace period for zero-travel alerts set exactly at the start, bounded by shift end. Keep a separate alarm for critical shifts. Reopen the app after a force stop. If alerts are blocked, check Android notification permissions, the Shift reminders channel and Do Not Disturb settings.

Notifications may display the job name, departure and start time. The app marks them private for lock-screen display. Notification access is optional and the app does not read notifications from other apps.

### Import regression checks from 1.0.1

1. Paste “Tomorrow 5-9pm $20/hr one-hour unpaid break”. With zero travel costs and no conflicts, check for 60 unpaid minutes and $60 before tax.
2. In December, paste “January 2 5-9pm”. Verify the upcoming year. Enter an explicit year for historical shifts.
3. Paste “Tomorrow 5-9pm $20/hr or Friday 9-5pm $30/hr”. The import screen should ask you to keep one offer. Delete the first offer and tap Find times again. Verify the Friday hours and $30 rate.

The importer uses English pattern matching. Review the date, rate, break and currency manually every time. Send testers one offer per screenshot.

## Try the beta

Use Android 9 or later with a current Android System WebView or Chrome. This beta is debug-signed for testing.

1. Open **Check**. The initial example shows a $63 partial shift. Tap **Reset** to start fresh.
2. Save [the sample screenshot](tests/ShiftCheck-Sample.png) to your phone. Tap **Scan screenshot**, choose the image and verify the recognized fields. You can also share an image or text to ShiftCheck, paste a message, or enter the details by hand.
3. For the sample, select tomorrow from 5 PM to 9 PM at $20 per hour with a 15-minute unpaid break. With USD, no other commitments, travel or costs, expect **3 hours 45 minutes paid and $75 before tax**.
4. Tap **Check my calendar** to include busy periods. Try limiting your availability or adding a trip. Watch the suggested hours and earnings change.
5. Open **Review & reply**. Edit the draft, then copy or share it. Save the shift only when you agree on the hours. Sharing and saving are independent.
6. In **Schedule**, open the saved shift and choose **Add to calendar**. Review and save it in your calendar app. Check the **Weekly** report and make a second profile under **Jobs**.

## How decisions work

- Each profile has a flat hourly rate, currency, unpaid break, round-trip travel times, expenses and optional minimum hourly value.
- The app reserves both trips around each saved shift. It also accounts for travel before and after external busy events. A meeting that ends at 5 PM with a 25-minute commute allows a 5:25 PM start.
- The longest continuous window that leaves paid time wins. Ties go to the earlier window. An earlier end time means the following day. Confirm any partial shift and its break with your employer.
- Gross pay equals paid minutes multiplied by the rate and divided by 60. ShiftCheck subtracts extra costs and divides the result by all hours committed, including breaks and travel, to compare with your minimum. A low result prompts a suggested counteroffer.
- Weekly totals use the shift's start date from Monday through Sunday. The 20 supported currencies have separate totals and no exchange-rate conversion. These are flat-rate estimates before taxes. Tips, overtime premiums and deductions are excluded.

## Privacy and limits

- The app has no internet permission. Google ML Kit's bundled Latin-script OCR model processes the selected image on the device. The parser targets English offers with AM/PM or 24-hour ranges. Crop to one offer. Check dates, numbers and currency, especially for multiple ranges, ambiguous dates or overnight work. A missing date or rate can fall back to the form. The currency comes from the selected profile or form.
- Android's system picker grants access to a selected image. ShiftCheck does not save images or message text to its records. A cloud-backed picker may download the file itself. Only share or copy information you intend to send to another app.
- The optional calendar check requests read access. The app asks for time, all-day, availability and attendee status fields in a short window around the offer. It skips free and declined events. Refresh the snapshot after calendar changes. A denied permission leaves manual availability and saved-shift checking available.
- Calendar export opens an external editor and creates an independent event once you confirm. Later edits and deletions in ShiftCheck do not update that event. Avoid duplicates, including possible conflicts with previously exported shifts.
- Job profiles and confirmed shifts use app-private SharedPreferences. The app disables Android backup. **Jobs → Erase local data** resets the app. Uninstalling also clears local records. There is no cloud sync.
- Use the same device time zone for scheduling and review. Verify shifts around time changes, especially repeated local times. Unsaved forms and drafts can be lost if Android stops the app.

## Build from source

Open the directory containing `settings.gradle` in Android Studio. Use JDK 17 or 21, Android SDK Platform 35 and Build Tools 35.0.0. Set the SDK path in Android Studio or set `ANDROID_HOME`. The first build needs internet access to fetch Gradle and Maven dependencies. The Gradle 8.10.2 wrapper and its distribution checksum are included.

Windows PowerShell

```powershell
.\gradlew.bat :app:assembleDebug
```

macOS and Linux

```sh
chmod +x gradlew
./gradlew :app:assembleDebug
```

The build produces `app/build/outputs/apk/debug/app-debug.apk`. With Android platform-tools and a connected development phone, use `adb install -r app/build/outputs/apk/debug/app-debug.apk`. A new build signed with a different debug key cannot replace the supplied APK in place. Preserve your records before uninstalling. No private signing key is included. Use your own stable release key and complete device testing before public distribution.

## Code map

| Path | Purpose |
|---|---|
| `app/src/main/java/com/shiftcheck/app/MainActivity.java` | Android activity, WebView, storage bridge, image decoding, OCR, calendar and sharing |
| `app/src/main/assets/index.html`, `ui.css` | Packaged mobile layout and visual design |
| `app/src/main/java/com/shiftcheck/app/Reminders.java` | Alarm scheduling, rescheduling and notifications |
| `app/src/main/java/com/shiftcheck/app/ReminderClock.java` | Standalone reminder timing logic |
| `app/src/main/assets/experience.js` | Onboarding, themes and reminder preferences |
| `app/src/main/assets/app.js` | App screens, profiles, calendar review, drafts and history |
| `app/src/main/assets/engine.js` | Offer parsing, conflict detection, travel, pay and weekly calculations |
| `app/src/main/AndroidManifest.xml` | Permissions, launcher and share intents |
| `tests/` | Logic tests, browser smoke tests and a sample image |

## Testing

Run the logic tests with Node.js 20 or later. The optional browser tests use Python, Playwright and Chromium.

```sh
node --test tests/engine.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/ui.py
python tests/experience.py
javac --release 17 -d build/clock app/src/main/java/com/shiftcheck/app/ReminderClock.java tests/ReminderClockTest.java
java -cp build/clock com.shiftcheck.app.ReminderClockTest
```

The browser tests use a simulated Android bridge. They check layout widths, scan review, calendar callbacks, full and partial recommendations, conflict handling, editing and removal, persistence and weekly totals.

The Node suite includes a seeded comparison of 2,000 schedules against minute-by-minute availability. The JVM test exercises departure times, lead times, late delivery boundaries and duplicate suppression. These tests do not run Android services. The on-device checklist below remains necessary.

### Device acceptance checklist

- Run the notification steps above and confirm a scheduled alert with the app in the background. Try a reboot, then check that a canceled shift stays silent. Test denied notification permission, then enable it from Android settings.
- Switch system mode in Auto, then manually select Dark and reopen the app. Verify the saved setting and that the welcome tour stays dismissed.

- Launch offline, scan the sample and validate the $75 result. Try sharing the screenshot from Photos and a message from another app.
- Deny calendar access and check that manual planning works. Then grant access and create a busy event from 5 PM to 6 PM tomorrow. With the same sample and no travel, expect 6 PM to 9 PM and $55 after the break.
- Save a shift, restart, check the weekly total and open the calendar editor. Cancel once, then export once and check the times.
- Try the Android Back button, keyboard, small screens and large font settings. Verify that replies open a share sheet and nothing is sent automatically.

Built with Android Gradle Plugin 8.8.2 and Google ML Kit Text Recognition 16.0.1. Third-party software and models remain subject to their respective terms.
