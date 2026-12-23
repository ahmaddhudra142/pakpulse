// Server par khabar ka page banata hai, taake Facebook ko headline aur image nazar aaye.
const { PAKPULSE_CONFIG: cfg } = require("../config.js");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const http = v => /^https?:\/\//i.test(v || "") ? v : "";

function page(head, main) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">${head}<link rel="stylesheet" href="/style.css"></head><body><header class="site-header"><a class="brand" href="/"><span>Pak</span>Pulse<span class="dot">.</span></a><nav><a href="/">Home</a><a href="/#latest">Latest</a><a href="/#contact">Contact</a></nav></header><main class="article">${main}</main><footer><p>PakPulse · Accuracy matters</p></footer></body></html>`;
}

module.exports = async (req, res) => {
  const send = (code, html) => { res.statusCode = code; res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(html); };
  const fail = (code, text) => send(code, page(`<title>PakPulse</title>`, `<h1>${text}</h1><p><a href="/">Back to home</a></p>`));
  const id = String((req.query && req.query.id) || "");
  if (!/^\d+$/.test(id)) return fail(404, "Story not found");
  let s;
  try {
    const r = await fetch(`${cfg.supabaseUrl.replace(/\/+$/, "")}/rest/v1/stories?id=eq.${id}&published=is.true&select=*`, { headers: { apikey: cfg.supabaseAnonKey } });
    if (!r.ok) throw new Error("status " + r.status);
    s = (await r.json())[0];
  } catch (e) { return fail(500, "Could not load this story. Please try again."); }
  if (!s) return fail(404, "Story not found");
  const url = `https://${req.headers.host}/story/${s.id}`, image = http(s.image_url), source = http(s.source_url);
  const head = `<title>${esc(s.title)} | PakPulse</title><meta name="description" content="${esc(s.summary)}"><link rel="canonical" href="${esc(url)}"><meta property="og:type" content="article"><meta property="og:site_name" content="PakPulse"><meta property="og:title" content="${esc(s.title)}"><meta property="og:description" content="${esc(s.summary)}"><meta property="og:url" content="${esc(url)}">${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ""}`;
  const share = encodeURIComponent(url);
  send(200, page(head, `<p class="category">${esc(s.category)}</p><h1>${esc(s.title)}</h1><p class="muted">${new Date(s.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>${image ? `<img src="${esc(image)}" alt="">` : ""}<p class="lead">${esc(s.summary)}</p><div class="text">${esc(s.body)}</div>${source ? `<p><a class="read-link" href="${esc(source)}" target="_blank" rel="noopener">Source ↗</a></p>` : ""}<div class="share"><a class="primary-button" href="https://www.facebook.com/sharer/sharer.php?u=${share}" target="_blank" rel="noopener">Share on Facebook</a><a class="primary-button" href="https://wa.me/?text=${share}" target="_blank" rel="noopener">WhatsApp</a></div>`));
};
