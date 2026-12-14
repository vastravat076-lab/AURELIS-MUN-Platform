# AURELIS MUN 2027

AURELIS MUN 2027 is a Model United Nations management platform with a
static website, native Android app, and shared Supabase backend.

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
