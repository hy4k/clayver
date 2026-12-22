# Clayver Android client (1.0.0)

Package: in.clayver.app. Target Android API 36; minimum API 26. The app is a small native HTTPS WebView shell for the mobile Clayver site, not a bundled copy of the web application. It does not hold project or idea records natively. The live backend owns persistence; the WebView cookie jar remembers the device session where the site issues one. No Supabase service keys, API keys or device PIN are compiled into the app.

Build locally using PowerShell:
    .\build.ps1

The script uses Android SDK 36 and Android Studio JBR, builds with aapt2/javac/d8, aligns and signs the APK, and verifies its manifest and signature. The icon uses Clayver's approved mobile artwork. The generated signed test APK is build/Clayver-1.0.0-test.apk. The signing key and DPAPI-protected passphrase under private/ must be kept securely, never copied into source control or uploaded. Reuse this signing key for updates to this locally installed test APK. Public Google Play publishing would require a separate Play release workflow and an AAB.

The build is signature/manifest-verified. A physical device or emulator launch test remains to be completed; the local ADB daemon was not available when building.
