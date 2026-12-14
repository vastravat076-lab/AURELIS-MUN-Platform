# AURELIS Website

The static website uses Supabase Authentication and the shared
`delegate_profiles`, `committees`, and `announcements` tables.

## Local setup

1. Copy `supabase-config.local.js.example` to `supabase-config.local.js`.
2. Enter the Supabase project URL and publishable key.
3. Serve this folder with a static server.

Do not put a service-role key in browser configuration.

## Current database status

The live database has not been modified. The reviewed
`005_registration_status_guard.sql` migration must be approved and applied
before live role/status protections are active.
