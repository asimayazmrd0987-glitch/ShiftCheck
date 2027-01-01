# ShiftCheck 1.2 launch guide

## Try it first

Open the separate ShiftCheck-Demo.html in a browser. It uses fictional data that resets on reload. Scroll down in Weekly for the four-week comparison. It cannot save Android files or make payments.

For a phone preview, upload the source changes to a branch of your repository, including .github/workflows/android.yml. Run **Actions → ShiftCheck Android preview → Run workflow** on that branch. Download and extract the ShiftCheck-preview artifact after a successful build. Install app-debug.apk only on a test phone. This workflow does not publish or sign a production release. The debug app uses com.shiftcheck.app.preview, includes free Pro access and stores separate data. Keep any old beta installed until you have copied records you want.

Local Windows build with JDK 17, Android SDK 36 and your SDK location configured

    .\gradlew.bat assembleDebug
    node --test tests/engine.test.js
    node tests/pro.cjs

The browser test requires Playwright and Chromium or CHROME pointing to Edge. Run the original Python Playwright tests too. The historical README describes 1.1 only.

## Before collecting money

1. Pick a publisher name and support email. Check [merchant eligibility](https://support.google.com/googleplay/android-developer/answer/9306917) for your country. Sign up at [Google Play Console](https://play.google.com/console/signup) yourself, verify your account and device, and set up payments. Keep identity documents, signing keys and banking details private.
2. Confirm the proposed package com.shiftcheck.app is available and yours before first upload. The original 1.0 may use this ID. If signatures conflict, choose a unique ID before publishing. The 1.1 beta used com.shiftcheck.app.beta11. There is no automatic migration.
3. Create your Play app. Review the listing and privacy draft in docs/store. Replace the placeholders, publish the policy at a public URL and include it in the app and listing. Check actual SDK data practices, permissions and the merged manifest before completing Data safety, content ratings, ads and audience declarations.
4. Build an initial signed bundle for internal testing in Android Studio using Generate Signed Bundle / APK and Android App Bundle. Use an upload key you control, back it up privately and use Play App Signing. The default release has purchases disabled. Never upload a debug APK or commit signing material.
5. Create these products in Play Console. Choose your own regional prices. No prices are hardcoded.

| Product ID | Product type | Base plan |
| --- | --- | --- |
| shiftcheck_monthly | Auto-renewing subscription | monthly, one month |
| shiftcheck_yearly | Auto-renewing subscription | yearly, one year |
| shiftcheck_lifetime | Non-consumable one-time purchase | Standard buy option |

Use single-phase base plans without intro offers. For the simplest first launch activate only lifetime. Confirm that the recurring benefits justify subscriptions before offering them.

6. Set playEnabled=true in your local Gradle user properties for a billing test build, increment versionCode for each upload, sync and generate a new signed release bundle. Install via a Play internal track with license testers. Remove the property after testing. For an unsigned local build check use .\gradlew.bat bundleRelease -PplayEnabled=true.
7. Verify checkout, cancellation, pending and declined payments, acknowledgment, account changes, refund, expiry, offline behavior, restore after reinstall and subscription management. Test PDF pagination, CSV with non-English names, file cancellation, the daily limit and the existing device checklist. The preview workflow cannot verify these.
8. The current client queries Play on launch, resume and restore, and acknowledges purchases on device. No server verification, retries when the app is closed, or persistent offline Pro entitlement is included. When ownership cannot be checked, reports may lock and scans remain unlimited. Before a paid rollout add backend token verification, acknowledgment retries and lifecycle handling following [Google's billing guide](https://developer.android.com/google/play/billing/integrate). Update privacy disclosures if adding a backend.
9. For new personal accounts, arrange at least 12 opted-in closed testers continuously for 14 days, collect feedback and apply for production access. See [Google's testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465). Check [target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878) again before submitting.

## Tester invitation

Would you try ShiftCheck on Android for two weeks? Please check a sample shift, change travel costs, save a shift and review the weekly total. Try exporting the report with the preview version. Use fictional shifts and tell me what confused you, your Android version and what you expected to happen. Please stay opted in throughout the test. No purchase is needed for the preview.
