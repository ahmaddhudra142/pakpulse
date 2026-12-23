(() => {
  const { db, el, esc } = window.PP;
  const msg = (id, t) => el(id).textContent = t;
  if (!db) { msg("login-message", "Supabase connect nahi hai: config.js mein Project URL aur anon key check karein."); el("login-form").addEventListener("submit", e => e.preventDefault()); return; }
  let stories = [], editing = null, shown = null;

  async function show(user) {
    if (user && shown === user.id) return;
    if (user) {
      const { data, error } = await db.rpc("is_admin");
      if (error || !data) { msg("login-message", error ? error.message : "Ye account admin nahi hai. Guide ka admin wala step dobara karein."); await db.auth.signOut(); return; }
    }
    shown = user ? user.id : null;
    el("login-card").classList.toggle("hidden", !!user);
    el("editor-card").classList.toggle("hidden", !user);
    if (user) { loadStories(); loadMessages(); }
  }

  function reset() { editing = null; el("story-form").reset(); msg("publish", "Publish story"); el("cancel-edit").classList.add("hidden"); }

  el("login-form").addEventListener("submit", async e => {
    e.preventDefault(); msg("login-message", "Signing in…");
    const { data, error } = await db.auth.signInWithPassword({ email: el("email").value, password: el("password").value });
    msg("login-message", error ? error.message : "");
    if (!error) show(data.user);
  });
  el("logout").addEventListener("click", async () => { await db.auth.signOut(); reset(); show(null); });
  el("cancel-edit").addEventListener("click", reset);

  el("story-form").addEventListener("submit", async e => {
    e.preventDefault(); msg("editor-message", "Saving…"); el("publish").disabled = true;
    try {
      const user = (await db.auth.getUser()).data.user;
      if (!user) throw Error("Please sign in again.");
      const row = { title: el("title").value.trim(), category: el("category").value, summary: el("summary").value.trim(), body: el("body").value.trim(), source_url: el("source").value.trim() || null, featured: el("featured").checked, published: true };
      const file = el("image").files[0];
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw Error("Image must be smaller than 5 MB.");
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `${user.id}/${Date.now()}.${ext}`;
        const up = await db.storage.from("story-images").upload(path, file);
        if (up.error) throw up.error;
        row.image_url = db.storage.from("story-images").getPublicUrl(path).data.publicUrl;
      }
      const res = editing ? await db.from("stories").update(row).eq("id", editing) : await db.from("stories").insert({ ...row, author_id: user.id });
      if (res.error) throw res.error;
      reset(); msg("editor-message", "Story saved."); loadStories();
    } catch (err) { msg("editor-message", err.message || "Something went wrong."); }
    el("publish").disabled = false;
  });

  async function loadStories() {
    const { data, error } = await db.from("stories").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) return msg("admin-stories", error.message);
    stories = data;
    el("admin-stories").innerHTML = data.length ? data.map(s => `<div class="admin-story"><span><b>${esc(s.title)}</b><small>${esc(s.category)} · ${new Date(s.created_at).toLocaleDateString()}</small></span><span class="admin-actions"><button class="secondary-button" data-a="copy" data-id="${s.id}">Copy link</button><button class="secondary-button" data-a="edit" data-id="${s.id}">Edit</button><button class="delete-button" data-a="del" data-id="${s.id}">Delete</button></span></div>`).join("") : "No stories yet.";
  }
  el("admin-stories").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const s = stories.find(x => String(x.id) === b.dataset.id);
    if (b.dataset.a === "copy") {
      const link = `${location.origin}/story/${s.id}`;
      try { await navigator.clipboard.writeText(link); msg("editor-message", "Link copied: " + link); } catch { msg("editor-message", link); }
    } else if (b.dataset.a === "edit") {
      editing = s.id;
      ["title", "category", "summary", "body"].forEach(k => el(k).value = s[k]);
      el("source").value = s.source_url || ""; el("featured").checked = s.featured;
      msg("publish", "Save changes"); el("cancel-edit").classList.remove("hidden"); el("title").scrollIntoView({ behavior: "smooth" });
    } else if (confirm("Delete this story?")) {
      const { error } = await db.from("stories").delete().eq("id", s.id);
      if (error) msg("editor-message", error.message); else { if (editing === s.id) reset(); loadStories(); }
    }
  });

  async function loadMessages() {
    const { data, error } = await db.from("messages").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) return msg("admin-messages", error.message);
    el("admin-messages").innerHTML = data.length ? data.map(m => `<div class="admin-story"><span><b>${esc(m.name)}</b><small>${esc(m.email)}</small>${esc(m.message)}</span></div>`).join("") : "No messages yet.";
  }

  db.auth.getSession().then(({ data }) => show(data.session?.user || null));
})();
