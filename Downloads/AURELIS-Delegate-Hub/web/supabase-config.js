// ===== AURELIS SUPABASE CONFIGURATION =====
// Environment-specific values are loaded from supabase-config.local.js.
// Never put a service-role key in browser configuration.

(function () {
  const supabaseUrl =
    window.__AURELIS_SUPABASE_URL ||
    "https://gnspvljvqvrbiadlsqsx.supabase.co";
  const publishableKey =
    window.__AURELIS_SUPABASE_PUBLISHABLE_KEY;

  if (!window.supabase || !publishableKey) {
    window.supabaseClient = null;
    console.error(
      "Supabase is not configured. Create web/supabase-config.local.js " +
      "from supabase-config.local.js.example."
    );
    return;
  }

  try {
    window.supabaseClient = window.supabase.createClient(
      supabaseUrl,
      publishableKey
    );
  } catch (error) {
    window.supabaseClient = null;
    console.error("Unable to initialize Supabase:", error);
  }
})();