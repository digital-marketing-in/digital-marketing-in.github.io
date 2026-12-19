/**
 * DIGITAL MARKETING — SUPABASE CONFIGURATION
 *
 * SECURITY NOTE:
 * - Only put your Supabase Project URL and PUBLIC anon key here.
 * - NEVER put your password or Supabase service_role key in frontend code!
 * - All write permissions, admin checks, and order privacy are enforced on
 *   the Supabase server using Row Level Security (RLS).
 */
window.GDS_CONFIG = {
  SUPABASE_URL: "https://YOUR_PROJECT_ID.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY"
};

window.isSupabaseConfigured = function () {
  return (
    window.GDS_CONFIG &&
    window.GDS_CONFIG.SUPABASE_URL &&
    !window.GDS_CONFIG.SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
    window.GDS_CONFIG.SUPABASE_ANON_KEY &&
    !window.GDS_CONFIG.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
  );
};
