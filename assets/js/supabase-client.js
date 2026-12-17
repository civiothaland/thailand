(() => {
  const cfg = window.CIVIO_SUPABASE_CONFIG || {};
  const valid = cfg.url && !cfg.url.includes('YOUR_PROJECT_REF') && cfg.anonKey && !cfg.anonKey.includes('YOUR_SUPABASE');
  window.CIVIO_SUPABASE_READY = !!(valid && window.supabase?.createClient);
  window.getCivioSupabase = () => {
    if (!window.CIVIO_SUPABASE_READY) throw new Error('กรุณาตั้งค่า Project URL และ Publishable/anon key ใน assets/js/supabase-config.js ก่อน');
    if (!window.__civioSupabaseClient) window.__civioSupabaseClient = window.supabase.createClient(cfg.url, cfg.anonKey);
    return window.__civioSupabaseClient;
  };
})();
