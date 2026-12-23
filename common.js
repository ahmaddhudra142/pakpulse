// Dono pages (home aur admin) ke liye mushtarka code
window.PP = (() => {
  const cfg = window.PAKPULSE_CONFIG || {};
  const ready = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.supabaseUrl || "") && !!cfg.supabaseAnonKey && !cfg.supabaseAnonKey.includes("PASTE_");
  return {
    ready,
    db: ready && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null,
    el: id => document.getElementById(id),
    esc: v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"),
    cats: ["Pakistan", "World", "Technology", "Education", "Business", "Sports", "Entertainment"]
  };
})();
