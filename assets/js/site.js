/* Ember & Olive (demo) — public website logic */
(() => {
  const CFG = window.SOLA_CONFIG || {};
  const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const API = LIVE ? CFG.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" : "";
  const SITE = String(CFG.SITE || "ember"); // which website of the shared admin panel this page shows
  const HEAD = LIVE ? { apikey: CFG.SUPABASE_ANON_KEY } : {};
  if (LIVE && /^eyJ/.test(CFG.SUPABASE_ANON_KEY)) HEAD.Authorization = "Bearer " + CFG.SUPABASE_ANON_KEY;

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (p) => (p === null || p === undefined || p === "" ? "" : "$" + (Number(p) % 1 ? Number(p).toFixed(2) : Number(p)));
  const lines = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);

  /* ---------------- Clean page addresses (/about-us/ instead of #about) ---------------- */
  // key: [section id on the page, folder name in the address]
  const SEC = { home: ["top", ""], menu: ["menu", "menu"], about: ["about", "about-us"], glance: ["glance", "at-a-glance"], experience: ["experience", "experience"], signatures: ["signatures", "signature-dishes"], wine: ["wine", "the-bar"], events: ["events", "events"], gallery: ["gallery", "gallery"], reviews: ["reviews", "reviews"], faq: ["faq", "questions"], reserve: ["reserve", "reserve"], visit: ["visit", "visit"] };
  const BASEP = new URL(document.baseURI).pathname.replace(/[^/]*$/, "");          // e.g. /restaurant-website-demo/
  const urlOfSec = (k) => BASEP + SEC[k][1] + (SEC[k][1] ? "/" : "");
  // the address bar changes while scrolling (/visit/, /menu/ …), so a relative "admin/" would break: pin it to the site root
  document.querySelectorAll("a.admin-link").forEach((x) => x.setAttribute("href", BASEP + "admin/"));
  const secOfPath = (p) => {
    const rel = p.startsWith(BASEP) ? p.slice(BASEP.length) : "";
    const r = rel.replace(/index\.html$/, "").replace(/\/+$/, "");
    return Object.keys(SEC).find((k) => SEC[k][1] === r) || null;
  };
  const HIDDEN = new Set();   // sections switched off in Page layout & looks: links to them disappear
  /* turns "#about", "#home/reviews" or "https://…" into a real address ("" = not a usable link) */
  function link(u) {
    u = String(u || "").trim();
    let m = u.match(/^#(\w+)\/(\w+)$/); if (m) u = "#" + m[2];
    if (u === "#top") u = "#home";
    if (u === "#hero") u = "#home";
    m = u.match(/^#(\w+)$/); if (m && SEC[m[1]]) return HIDDEN.has(m[1]) ? "" : urlOfSec(m[1]);
    return /^(https?:|mailto:|tel:|\/|\.\/|assets\/)/i.test(u) ? u : "";
  }
  const secKeyOfHref = (h) => { let m = String(h || "").match(/^#(\w+)$/); if (m) { const k = m[1] === "top" ? "home" : m[1]; return SEC[k] ? k : null; } try { const x = new URL(h, location.href); return x.origin === location.origin ? secOfPath(x.pathname) : null; } catch (e) { return null; } };
  let spyLock = 0, lastKey = null;
  function goSec(k, push = true) {
    const el = document.getElementById(SEC[k][0]); if (!el) return;
    spyLock = Date.now() + 1100;
    if (push && location.pathname !== urlOfSec(k)) history.pushState(null, "", urlOfSec(k));
    lastKey = k; markNav(k);
    if (k === "home") scrollTo({ top: 0, behavior: "smooth" }); else el.scrollIntoView({ behavior: "smooth" });
  }
  function markNav(k) {
    document.querySelectorAll("#navLinks a:not(.btn)").forEach((a) => { const on = a.dataset.sec === k && k !== "home"; a.classList.toggle("active", on); on ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"); });
  }
  function spy() {
    if (Date.now() < spyLock) return;
    let cur = "home", best = -1e9;
    for (const k of Object.keys(SEC)) { const el = document.getElementById(SEC[k][0]); if (!el || el.hidden) continue; const t = el.getBoundingClientRect().top; if (t <= innerHeight * 0.35 && t > best) { best = t; cur = k; } }
    if (scrollY < 80) cur = "home";
    if (cur !== lastKey) { lastKey = cur; history.replaceState(null, "", urlOfSec(cur) + location.search); markNav(cur); }
  }
  function fixLinks(root = document) {
    root.querySelectorAll('a[href^="#"]').forEach((a) => {
      const h = a.getAttribute("href"); if (h === "#main" || h === "#") return;
      const k = secKeyOfHref(h); if (k) { a.setAttribute("href", urlOfSec(k)); a.dataset.sec = k; if (HIDDEN.has(k) && !a.closest(".nav")) a.hidden = true; }
    });
    root.querySelectorAll("a[href]:not([data-sec])").forEach((a) => { const k = secKeyOfHref(a.getAttribute("href")); if (k && !/^https?:/i.test(a.getAttribute("href"))) a.dataset.sec = k; });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (a.getAttribute("href") === "#main") { e.preventDefault(); const m = document.getElementById("main"); m && m.scrollIntoView(); return; }
    const k = a.dataset.sec || secKeyOfHref(a.getAttribute("href"));
    if (!k) return;
    e.preventDefault();
    if (k === "reserve" && window.__bookUrl) { window.open(window.__bookUrl, "_blank", "noopener"); return; }
    goSec(k);
  });
  addEventListener("popstate", () => { const k = secOfPath(location.pathname) || "home"; goSec(k, false); });
  try { history.scrollRestoration = "manual"; } catch (e) {}
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|#|\/|\.\/|assets\/)/i.test(String(u || "").trim()) ? String(u).trim() : "#");

  async function get(path) {
    const r = await fetch(API + path, { headers: HEAD });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }

  function defaults() {
    const D = window.SOLA_DEFAULT;
    const cats = D.categories.map((c, i) => ({ id: i + 1, ...c }));
    const items = D.items.map((it, i) => ({ id: i + 1, category_id: cats.find((c) => c.key === it.cat).id, available: true, image_url: "", tags: [], ...it }));
    return { settings: D.settings, slides: D.slides, cats, items, events: D.events, gallery: D.gallery };
  }

  async function load() {
    const D = window.SOLA_DEFAULT;
    if (!LIVE) return defaults();
    try {
      const [st, slides, cats, items, events, gallery] = await Promise.all([
        get(`settings?site=eq.${SITE}&select=data`),
        get(`slides?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`),
        get(`menu_categories?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`),
        get(`menu_items?site=eq.${SITE}&order=sort.asc,id.asc`),
        get(`events?site=eq.${SITE}&active=eq.true&order=event_date.asc.nullslast,id.asc`),
        get(`gallery?site=eq.${SITE}&order=sort.asc,id.asc`),
      ]);
      return { settings: { ...D.settings, ...(st[0]?.data || {}) }, slides, cats, items, events, gallery };
    } catch (e) {
      console.warn("Could not load from Supabase, showing default content.", e);
      return defaults();
    }
  }

  /* ---------------- Sections: order, show/hide, looks, texts (admin: Design → Page layout & looks) ---------------- */
  const fmt = (t) => esc(t).replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  function layoutList(S) {
    const META = window.EMBER_LAYOUT; if (!META) return null;
    const mine = S.layout && Array.isArray(S.layout.home) ? S.layout.home : null;
    return (mine || META.pages.home.def).filter((o) => o && META.widgets[o.w]);
  }
  function computeHidden(S) {
    const META = window.EMBER_LAYOUT, list = layoutList(S); HIDDEN.clear(); if (!list) return;
    Object.keys(META.widgets).forEach((w) => { if (META.widgets[w].extra) return; if (!list.some((o) => o.w === w && !o.off)) { const k = w === "hero" ? "home" : w; if (k !== "home") HIDDEN.add(k); } });
  }
  /* blocks that can be added more than once (text block, banner, photo strip) are built here */
  function buildExtra(o, m, gallery) {
    const f = (k) => { const d = (m.fields[k] || {}).def; return o[k] !== undefined ? o[k] : d; };
    const el = document.createElement("section"); el.className = "section xblock x-" + o.w;
    const btn = (label, l, cls) => { const h = link(l); return String(label || "").trim() && h ? `<a class="btn ${cls}" href="${esc(h)}"${/^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : ""}>${esc(label)}</a>` : ""; };
    if (o.w === "textblock") {
      el.innerHTML = `<div class="wrap xnarrow"><div class="sec-head">${String(f("eyebrow")).trim() ? `<p class="eyebrow">${esc(f("eyebrow"))}</p>` : ""}<h2>${fmt(f("title"))}</h2></div>${String(f("text")).trim() ? `<p class="xtext">${fmt(f("text"))}</p>` : ""}${btn(f("btn"), f("link"), "btn-gold") ? `<p class="xbtns">${btn(f("btn"), f("link"), "btn-gold")}</p>` : ""}</div>`;
    } else if (o.w === "cta") {
      const bs = btn(f("btn"), f("link"), "btn-gold") + btn(f("btn2"), f("link2"), "btn-light");
      el.innerHTML = `<div class="wrap xnarrow"><h2>${fmt(f("title"))}</h2>${String(f("text")).trim() ? `<p class="xtext">${fmt(f("text"))}</p>` : ""}${bs ? `<p class="xbtns">${bs}</p>` : ""}</div>`;
      if (!o.v || o.v === "std") el.dataset.look = "dark";            // a banner stands out by default
    } else if (o.w === "gallerystrip") {
      const pics = (gallery || []).filter((g) => g.image_url).slice(0, 6);
      if (!pics.length) { el.hidden = true; return el; }
      el.innerHTML = `<div class="wrap"><div class="sec-head"><h2>${fmt(f("title"))}</h2></div><div class="xstrip">${pics.map((g) => `<img src="${esc(g.image_url)}" alt="${esc(g.caption || "")}" loading="lazy" onerror="this.style.opacity=0">`).join("")}</div>${btn(f("btn"), f("link"), "btn-gold") ? `<p class="xbtns">${btn(f("btn"), f("link"), "btn-gold")}</p>` : ""}</div>`;
    }
    if (m.looks && o.v && o.v !== "std") el.dataset.look = o.v;
    return el;
  }

  function applyLayout(S, gallery) {
    const META = window.EMBER_LAYOUT, list = layoutList(S); if (!META || !list) return;
    const main = $("#main"), els = {};
    Object.entries(META.widgets).forEach(([w, m]) => { if (m.extra || !m.sel) return; const el = main.querySelector(m.sel); if (el) { els[w] = el; el.hidden = true; } });
    list.forEach((o) => {
      const m = META.widgets[o.w];
      if (m.extra) { const x = buildExtra(o, m, gallery); main.appendChild(x); if (o.off) x.hidden = true; return; }
      const el = els[o.w]; if (!el) return;
      main.appendChild(el);                                   // moves the section to its new place
      el.hidden = !!o.off;
      if (m.looks) { if (o.v && o.v !== "std") el.dataset.look = o.v; else delete el.dataset.look; }
      Object.entries(m.fields || {}).forEach(([k, f]) => {
        const v = o[k]; if (v === undefined || !m.map || !m.map[k]) return;
        const t = el.querySelector(m.map[k]); if (!t) return;
        if (k === "btn") { if (String(v).trim() === "") t.hidden = true; else if (v !== f.def) t.textContent = v; return; }
        if (k === "link") { const h = link(v); if (v !== f.def && h) t.setAttribute("href", h); return; }
        if (String(v).trim() === "" || v === f.def) return;
        if (k === "title" || k === "text") t.innerHTML = fmt(v); else t.textContent = v;
      });
    });
  }

  /* Outside booking page (Cal.com, resmio, OpenTable…). Accepts a link OR the whole <iframe …> code copied from the booking provider. */
  function bookingInfo(S) {
    let raw = String(S.reservation_url || "").trim();
    const m = raw.match(/<iframe[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i);
    if (m) raw = m[1];
    raw = raw.replace(/&amp;/g, "&"); if (raw.startsWith("//")) raw = "https:" + raw;
    const url = /^https:\/\//i.test(raw) ? raw : "";
    let host = ""; try { host = new URL(url).hostname; } catch (e) {}
    const isCal = /(^|\.)cal\.com$/i.test(host), isResmio = /(^|\.)resmio\.(com|de)$/i.test(host);
    const embed = !!url && (S.reservation_embed === true || S.reservation_embed === "true" || isResmio || !!m);   // resmio and pasted iframe code always show on the page
    const h = Number(S.reservation_height); 
    return { url, isCal, isResmio, pasted: !!m, embed, height: h >= 300 && h <= 2000 ? h : (isResmio ? 760 : 700) };
  }

  /* ---------------- Header menu (edited in the admin panel: Design → Header menu) ---------------- */
  const NAV_DEFAULT = [["Menu", "#menu"], ["Our Story", "#about"], ["Events", "#events"], ["Gallery", "#gallery"], ["Visit", "#visit"]];
  function renderNav(S) {
    const n = S.nav && Array.isArray(S.nav.items) ? S.nav.items : NAV_DEFAULT.map(([label, l]) => ({ label, link: l }));
    const c = (S.nav && S.nav.cta) || {};
    const cta = c.show === false ? null : { label: c.label || "Reserve", href: link(c.link || "#reserve") };
    const a = (i, cls) => { const h = link(i.link !== undefined ? i.link : i.href); return h ? `<a ${cls ? `class="${cls}" ` : ""}href="${esc(h)}"${/^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : ""}>${esc(i.label)}</a>` : ""; };
    $("#navLinks").innerHTML = n.filter((i) => i && String(i.label || "").trim()).map((i) => a(i)).join("") + (cta && cta.href ? `<a class="btn btn-sm btn-gold nav-cta" href="${esc(cta.href)}">${esc(cta.label)}</a>` : "");
  }

  /* ---------------- Settings / text ---------------- */
  function renderSettings(S) {
    computeHidden(S);
    renderNav(S);
    document.title = `${S.name} — Bayview, FL`;
    if (S.announcement_active && S.announcement && sessionStorageGet("annClosed") !== S.announcement) {
      $("#announce").hidden = false;
      $("#announceText").textContent = S.announcement;
      $("#nav").classList.add("has-announce");
      const setH = () => document.documentElement.style.setProperty("--announce-h", $("#announce").offsetHeight + "px");
      setH(); addEventListener("resize", setH);
      $("#announceClose").onclick = () => {
        $("#announce").hidden = true; $("#nav").classList.remove("has-announce");
        sessionStorageSet("annClosed", S.announcement);
      };
    }
    $("#aboutTitle").textContent = S.about_title;
    $("#aboutText").innerHTML = String(S.about_text || "").split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("");
    $("#features").innerHTML = lines(S.features).map((f) => `<li>${esc(f)}</li>`).join("");
    $("#stats").innerHTML = [
      S.google_rating && `<div class="stat"><strong>${esc(S.google_rating)}★</strong><span>${esc(S.google_reviews)} Google reviews</span></div>`,
      S.facebook_rating && `<div class="stat"><strong>${esc(S.facebook_rating)}★</strong><span>${esc(S.facebook_reviews)} Facebook votes</span></div>`,
      `<div class="stat"><strong>5–10</strong><span>Dinner, Mon – Sat</span></div>`,
    ].filter(Boolean).join("");
    $("#seal").innerHTML = S.google_rating ? `<span>Google</span><strong>${esc(S.google_rating)}</strong><span>★★★★★</span>` : `<strong>✦</strong>`;

    const tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
    $("#phoneBig").textContent = S.phone; $("#phoneBig").href = tel;
    $("#phone").textContent = S.phone; $("#phone").href = tel;
    $("#email").textContent = S.email; $("#email").href = "mailto:" + S.email;
    $("#addr").textContent = S.address; $("#addr").href = safeUrl(S.maps_link || "https://maps.google.com/?q=" + encodeURIComponent(S.address));
    $("#hours").textContent = S.hours; $("#hoursMini").textContent = S.hours;
    $("#price").textContent = S.price_range;
    $("#resNote").textContent = S.reservation_note;
    // Optional third-party booking page (Cal.com, OpenTable, Resy, ...). When set, Reserve buttons open it.
    const BK = bookingInfo(S), bookUrl = BK.url;
    const resForm = $("#resForm"), oldExt = $("#extBook");
    if (oldExt) oldExt.remove();
    if (resForm) { resForm.hidden = false; resForm.style.display = ""; }
    const embed = BK.embed;
    window.__bookUrl = embed ? "" : bookUrl; // embedded: Reserve buttons just scroll to the calendar
    if (bookUrl && resForm) {
      resForm.hidden = true; resForm.style.display = "none";
      const card = document.createElement("div");
      card.className = "res-form reveal in"; card.id = "extBook";
      if (embed) {
        let cal = null;
        try { const u = new URL(bookUrl); if (BK.isCal) cal = u.pathname.replace(/^\/+|\/+$/g, ""); } catch (e) {}
        card.style.padding = "12px";
        const fallback = '<p class="form-msg" style="margin:10px 6px 4px">Calendar not loading? <a target="_blank" rel="noopener" href="' + esc(bookUrl) + '">Open the booking page</a> or call ' + esc(S.phone) + '.</p>';
        if (cal) {
          // Official Cal.com inline embed: lets us hide the event-details panel (host, duration, video, timezone)
          card.innerHTML = '<div id="calEmbed" style="width:100%;min-height:560px;overflow:auto;border-radius:14px;background:#fff"></div>' + fallback;
          (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; } p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
          window.Cal("init", { origin: "https://cal.com" });
          window.Cal("inline", { elementOrSelector: "#calEmbed", calLink: cal, layout: "month_view", config: { layout: "month_view", theme: "light" } });
          window.Cal("ui", { theme: "light", hideEventTypeDetails: true, layout: "month_view" });
        } else {
          const src = BK.isResmio || BK.pasted ? bookUrl : bookUrl + (bookUrl.includes("?") ? "&" : "?") + "embed=true&theme=light&layout=month_view";
          card.innerHTML = '<iframe id="bookFrame" title="Book a table" src="' + esc(src) + '" loading="lazy" allow="payment" style="width:100%;height:' + BK.height + 'px;border:0;border-radius:14px;background:#fff"></iframe>' + fallback;
        }
      } else {
        card.innerHTML = '<h3 style="margin:0 0 8px">Book online</h3><p style="margin:0 0 18px">Pick a day and time on our booking page and you will get an email confirmation right away.</p><a class="btn btn-gold btn-block" target="_blank" rel="noopener" href="' + esc(bookUrl) + '">Open booking page</a><p class="form-msg" style="margin-top:12px">Prefer to call? ' + esc(S.phone) + '</p>';
      }
      resForm.after(card);
    }
    $("#footAddr").innerHTML = `${esc(S.address)}<br>${esc(S.phone)}`;
    $("#map").src = "https://maps.google.com/maps?q=" + encodeURIComponent(S.name + ", " + S.address) + "&z=15&output=embed";
    $("#menuNotes").innerHTML = lines(S.menu_notes).map((n) => `<li>${esc(n)}</li>`).join("");

    const socials = [["Facebook", S.facebook_url], ["TripAdvisor", S.tripadvisor_url], ["Instagram", S.instagram_url]].filter((x) => x[1]);
    $("#socials").innerHTML = socials.map(([n, u]) => `<a class="social" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${n} ↗</a>`).join("");
    $("#footSocials").innerHTML = $("#socials").innerHTML;

    const words = ["Kitchen", "Bar", "Live Music Fridays", "Patio Dining", "Fire-roasted", "Mezze to Share", "Bayview, FL"];
    const one = words.map((w) => `<span>${esc(w)}</span>`).join("");
    $("#marquee").innerHTML = one + one;

    $("#ratingCards").innerHTML = [
      S.google_rating && `<a class="rc" href="https://www.google.com/search?q=${encodeURIComponent(S.name + " reviews")}" target="_blank" rel="noopener"><div class="rc-score">${esc(S.google_rating)}</div><div class="rc-stars">★★★★★</div><div class="rc-src">Google</div><div class="rc-count">${esc(S.google_reviews)} reviews</div></a>`,
      S.facebook_rating && `<a class="rc" href="${esc(safeUrl(S.facebook_url))}" target="_blank" rel="noopener"><div class="rc-score">${esc(S.facebook_rating)}</div><div class="rc-stars">★★★★★</div><div class="rc-src">Facebook</div><div class="rc-count">${esc(S.facebook_reviews)} votes</div></a>`,
      S.award && `<a class="rc" href="${esc(safeUrl(S.tripadvisor_url))}" target="_blank" rel="noopener"><div class="rc-award">${esc(S.award)}</div><div class="rc-stars">✦ ✦ ✦</div><div class="rc-src">TripAdvisor</div><div class="rc-count">Read reviews</div></a>`,
    ].filter(Boolean).join("");
    const rv = $("#reviews"); if (rv) rv.hidden = !$("#ratingCards").innerHTML.trim();
    $("#heroBadges").innerHTML = S.google_rating ? `<span class="chip"><b>★ ${esc(S.google_rating)}</b> ${esc(S.google_reviews)} Google reviews</span><span class="chip">${esc(lines(S.hours)[0] || "")}</span>` : "";

    // At a glance
    const hl = lines(S.hours);
    $("#glanceGrid").innerHTML = [
      ["Hours", hl.map((h) => esc(h)).join("<br>"), "#visit", "See all details"],
      ["Find us", esc(S.address), safeUrl(S.maps_link || "https://maps.google.com/?q=" + encodeURIComponent(S.address)), "Get directions"],
      ["Reservations", `Call <b>${esc(S.phone)}</b> or request a table online.`, "#reserve", "Request a table"],
      ["Good to know", lines(S.features).map((f) => esc(f)).join(" · ") + (S.price_range ? `<br>${esc(S.price_range)}` : ""), "#faq", "Read the FAQ"],
    ].map(([t, b, href, cta]) => `<a class="gl-card" href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}><h3>${t}</h3><p>${b}</p><span>${cta} →</span></a>`).join("");

    // Experience
    $("#expGrid").innerHTML = [
      ["01", "Baked & made daily", "Fresh pita and flatbread, hummus and dips — we make what we can ourselves, every day."],
      ["02", "A bar with a point of view", "Citrus-and-herb cocktails and a short wine list chosen to suit the food. Ask for a pairing."],
      ["03", "Four kitchens, one table", "Greek, Lebanese, Turkish and Italian classics, from souvlaki to lamb kofta."],
      ["04", "Patio, music & family", "Patio seating, live music on Fridays, high chairs and a children's menu. Date night or the whole family."],
    ].map(([n, t, b]) => `<article class="exp-card"><span>${n}</span><h3>${esc(t)}</h3><p>${esc(b)}</p></article>`).join("");

    // FAQ
    const feat = (S.features || "") + " " + (S.menu_notes || "");
    const perks = [/outdoor|patio/i.test(feat) && "outdoor seating", /music/i.test(feat) && "live music"].filter(Boolean);
    const faq = [
      ["Do I need a reservation?", "Reservations are recommended. " + (S.reservation_note || "Call us or send a request online.")],
      ["What are your hours?", hl.join(" · ")],
      /child|kid|high chair/i.test(feat) && ["Do you have a children's menu?", "Yes. High chairs and a children's menu are available."],
      ["Do you have vegetarian or vegan options?", "Look for the vegetarian and vegan labels on the menu, and ask your server about changes."],
      perks.length && [`Do you have ${perks.join(" and ")}?`, `Yes, we have ${perks.join(" and ")}. See the Events section or call us for details.`],
      ["Are there any extra charges for groups?", lines(S.menu_notes).filter((n) => !/children/i.test(n)).join(" ") || "Please call us for large parties."],
      S.phone && ["Can you host a private party?", "Yes. We host birthdays, rehearsal dinners and group dinners. Call " + S.phone + " to plan your menu."],
    ].filter((x) => x && x[1]);
    $("#faqList").innerHTML = faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  }

  /* ---------------- Hero slider ---------------- */
  function renderSlider(slides) {
    const box = $("#slides"), dots = $("#dots"), hero = $(".hero");
    if (!slides.length) slides = window.SOLA_DEFAULT.slides;
    box.innerHTML = slides.map((s, i) => `
      <div class="slide${i === 0 ? " active" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
        <div class="slide-img" data-bg="${esc(s.image_url)}"></div>
        <div class="slide-copy"><div class="wrap">
          <p class="slide-kicker">Ember & Olive · Bayview, FL</p>
          <h1 class="slide-title">${esc(s.title)}</h1>
          ${s.subtitle ? `<p class="slide-sub">${esc(s.subtitle)}</p>` : ""}
          <div class="slide-ctas">
            ${s.cta_label && link(s.cta_link) ? `<a class="btn btn-gold" href="${esc(link(s.cta_link))}">${esc(s.cta_label)}</a>` : ""}
            ${(s.cta2_label === undefined ? "View menu" : s.cta2_label) && link(s.cta2_link === undefined ? "#menu" : s.cta2_link) ? `<a class="btn btn-ghost" href="${esc(link(s.cta2_link === undefined ? "#menu" : s.cta2_link))}">${esc(s.cta2_label === undefined ? "View menu" : s.cta2_label)}</a>` : ""}
          </div>
        </div></div>
      </div>`).join("");
    // only the first slide is an <h1>; the rest become <h2> for good SEO
    box.querySelectorAll(".slide-title").forEach((h, i) => { if (i) h.outerHTML = h.outerHTML.replace(/^<h1/, "<h2").replace(/h1>$/, "h2>"); });
    const els = [...box.children];
    const loadBg = (el) => { const d = el.querySelector(".slide-img"); if (d.dataset.bg && !d.style.backgroundImage.includes("url")) { const img = new Image(); img.onload = () => (d.style.backgroundImage = `url("${d.dataset.bg}")`); img.src = d.dataset.bg; } };
    dots.innerHTML = els.map((_, i) => `<button class="dot${i === 0 ? " active" : ""}" role="tab" aria-label="Go to slide ${i + 1}"></button>`).join("");
    const dEls = [...dots.children];
    const DUR = 6500; dots.style.setProperty("--dur", DUR + "ms");
    let cur = 0, timer = null, paused = false;

    function go(n) {
      els[cur].classList.remove("active"); dEls[cur].classList.remove("active");
      cur = (n + els.length) % els.length;
      els[cur].classList.add("active");
      dEls.forEach((d, i) => d.classList.toggle("done", i < cur));
      void dEls[cur].offsetWidth; dEls[cur].classList.add("active");
      loadBg(els[cur]); loadBg(els[(cur + 1) % els.length]);
      restart();
    }
    function restart() { clearTimeout(timer); if (!paused && els.length > 1) timer = setTimeout(() => go(cur + 1), DUR); }
    loadBg(els[0]); if (els[1]) loadBg(els[1]);
    $("#prev").onclick = () => go(cur - 1);
    $("#next").onclick = () => go(cur + 1);
    dEls.forEach((d, i) => (d.onclick = () => go(i)));
    if (els.length < 2) $(".hero-controls").style.display = "none";
    hero.addEventListener("mouseenter", () => { paused = true; hero.classList.add("paused"); clearTimeout(timer); });
    hero.addEventListener("mouseleave", () => { paused = false; hero.classList.remove("paused"); go(cur); });
    document.addEventListener("visibilitychange", () => (document.hidden ? clearTimeout(timer) : restart()));
    document.addEventListener("keydown", (e) => {
      if (!$("#lightbox").hidden) return;
      const r = hero.getBoundingClientRect(); if (r.bottom < 100) return;
      if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1);
    });
    let x0 = null;
    hero.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    hero.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) go(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    restart();
    return slides;
  }

  /* ---------------- Menu ---------------- */
  function renderMenu(cats, items) {
    const tabs = $("#tabs"), body = $("#menuBody"), search = $("#menuSearch");
    let active = "all";
    const visibleCats = cats.filter((c) => items.some((i) => i.category_id === c.id));
    tabs.innerHTML = [`<button class="tab active" data-c="all" role="tab">All</button>`]
      .concat(visibleCats.map((c) => `<button class="tab" data-c="${c.id}" role="tab">${esc(c.name)}</button>`)).join("");
    const item = (i) => `
      <article class="mi${i.image_url ? "" : " no-img"}${i.available === false ? " sold" : ""}">
        ${i.image_url ? `<img class="mi-img" src="${esc(i.image_url)}" alt="${esc(i.name)}" loading="lazy" onerror="this.parentNode.classList.add('no-img');this.remove()">` : ""}
        <div>
          <div class="mi-top"><span class="mi-name">${esc(i.name)}</span><span class="mi-dots"></span><span class="mi-price">${i.available === false ? "Sold out" : money(i.price)}</span></div>
          ${i.description ? `<p class="mi-desc">${esc(i.description)}</p>` : ""}
          ${(i.tags || []).length ? `<div class="tags">${i.tags.map((t) => `<span class="tag ${esc(String(t).toLowerCase().replace(/\s+/g, "-"))}">${esc(t)}</span>`).join("")}</div>` : ""}
        </div>
      </article>`;
    function draw() {
      const q = search.value.trim().toLowerCase();
      const html = visibleCats.filter((c) => active === "all" || String(c.id) === active).map((c) => {
        const list = items.filter((i) => i.category_id === c.id && (!q || (i.name + " " + i.description + " " + (i.tags || []).join(" ")).toLowerCase().includes(q)));
        if (!list.length) return "";
        return `<div class="menu-cat"><div class="menu-cat-head"><h3>${esc(c.name)}</h3>${c.description ? `<p>${esc(c.description)}</p>` : ""}</div><div class="menu-items">${list.map(item).join("")}</div></div>`;
      }).join("");
      body.innerHTML = html || `<p class="empty">Nothing matches “${esc(q)}”. Try another word.</p>`;
    }
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".tab"); if (!b) return;
      tabs.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === b));
      active = b.dataset.c; draw();
      b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      const top = $("#menu").getBoundingClientRect().top + scrollY - 70;
      if (scrollY > top + 200) scrollTo({ top, behavior: "smooth" });
    });
    search.addEventListener("input", draw);
    draw();

    // Chef's favorites
    let fav = items.filter((i) => (i.tags || []).some((t) => /signature|chef|house/i.test(t)) && i.available !== false);
    if (fav.length < 3) fav = fav.concat(items.filter((i) => i.price >= 20 && !fav.includes(i))).slice(0, 6);
    $("#sigRail").innerHTML = fav.slice(0, 8).map((i, n) => i.image_url
      ? `<article class="sig-card has-img"><img src="${esc(i.image_url)}" alt="${esc(i.name)}" loading="lazy"><div class="sig-body"><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p><span class="mi-price">${money(i.price)}</span></div></article>`
      : `<article class="sig-card"><span class="sig-num">${String(n + 1).padStart(2, "0")}</span><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p><span class="mi-price">${money(i.price)}</span></article>`).join("");
    if (!fav.length) $("#signatures").hidden = true;
  }

  /* ---------------- Events ---------------- */
  function renderEvents(events) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const list = events.filter((e) => !e.event_date || new Date(e.event_date + "T00:00") >= today);
    if (!list.length) { $("#eventsList").innerHTML = `<p class="empty">New events coming soon — follow us on Facebook.</p>`; return; }
    $("#eventsList").innerHTML = list.map((e) => {
      const d = e.event_date ? new Date(e.event_date + "T00:00") : null;
      const badge = d ? `<div class="event-date"><strong>${d.getDate()}</strong><span>${d.toLocaleString("en-US", { month: "short" })}</span></div>` : "";
      const meta = [d ? d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "", e.event_time].filter(Boolean).join(" · ");
      return `<article class="event reveal">
        <div class="event-img">${e.image_url ? `<img src="${esc(e.image_url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${badge}</div>
        <div class="event-body">${meta ? `<p class="event-meta">${esc(meta)}</p>` : ""}<h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></div>
      </article>`;
    }).join("");
  }

  /* ---------------- Gallery + lightbox ---------------- */
  function renderGallery(g) {
    if (!g.length) { $("#gallery").hidden = true; return; }
    $("#galleryGrid").innerHTML = g.map((p, i) => `<button class="g-item" data-i="${i}" aria-label="Open photo: ${esc(p.caption || "photo")}"><img src="${esc(p.image_url)}" alt="${esc(p.caption)}" loading="lazy" onerror="this.style.opacity=0">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</button>`).join("");
    const lb = $("#lightbox"); let i = 0;
    const show = (n) => { i = (n + g.length) % g.length; $("#lbImg").src = g[i].image_url; $("#lbImg").alt = g[i].caption || ""; $("#lbCap").textContent = g[i].caption || ""; };
    $("#galleryGrid").addEventListener("click", (e) => { const b = e.target.closest(".g-item"); if (!b) return; show(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; $("#lbClose").focus(); });
    const close = () => { lb.hidden = true; document.body.style.overflow = ""; };
    $("#lbClose").onclick = close; $("#lbPrev").onclick = () => show(i - 1); $("#lbNext").onclick = () => show(i + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
  }

  function renderImages(slides, gallery) {
    const pics = gallery.map((g) => g.image_url).concat(slides.map((s) => s.image_url)).filter(Boolean);
    const set = (el, src) => { if (!src) return; el.src = src; el.onerror = () => (el.style.opacity = 0); };
    set($("#aboutImg1"), pics[3] || pics[0]); set($("#aboutImg2"), pics[1] || pics[0]);
    const band = slides[1]?.image_url || pics[1];
    if (band) { const im = new Image(); im.onload = () => ($("#bandBg").style.backgroundImage = `url("${band}")`); im.src = band; }
  }

  /* ---------------- Forms ---------------- */
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  // Which weekdays does the "hours" text say are closed? e.g. "Sunday: Closed", "Mon – Tue: Closed"
  function closedDays(hours) {
    const set = new Set(), idx = (w) => DAY_NAMES.findIndex((d) => d.slice(0, 3).toLowerCase() === String(w).slice(0, 3).toLowerCase());
    lines(hours).forEach((l) => {
      const m = l.match(/^([A-Za-z]+)\s*(?:[–—-]|to)?\s*([A-Za-z]+)?\s*:\s*(.*)$/);
      if (!m || !/closed/i.test(m[3])) return;
      const a = idx(m[1]), b = m[2] ? idx(m[2]) : a;
      if (a < 0 || b < 0) return;
      for (let d = a; ; d = (d + 1) % 7) { set.add(d); if (d === b) break; }
    });
    return set;
  }

  function setupForms(S) {
    const f = $("#resForm"), msg = $("#resMsg"), closed = closedDays(S.hours);
    const date = f.res_date; const t = new Date(); const iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    date.min = iso(t); date.value = iso(t);
    const times = []; for (let h = 17; h <= 21; h++) for (const m of ["00", "30"]) { if (h === 21 && m === "30") continue; const hh = h > 12 ? h - 12 : h; times.push(`${hh}:${m} PM`); }
    $("#resTime").innerHTML = times.map((x) => `<option${x === "7:00 PM" ? " selected" : ""}>${x}</option>`).join("");
    $("#resGuests").innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i === 1 ? " selected" : ""}>${i + 1}</option>`).join("");

    f.addEventListener("submit", async (e) => {
      e.preventDefault(); msg.className = "form-msg"; msg.textContent = "";
      let bad = false;
      [f.name, f.phone, f.res_date].forEach((el) => { const v = el.value.trim(); const ok = v && (el !== f.phone || v.replace(/\D/g, "").length >= 7); el.classList.toggle("invalid", !ok); if (!ok) bad = true; });
      if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) { f.email.classList.add("invalid"); bad = true; } else f.email.classList.remove("invalid");
      const dow = new Date(f.res_date.value + "T00:00").getDay();
      if (closed.has(dow)) { msg.className = "form-msg err"; msg.textContent = `We're closed on ${DAY_NAMES[dow]}s — please choose another day.`; return; }
      if (bad) { msg.className = "form-msg err"; msg.textContent = "Please fill in your name, a valid phone number, your email and a date."; return; }
      const data = { site: SITE, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), res_date: f.res_date.value, res_time: f.res_time.value, guests: +f.guests.value, notes: f.notes.value.trim() };
      if (!LIVE) {
        const body = `Reservation request%0A%0AName: ${data.name}%0APhone: ${data.phone}%0ADate: ${data.res_date} at ${data.res_time}%0AGuests: ${data.guests}%0ANotes: ${data.notes}`;
        location.href = `mailto:${S.email}?subject=${encodeURIComponent("Reservation request — " + data.name)}&body=${body.replace(/ /g, "%20")}`;
        msg.className = "form-msg ok"; msg.textContent = "Your email app should open now — or call us to book."; return;
      }
      const btn = $("#resBtn"); btn.disabled = true; btn.textContent = "Sending…";
      try {
        const r = await fetch(API + "reservations", { method: "POST", headers: { ...HEAD, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(await r.text());
        f.reset(); date.value = iso(t); $("#resTime").value = "7:00 PM"; $("#resGuests").value = "2";
        msg.className = "form-msg ok"; msg.textContent = `Thank you, ${data.name.split(" ")[0]}! We received your request and will confirm shortly.`;
      } catch (err) {
        console.error(err); msg.className = "form-msg err"; msg.textContent = `Sorry, something went wrong. Please call us at ${S.phone}.`;
      } finally { btn.disabled = false; btn.textContent = "Request reservation"; }
    });

    const nf = $("#newsForm"), nm = $("#newsMsg");
    nf.addEventListener("submit", async (e) => {
      e.preventDefault(); const email = nf.email.value.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) { nm.className = "form-msg err"; nm.textContent = "Please enter a valid email."; return; }
      if (!LIVE) { nm.className = "form-msg ok"; nm.textContent = "Thanks! (Demo mode — connect Supabase to save subscribers.)"; nf.reset(); return; }
      try {
        const r = await fetch(API + "subscribers", { method: "POST", headers: { ...HEAD, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ site: SITE, email }) });
        if (!r.ok && r.status !== 409) throw new Error(await r.text());
        nm.className = "form-msg ok"; nm.textContent = "You're on the list — see you soon!"; nf.reset();
      } catch (err) { console.error(err); nm.className = "form-msg err"; nm.textContent = "Couldn't subscribe right now. Please try again."; }
    });
  }

  /* ---------------- Chrome: nav, reveal, parallax ---------------- */
  function setupChrome() {
    const nav = $("#nav"), burger = $("#burger");
    const onScroll = () => {
      nav.classList.toggle("solid", scrollY > 60);
      const band = $("#bandBg"), r = band.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) band.style.transform = `translateY(${(r.top - innerHeight / 2) * -0.12}px)`;
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) { nav.classList.remove("open"); burger.setAttribute("aria-expanded", false); document.body.style.overflow = ""; } });
    burger.onclick = () => { const o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); document.body.style.overflow = o ? "hidden" : ""; };
    $("#navLinks").addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("open"); burger.setAttribute("aria-expanded", false); document.body.style.overflow = ""; } });
    $("#year").textContent = new Date().getFullYear();
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    const watch = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    watch(); return watch;
  }

  function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch { return null; } }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch {} }

  /* ---------------- "Unsubscribe" link from the emails we send ---------------- */
  async function unsubscribeFromLink() {
    const q = new URLSearchParams(location.search), id = q.get("unsubscribe"), em = q.get("e");
    if (!id || !em) return;
    const bar = document.createElement("div"); bar.setAttribute("role", "status");
    bar.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;background:#5b1a2c;color:#fff;padding:14px 20px;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.3);max-width:92vw;font:500 15px/1.4 system-ui,sans-serif";
    bar.textContent = "Removing you from our mailing list…"; document.body.appendChild(bar);
    try {
      if (!LIVE) throw new Error("demo");
      const r = await fetch(API + "rpc/unsubscribe", { method: "POST", headers: { ...HEAD, "Content-Type": "application/json" }, body: JSON.stringify({ p_id: Number(id), p_email: em }) });
      if (!r.ok) throw new Error(await r.text());
      bar.textContent = "You have been unsubscribed. You will not get our emails any more.";
    } catch (e) { bar.textContent = "We could not unsubscribe you automatically. Please reply to the email and we will remove you."; }
    history.replaceState(null, "", location.pathname + location.hash);
    setTimeout(() => bar.remove(), 9000);
  }

  /* ---------------- Boot ---------------- */
  /* ---------------- visitor counter (no cookies, no IP stored; shown in the admin Dashboard) ---------------- */
  function track() {
    try {
      if (!LIVE || navigator.doNotTrack === "1" || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
      if (localStorage.getItem("sola_staff") === "1") return;               // staff who are logged in to the admin are not counted
      const KEY = "sola_vid_" + SITE; let vid = localStorage.getItem(KEY);
      if (!vid) { vid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, ""); localStorage.setItem(KEY, vid); }
      let ref = ""; try { const u = new URL(document.referrer); if (u.hostname !== location.hostname) ref = u.hostname; } catch (e) {}
      const w = Math.min(screen.width || 1024, innerWidth || 1024);
      const path = location.pathname.split("/").slice(2).join("/").replace(/index\.html$/, "");   // without the repository name
      fetch(CFG.SUPABASE_URL.replace(/\/$/, "") + "/functions/v1/track", {
        method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: CFG.SUPABASE_ANON_KEY },
        body: JSON.stringify({ site: SITE, path: "/" + path, ref, vid, device: w < 700 ? "mobile" : w < 1100 ? "tablet" : "desktop" }),
      }).catch(() => {});
    } catch (e) {}
  }

  (async () => {
    track();
    const watch = setupChrome();
    const d = await load();
    renderSettings(d.settings);
    const slides = renderSlider(d.slides);
    renderMenu(d.cats, d.items);
    renderEvents(d.events);
    renderGallery(d.gallery);
    renderImages(slides, d.gallery);
    setupForms(d.settings);
    watch();
    applyLayout(d.settings, d.gallery);
    fixLinks();
    unsubscribeFromLink();
    // open straight at the section named in the address (e.g. /about-us/), also after the photos have loaded
    let start = secOfPath(location.pathname);
    const oldHash = location.hash && secKeyOfHref(location.hash);          // old bookmarks like /#menu
    if (oldHash && (!start || start === "home")) { start = oldHash; history.replaceState(null, "", urlOfSec(oldHash) + location.search); }
    if (start && start !== "home") { const go = () => { spyLock = Date.now() + 600; document.getElementById(SEC[start][0])?.scrollIntoView(); }; setTimeout(go, 150); setTimeout(go, 900); lastKey = start; markNav(start); }
    else lastKey = "home";
    let tk = 0; addEventListener("scroll", () => { if (tk) return; tk = setTimeout(() => { tk = 0; spy(); }, 120); }, { passive: true });
  })();
})();
