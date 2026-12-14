# AURELIS MUN 2027

AURELIS MUN 2027 is a Model United Nations management platform with a
static website, native Android app, and shared Supabase backend.

<p align="center">
  <a href="https://vastravat076-lab.github.io/AURELIS-MUN-Platform/">
    <img src="https://img.shields.io/badge/%F0%9F%8C%90_OPEN_LIVE_WEBSITE-101F35?style=for-the-badge&labelColor=C5A66A&color=101F35" alt="Open Live Website">
  </a>
  &nbsp;&nbsp;
  <a href="https://github.com/vastravat076-lab/AURELIS-MUN-Platform/releases/latest/download/AURELIS-MUN-2027-v1.0.apk">
    <img src="https://img.shields.io/badge/%F0%9F%93%B1_DOWNLOAD_ANDROID_APK-C5A66A?style=for-the-badge&labelColor=101F35&color=C5A66A" alt="Download Android APK">
  </a>
  &nbsp;&nbsp;
  <a href="https://vastravat076-lab.github.io/AURELIS-MUN-Platform/Downloads/AURELIS-Delegate-Hub/web/delegate-hub.html">
    <img src="https://img.shields.io/badge/OPEN_DELEGATE_HUB-C5A66A?style=for-the-badge&labelColor=101F35&color=C5A66A" alt="Open Delegate Hub">
  </a>
</p>

## LIVE WEBSITE PREVIEW

<p align="center">
  <a href="https://vastravat076-lab.github.io/AURELIS-MUN-Platform/">
    <img src="docs/aurelis-showcase-preview.png" alt="AURELIS MUN 2027 live website preview" width="900">
  </a>
</p>

<p align="center">
  <a href="https://vastravat076-lab.github.io/AURELIS-MUN-Platform/">Open the live AURELIS website →</a>
</p>

## ANDROID APP DOWNLOAD

Download the latest working Android APK from the GitHub release:

<p align="center">
  <a href="https://github.com/vastravat076-lab/AURELIS-MUN-Platform/releases/latest/download/AURELIS-MUN-2027-v1.0.apk">
    <img src="https://img.shields.io/badge/%F0%9F%93%B1_DOWNLOAD_ANDROID_APK-C5A66A?style=for-the-badge&labelColor=101F35&color=C5A66A" alt="Download Android APK">
  </a>
</p>

### Android installation

1. Download `AURELIS-MUN-2027-v1.0.apk` on your Android phone.
2. Open the downloaded APK from your browser or file manager.
3. If Android asks, allow **Install unknown apps** for that browser or file manager.
4. Confirm the installation and open AURELIS MUN 2027.

## Repository layout

- `Downloads/AURELIS-Delegate-Hub/` — website, Supabase migrations, and Edge Functions
- `AndroidStudioProjects/AURELIS/` — native Kotlin Jetpack Compose application

## Website

Open `Downloads/AURELIS-Delegate-Hub/web/index.html` through a local static
server. The browser configuration is loaded from
`web/supabase-config.local.js`, which is intentionally gitignored.

Copy `web/supabase-config.local.js.example` to
`web/supabase-config.local.js` and enter the Supabase publishable key.
Never add a service-role key to browser configuration.

## Android

The Android app uses the same Supabase project URL and publishable key.
Build with:

```powershell
cd AndroidStudioProjects\AURELIS
$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'
.\gradlew.bat testDebugUnitTest assembleDebug
```

Do not commit `local.properties`, keystores, or private credentials.

## Supabase

Migration files are reviewed separately and are not applied automatically.
`005_registration_status_guard.sql`:

- reuses the existing `public.user_roles` table;
- protects `registration_status` with a database trigger;
- allows only verified secretariat/admin roles to change it;
- hardens known delegate-profile RLS policies;
- intentionally stops if live schema or policy names do not match.

The live database must not be changed until the migration has been reviewed
and explicitly approved.

## GitHub

The repository is prepared for the GitHub project:
`vastravat076-lab/AURELIS-MUN-Platform`.
