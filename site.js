(() => {
  const { db, el, esc, cats } = window.PP;
  let all = [];
  const card = s => `<article class="story-card"><a class="card-link" href="/story/${s.id}">${s.image_url ? `<img class="story-photo" src="${esc(s.image_url)}" alt="">` : `<div class="story-image"><span>${esc(s.category)}</span></div>`}<div class="story-body"><p class="category">${esc(s.category)}</p><h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p><span class="read-link">Read full story →</span></div></a></article>`;
  const fill = (id, rows, empty) => el(id).innerHTML = rows.length ? rows.map(card).join("") : `<p class="empty">${empty}</p>`;
  el("sections").innerHTML = cats.map(c => `<section class="section category-section" id="${c.toLowerCase()}"><h2>${c}</h2><div class="story-grid" id="${c.toLowerCase()}-stories"></div></section>`).join("");

  el("search").addEventListener("input", () => {
    const q = el("search").value.trim().toLowerCase();
    const rows = q ? all.filter(s => (s.title + " " + s.summary + " " + s.category).toLowerCase().includes(q)) : all.slice(0, 9);
    fill("stories", rows, q ? "No story matches your search." : "No stories published yet.");
  });

  el("contact-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (!db) return el("contact-message").textContent = "Contact form is not connected yet.";
    el("contact-message").textContent = "Sending…";
    const { error } = await db.from("messages").insert({ name: el("c-name").value.trim(), email: el("c-email").value.trim(), message: el("c-text").value.trim() });
    el("contact-message").textContent = error ? "Could not send. Please try again." : "Thank you, your message was sent.";
    if (!error) el("contact-form").reset();
  });

  async function start() {
    if (!db) { el("status").textContent = "Database not connected"; return fill("stories", [], "Check the Supabase values in config.js."); }
    const { data, error } = await db.from("stories").select("id,title,category,summary,image_url,featured,created_at").eq("published", true).order("created_at", { ascending: false }).limit(200);
    if (error) { el("status").textContent = "Could not load stories"; return fill("stories", [], "Database error: " + esc(error.message)); }
    all = data;
    el("status").textContent = data.length ? `${data.length} published stories` : "No stories published yet";
    fill("stories", data.slice(0, 9), "No stories published yet. Check back soon.");
    const top = data.filter(s => s.featured).slice(0, 3);
    el("trending").classList.toggle("hidden", !top.length);
    fill("trending-stories", top, "");
    cats.forEach(c => fill(c.toLowerCase() + "-stories", data.filter(s => s.category === c).slice(0, 6), "No stories in this section yet."));
  }
  start();
})();
