// Evermore HQ settings.
// 1. Paste your Supabase Project URL and anon public key below (Supabase → Project Settings → API).
//    The anon key is safe to publish: your data is protected by the access rules in supabase/setup.sql.
// 2. Only these emails can sign in. Keep them in sync with the hub_members list in supabase/setup.sql.
window.HQ_CONFIG = {
  supabaseUrl: 'YOUR_SUPABASE_URL',
  supabaseAnonKey: 'YOUR_SUPABASE_ANON_KEY',
  members: {
    'shanda@itsevermoremedia.com': 'Shanda',
    'summer@itsevermoremedia.com': 'Summer'
  }
};
