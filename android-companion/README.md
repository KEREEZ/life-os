# LifeOS Companion (Android 14+)

Read-only native Android client. No internet permission, no background collection, and no Health Connect write permissions. It exports either today's or yesterday's available readings and app foreground-usage estimates to JSON. Only after the user imports and confirms that file does LifeOS store a snapshot. Screen-time categories are approximate and browsers are classified as other.

1. Download the signed APK from LifeOS → Personal metrics.
2. Install it from your Downloads app. Android can ask you to allow installation from that source.
3. Open it, allow the desired Health Connect read types and Usage access, then choose an export date.
4. Save the JSON and select it from LifeOS → Personal metrics → Import → Save snapshots.

Android's built-in health data sources must contain readings; no weight, sleep, or steps are invented when missing. The daily sleep value is the duration in the selected calendar-day window, which may split overnight sessions.

Build with Android SDK platform 35 and build-tools 35.0.0, Java 17+ compiler and an APK signing key. Compile the Java sources against android.jar, run D8, link the manifest with aapt2, add classes.dex, zipalign and sign. Keep the signing key private. For this initial build, the key is local-only; future builds with a different key require uninstall/reinstall and granting permissions again.
