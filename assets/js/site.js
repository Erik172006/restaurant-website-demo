/* Saltwater Oyster & Grill (demo) — single-page website engine.
   Pages are built from widgets (see layout-meta.js) and switch without reloading the site. */
(() => {
  const CFG = window.SOLA_CONFIG || {};
  const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const API = LIVE ? CFG.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" : "";
  const SITE = String(CFG.SITE || "saltwater");
  const HEAD = LIVE ? { apikey: CFG.SUPABASE_ANON_KEY } : {};
  if (LIVE && /^eyJ/.test(CFG.SUPABASE_ANON_KEY)) HEAD.Authorization = "Bearer " + CFG.SUPABASE_ANON_KEY;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const META = window.SW_LAYOUT;
  const BASE = new URL(document.body.dataset.base || "./", location.href).pathname; // e.g. /saltwater-demo/

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (p) => (p === null || p === undefined || p === "" ? "" : "$" + (Number(p) % 1 ? Number(p).toFixed(2) : Number(p)));
  const lines = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const paras = (s) => String(s || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const initials = (n) => String(n || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  const ACC = ["#f2674d", "#18b5a6", "#c8993f", "#2f7fc1", "#b2527f", "#4f9d5d"];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- Pages, addresses and links ---------------- */
  const SLUG = { home: "", menu: "menu", about: "about-us", events: "events", gallery: "gallery", reserve: "reserve", private: "private-dining", gift: "gift-cards" };
  const PAGE_OF = { gift: "private" }; // which page a route shows
  const pageUrl = (k) => BASE + SLUG[k] + (SLUG[k] ? "/" : "");
  const LINKMAP = { "#reserve": pageUrl("reserve"), "#menu": pageUrl("menu"), "#events": pageUrl("events"), "#gallery": pageUrl("gallery"), "#visit": pageUrl("reserve") + "#visit", "#about": pageUrl("about"), "#private": pageUrl("private"), "#gift": pageUrl("gift"), "#home": pageUrl("home") };
  const OLD = { "reserve.html": "#reserve", "menu.html": "#menu", "events.html": "#events", "gallery.html": "#gallery", "about.html": "#about", "private.html": "#private", "index.html": "#home" };
  function link(u) {
    u = String(u || "").trim(); if (OLD[u]) u = OLD[u];
    if (LINKMAP[u]) return LINKMAP[u];
    const sec = u.match(/^#(\w+)\/(\w+)$/);                       // "#home/reviews" = the Reviews block on the home page
    if (sec && SLUG[sec[1]] !== undefined) return pageUrl(sec[1]) + "#w-" + sec[2];
    return /^(https?:|mailto:|tel:|\/|#)/i.test(u) ? u : "";
  }
  function routeOf(pathname) {
    let rel = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, "");
    rel = rel.replace(/index\.html$/, "").replace(/\/+$/, "");
    return Object.keys(SLUG).find((k) => SLUG[k] === rel) || null;
  }
  const NAV_DEFAULT = [["Menu", "#menu"], ["About us", "#about"], ["Events", "#events"], ["Gallery", "#gallery"], ["Private & gifts", "#private"]];
  const navItems = () => {
    const n = S.nav && Array.isArray(S.nav.items) ? S.nav.items : NAV_DEFAULT.map(([label, l]) => ({ label, link: l }));
    return n.filter((i) => i && String(i.label || "").trim() && link(i.link)).map((i) => ({ label: String(i.label).trim(), href: link(i.link), ext: /^https?:/i.test(link(i.link)) && !link(i.link).startsWith(location.origin) }));
  };
  const navCta = () => { const c = (S.nav && S.nav.cta) || {}; if (c.show === false) return null; const label = c.label !== undefined && c.label !== "" ? c.label : "Reserve a table"; const href = link(c.link !== undefined && c.link !== "" ? c.link : "#reserve"); return href ? { label, href } : null; };
  const aTag = (i, cls = "") => `<a ${cls ? `class="${cls}" ` : ""}href="${esc(i.href)}"${i.ext ? ' target="_blank" rel="noopener"' : ""}>${esc(i.label)}</a>`;

  /* ---------------- Data ---------------- */
  async function get(path) {
    const r = await fetch(API + path, { headers: HEAD });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }
  function defaults() {
    const D = window.SOLA_DEFAULT;
    const cats = D.categories.map((c, i) => ({ id: i + 1, ...c }));
    const items = D.items.map((it, i) => ({ id: i + 1, category_id: cats.find((c) => c.key === it.cat).id, available: true, image_url: "", tags: [], ...it }));
    return { settings: D.settings, slides: D.slides, cats, items, events: D.events, gallery: D.gallery, team: D.team || [], reviews: (D.reviews || []).filter((r) => r.approved) };
  }
  async function load() {
    const D = window.SOLA_DEFAULT, base = defaults();
    if (!LIVE) return base;
    const soft = (p, fb) => p.catch((e) => { console.warn("Using sample content for one section:", e); return fb; });
    try {
      const [st, slides, cats, items, events, gallery, team, reviews] = await Promise.all([
        get(`settings?site=eq.${SITE}&select=data`),
        get(`slides?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`),
        get(`menu_categories?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`),
        get(`menu_items?site=eq.${SITE}&order=sort.asc,id.asc`),
        get(`events?site=eq.${SITE}&active=eq.true&order=event_date.asc.nullslast,id.asc`),
        get(`gallery?site=eq.${SITE}&order=sort.asc,id.asc`),
        soft(get(`team_members?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`), base.team),
        soft(get(`reviews?site=eq.${SITE}&approved=eq.true&order=created_at.desc&limit=24`), base.reviews),
      ]);
      return { settings: { ...D.settings, ...(st[0]?.data || {}) }, slides, cats, items, events, gallery, team, reviews };
    } catch (e) {
      console.warn("Could not load from Supabase, showing default content.", e);
      return base;
    }
  }
  async function post(table, row) {
    const r = await fetch(API + table, { method: "POST", headers: { ...HEAD, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
    if (!r.ok && r.status !== 409) throw new Error(await r.text());
  }

  let DATA, S; // loaded content
  const storeGet = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const storeSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} };

  /* ---------------- Shared chrome (header, footer, dialogs) ---------------- */
  const WAVE = '<svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c120 40 240 40 360 0s240-40 360 0 240 40 360 0 240-40 360 0v40H0z"/></svg>';
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 23c4-5 8-5 11 0s7 5 10 0 5-3 7-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6 29c4-5 8-5 11 0s7 5 10 0 5-3 7-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/><circle cx="26" cy="12" r="3.2" fill="currentColor"/></svg>';
  let sizeTop = () => {};

  function buildChrome() {
    const short = S.short_name || S.name;
    $("#siteTop").innerHTML = `
      <div class="announce" id="announce" hidden><span id="announceText"></span><button id="announceClose" aria-label="Close announcement">×</button></div>
      <header class="nav" id="nav"><div class="nav-in">
        <a class="logo" href="${pageUrl("home")}" aria-label="${esc(S.name)} — home">${LOGO}<span>${esc(short)}</span></a>
        <nav class="links" id="navLinks" aria-label="Main">${navItems().map((i) => aTag(i)).join("")}${navCta() ? aTag(navCta(), "btn btn-gold m-only") : ""}</nav>
        ${navCta() ? aTag(navCta(), "btn btn-gold nav-cta") : ""}
        <button class="burger" id="burger" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>
      </div></header>`;
    const hoursL = lines(S.hours), tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
    const socials = [["Instagram", S.instagram_url], ["Facebook", S.facebook_url], ["TripAdvisor", S.tripadvisor_url]].filter((x) => link(x[1]));
    $("#siteFoot").innerHTML = `${WAVE}
      <div class="wrap foot-grid">
        <div class="foot-brand"><a class="logo" href="${pageUrl("home")}">${LOGO}<span>${esc(short)}</span></a>
          <p>${esc(S.tagline || "")}</p>
          <form class="news" id="newsForm" novalidate><label class="sr" for="newsEmail">Email</label><input id="newsEmail" name="email" type="email" placeholder="Your email for news and events" autocomplete="email" /><button class="btn btn-gold">Join</button></form>
          <p class="form-msg" id="newsMsg" role="status"></p></div>
        <div><h4>Visit</h4><p><a href="${esc(link(S.maps_link) || "https://maps.google.com/?q=" + encodeURIComponent(S.address))}" target="_blank" rel="noopener">${esc(S.address)}</a></p>
          <p>${hoursL.map(esc).join("<br>")}</p></div>
        <div><h4>Contact</h4><p><a href="${tel}">${esc(S.phone)}</a><br><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></p>
          <p class="soc">${socials.map(([n, u]) => `<a href="${esc(link(u))}" target="_blank" rel="noopener">${n}</a>`).join("")}</p></div>
        <div><h4>Explore</h4><p class="foot-links">${(() => { const it = navItems(); const extra = [["Reservations", "#reserve"], ["Gift cards", "#gift"]].map(([label, l]) => ({ label, href: link(l) })).filter((x) => !it.some((y) => y.href === x.href)); return it.concat(extra).map((i) => aTag(i)).join(""); })()}</p></div>
      </div>
      <div class="wrap foot-bar"><span>© <span id="year"></span> ${esc(S.name)}. Demo restaurant — not a real business.</span><a href="${esc(S.admin_url || "https://erik172006.github.io/restaurant-website-demo/admin/")}">Staff login</a></div>`;
    $("#year").textContent = new Date().getFullYear();

    // dialogs shared by all pages
    document.body.insertAdjacentHTML("beforeend", `
      <div class="dlg" id="reviewDlg" hidden role="dialog" aria-modal="true" aria-labelledby="rvT">
        <form class="dlg-card" id="reviewForm" novalidate>
          <button type="button" class="x" data-close aria-label="Close">×</button>
          <h2 id="rvT">Share your evening</h2><p>Tell other guests what you loved. Reviews are shown after our team approves them.</p>
          <fieldset class="rate"><legend>Your rating</legend>${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="r${n}" value="${n}"><label for="r${n}" title="${n} stars">★</label>`).join("")}</fieldset>
          <label class="field"><span>Your name</span><input name="name" maxlength="80" autocomplete="name" required></label>
          <label class="field"><span>Your review</span><textarea name="body" rows="4" maxlength="1000" required></textarea></label>
          <button class="btn btn-coral btn-block">Send review</button><p class="form-msg" id="reviewMsg" role="status"></p>
        </form></div>
      <div class="lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Photo viewer">
        <button class="lb-btn lb-close" id="lbClose" aria-label="Close">×</button><button class="lb-btn lb-prev" id="lbPrev" aria-label="Previous photo">‹</button>
        <figure><img id="lbImg" alt=""><figcaption id="lbCap"></figcaption></figure><button class="lb-btn lb-next" id="lbNext" aria-label="Next photo">›</button></div>`);

    if (S.announcement_active && S.announcement && storeGet("annClosed") !== S.announcement) {
      $("#announce").hidden = false; $("#announceText").textContent = S.announcement;
      $("#announceClose").onclick = () => { $("#announce").hidden = true; storeSet("annClosed", S.announcement); sizeTop(); };
    }
    const burger = $("#burger"), top = $("#siteTop");
    sizeTop = () => document.documentElement.style.setProperty("--top-h", top.offsetHeight + "px");
    sizeTop(); addEventListener("resize", sizeTop);
    const onScroll = () => top.classList.toggle("solid", scrollY > 40);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const closeMenu = () => { top.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; };
    burger.onclick = () => { const o = top.classList.toggle("open"); burger.setAttribute("aria-expanded", String(o)); document.body.style.overflow = o ? "hidden" : ""; };
    $("#navLinks").addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
    matchMedia("(min-width: 961px)").addEventListener("change", (e) => e.matches && closeMenu());
    addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

    // newsletter
    const nf = $("#newsForm"), nm = $("#newsMsg");
    nf.addEventListener("submit", async (e) => {
      e.preventDefault(); const email = nf.email.value.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) { nm.className = "form-msg err"; nm.textContent = "Please enter a valid email."; return; }
      if (!LIVE) { nm.className = "form-msg ok"; nm.textContent = "Thanks! (Demo mode: connect Supabase to save subscribers.)"; nf.reset(); return; }
      try { await post("subscribers", { site: SITE, email }); nm.className = "form-msg ok"; nm.textContent = "You're on the list. See you soon!"; nf.reset(); }
      catch (err) { console.error(err); nm.className = "form-msg err"; nm.textContent = "Couldn't subscribe right now. Please try again."; }
    });

    // review dialog (opened by any “Write a review” button)
    const dlg = $("#reviewDlg"), rf = $("#reviewForm"), rm = $("#reviewMsg");
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-write-review]")) openDialog(dlg);
      const d = e.target.closest(".dlg"); if (d && (e.target === d || e.target.closest("[data-close]"))) closeDialog(d);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".dlg.show").forEach(closeDialog); });
    rf.addEventListener("submit", async (e) => {
      e.preventDefault(); rm.className = "form-msg";
      const name = rf.name.value.trim(), body = rf.body.value.trim(), rating = +(rf.rating.value || 0);
      if (!name || !body || !rating) { rm.className = "form-msg err"; rm.textContent = "Please add your name, a rating and a few words."; return; }
      const btn = $("button.btn", rf); btn.disabled = true;
      try {
        if (LIVE) await post("reviews", { site: SITE, name, rating, body, approved: false });
        rf.reset(); rm.className = "form-msg ok"; rm.textContent = "Thank you! Your review will appear on the site after our team approves it.";
        setTimeout(() => closeDialog(dlg), 2600);
      } catch (err) { console.error(err); rm.className = "form-msg err"; rm.textContent = `Sorry, we couldn't send that. Please try again or call ${S.phone}.`; }
      finally { btn.disabled = false; }
    });
  }
  function openDialog(d) { d.hidden = false; document.body.style.overflow = "hidden"; requestAnimationFrame(() => d.classList.add("show")); const i = $("input,textarea,button.x", d); i && i.focus(); }
  function closeDialog(d) { d.classList.remove("show"); setTimeout(() => { d.hidden = true; document.body.style.overflow = ""; }, 200); }

  /* ---------------- Motion ---------------- */
  let io;
  function motionInit() {
    io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); if (en.target.dataset.count) countUp(en.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    if (!REDUCED) {
      let tick = false;
      addEventListener("scroll", () => { if (tick) return; tick = true; requestAnimationFrame(() => { $$("[data-par]").forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return; el.style.setProperty("--py", ((r.top + r.height / 2 - innerHeight / 2) * -(+el.dataset.par || 0.08)).toFixed(1) + "px"); }); tick = false; }); }, { passive: true });
    }
    if (!REDUCED && matchMedia("(hover:hover) and (pointer:fine)").matches) {
      document.addEventListener("pointermove", (e) => {
        const c = e.target.closest && e.target.closest(".tilt"); if (!c) return;
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateY(-4px)`;
      });
      document.addEventListener("pointerout", (e) => { const c = e.target.closest && e.target.closest(".tilt"); if (c && !c.contains(e.relatedTarget)) c.style.transform = ""; });
    }
  }
  const watch = (root = document) => $$("[data-r]:not(.in), [data-count]:not(.in)", root).forEach((el) => io.observe(el));
  function countUp(el) {
    const raw = String(el.dataset.count), n = parseFloat(raw.replace(/[^\d.]/g, "")); if (!isFinite(n) || REDUCED) return;
    const suffix = raw.replace(/[\d.,\s]/g, ""), t0 = performance.now(), dur = 1400;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(n * e) + suffix; if (p < 1) requestAnimationFrame(step); };
    el.textContent = "0" + suffix; requestAnimationFrame(step);
  }

  /* ---------------- Widget helpers ---------------- */
  const opt = (o, k) => { const d = META.widgets[o.w]?.fields?.[k]?.def ?? ""; return o[k] === undefined ? d : o[k]; };
  const btnHtml = (label, lk, cls) => (String(label || "").trim() && link(lk) ? `<a class="btn ${cls}" href="${esc(link(lk))}">${esc(label)}</a>` : "");
  const head = (title, text, cls = "") => `<div class="sec-head ${cls}" data-r>${title ? `<h2>${esc(title)}</h2>` : ""}${text ? `<p>${esc(text)}</p>` : ""}</div>`;
  const upcoming = (events) => { const t = new Date(); t.setHours(0, 0, 0, 0); return events.filter((e) => !e.event_date || new Date(e.event_date + "T00:00") >= t); };
  const picPool = () => DATA.gallery.map((g) => g.image_url).concat(DATA.slides.map((s) => s.image_url)).filter(Boolean);
  const fillImg = (el, src) => { if (el && src) { el.src = src; el.onerror = () => (el.style.opacity = 0); } };
  const PAGE_TEXT = {
    menu: ["The menu", () => S.menu_intro || "Shucked, grilled and fried to order. Ask your server what came in today."],
    about: ["Our story", () => S.tagline], events: ["What's on", () => "Live music, tastings and good company on the deck."],
    gallery: ["Gallery", () => "A look at the food, the deck and the pier."], reserve: ["Reserve a table", () => S.reservation_note],
    private: ["Private dining & gift cards", () => "Celebrate with us, or give someone a table by the water."], home: ["", () => ""],
  };
  function eventCard(e, rows) {
    const d = e.event_date ? new Date(e.event_date + "T00:00") : null;
    const meta = [d ? d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "", e.event_time].filter(Boolean).join(" · ");
    return `<article class="event" data-r>
      <div class="event-img">${e.image_url ? `<img src="${esc(e.image_url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${d ? `<div class="date-badge"><strong>${d.getDate()}</strong><span>${d.toLocaleString("en-US", { month: "short" })}</span></div>` : `<div class="date-badge ongoing"><span>Every<br>week</span></div>`}</div>
      <div class="event-body">${meta ? `<p class="event-meta">${esc(meta)}</p>` : ""}<h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></div></article>`;
  }
  const reviewCard = (r) => `<figure class="rev"><div class="rev-stars" aria-label="${r.rating} out of 5">${stars(r.rating)}</div><blockquote>${esc(r.body)}</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`;
  const isoDate = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const mailFallback = (subject, body, msg) => { location.href = `mailto:${S.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; msg.className = "form-msg ok"; msg.textContent = "Your email app should open now, or call us instead."; };

  /* ---------------- Widgets ---------------- */
  const W = {};

  W.hero = {
    render(o) {
      const v = o.v || "arch";
      return `<section class="hero v-${v}" data-w="hero"><div class="hero-glow a"></div><div class="hero-glow b"></div>
        ${v === "full" ? '<div class="slides hs-wrap"></div><div class="hero-shade"></div>' : ""}
        <div class="wrap hero-grid"><div class="hero-text">
          <p class="hero-kick"></p><h1 class="h-title"></h1><p class="hero-sub"></p>
          <div class="hero-ctas"></div><div class="dots"></div></div>
          ${v === "arch" ? `<div class="hero-art" aria-hidden="true"><div class="arch slides"></div><div class="orb"></div>
            <svg class="badge" viewBox="0 0 120 120"><defs><path id="circ" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#circ" textLength="282" lengthAdjust="spacing">fresh daily ✦ from the dock ✦ fresh daily ✦ from the dock ✦</textPath></text><circle cx="60" cy="60" r="8" fill="#f2674d"/></svg></div>` : ""}
        </div>${WAVE}</section>`;
    },
    init(root, o) {
      const slides = DATA.slides.length ? DATA.slides : window.SOLA_DEFAULT.slides;
      const wrap = $(".slides", root), txt = $(".hero-text", root), dots = $(".dots", root);
      wrap.innerHTML = slides.map((s, i) => `<div class="hs${i === 0 ? " on" : ""}" data-bg="${esc(s.image_url)}"></div>`).join("");
      const els = $$(".hs", wrap);
      const bg = (el) => { if (el && el.dataset.bg && !el.style.backgroundImage) { const im = new Image(); im.onload = () => (el.style.backgroundImage = `url("${el.dataset.bg}")`); im.src = el.dataset.bg; } };
      bg(els[0]); bg(els[1]);
      dots.innerHTML = slides.map((_, i) => `<button class="dot${i === 0 ? " on" : ""}" aria-label="Slide ${i + 1}"></button>`).join("");
      const dEls = $$(".dot", dots);
      const kick = (o.text !== undefined && o.text !== "") ? o.text : S.address.split(",").slice(1).join(",").replace(/\s*\d{5}.*$/, "").trim();
      $(".hero-kick", root).textContent = kick; $(".hero-kick", root).hidden = !kick;
      const words = (t) => esc(t).split(/\s+/).map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ");
      let cur = 0, timer;
      const DUR = 6500; dots.style.setProperty("--dur", DUR + "ms");
      function paint(i) {
        const s = slides[i];
        txt.classList.remove("in"); void txt.offsetWidth;
        $(".h-title", root).innerHTML = words(s.title);
        $(".hero-sub", root).textContent = s.subtitle || "";
        const lab1 = s.cta_label === undefined && s.cta_link === undefined ? "Reserve a table" : s.cta_label, lk1 = s.cta_label === undefined && s.cta_link === undefined ? "#reserve" : s.cta_link;
        $(".hero-ctas", root).innerHTML = btnHtml(lab1, lk1, "btn-gold") + btnHtml(s.cta2_label, s.cta2_link, "btn-line");
        txt.classList.add("in");
      }
      const restart = () => { clearTimeout(timer); if (els.length > 1 && root.isConnected) timer = setTimeout(() => go(cur + 1), DUR); };
      function go(n) {
        if (!root.isConnected) return clearTimeout(timer);
        els[cur].classList.remove("on"); dEls[cur].classList.remove("on");
        cur = (n + els.length) % els.length;
        els[cur].classList.add("on"); void dEls[cur].offsetWidth; dEls[cur].classList.add("on");
        bg(els[cur]); bg(els[(cur + 1) % els.length]); paint(cur); restart();
      }
      dEls.forEach((b, i) => (b.onclick = () => go(i)));
      paint(0); restart();
      if (els.length < 2) dots.style.display = "none";
      const side = $(".orb", root), sImg = slides[1]?.image_url || slides[0]?.image_url;
      if (side && sImg) { const im = new Image(); im.onload = () => (side.style.backgroundImage = `url("${sImg}")`); im.src = sImg; }
    },
  };

  W.pagehero = {
    render(o, c) {
      const [t, s] = PAGE_TEXT[c.page] || ["", () => ""];
      const title = o.title || t, sub = o.text || s();
      return `<section class="page-hero" data-w="pagehero"><div class="wrap"><h1 class="ph-title">${esc(title)}</h1>${sub ? `<p class="ph-sub">${esc(sub)}</p>` : ""}</div><div class="ph-glow g1"></div><div class="ph-glow g2"></div>${WAVE}</section>`;
    },
  };

  W.marquee = {
    render(o) {
      const def = ["Raw bar", "Wood-fired grill", "Dockside deck", "Live music Saturdays", "Craft beer & wine", "Private dining", S.address.split(",")[1]?.trim() || "On the pier"];
      const words = o.text ? String(o.text).split(/[,\n]/).map((x) => x.trim()).filter(Boolean) : def;
      const one = words.map((w) => `<span>${esc(w)}</span>`).join("");
      return `<div class="marquee" data-w="marquee" aria-hidden="true"><div class="mq">${one}${one}${one}${one}</div></div>`;
    },
  };

  W.welcome = {
    render(o) {
      const title = o.title || S.about_title;
      return `<section class="sec welcome" data-w="welcome"><div class="wrap two">
        <div class="arches" aria-hidden="true"><div class="ar a1" data-r="left" data-par="0.06"><img class="i1" alt=""></div><div class="ar a2" data-r="right" data-par="-0.05"><img class="i2" alt=""></div></div>
        <div class="copy" data-r><h2>${esc(title)}</h2><div class="prose">${paras(S.about_text).slice(0, 2).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
          <ul class="checks">${lines(S.features).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          <div class="row-btns">${btnHtml(opt(o, "btn"), opt(o, "link"), "btn-coral")}${btnHtml(opt(o, "btn2"), opt(o, "link2"), "btn-line-dark")}</div></div></div></section>`;
    },
    init(root) { const p = picPool(); fillImg($(".i1", root), p[2] || p[0]); fillImg($(".i2", root), p[3] || p[1]); },
  };

  W.story = {
    render(o) {
      return `<section class="sec story" data-w="story"><div class="wrap two">
        <div class="copy" data-r><h2>${esc(o.title || S.about_title)}</h2><div class="prose">${paras(S.about_text).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
          <ul class="values">${lines(S.features).map((f, n) => `<li style="--acc:${ACC[n % ACC.length]}" data-r><span class="v-dot"></span>${esc(f)}</li>`).join("")}</ul></div>
        <div class="arches" aria-hidden="true"><div class="ar a1" data-r="right" data-par="0.06"><img class="i1" alt=""></div><div class="ar a2" data-r="left" data-par="-0.05"><img class="i2" alt=""></div></div></div></section>`;
    },
    init(root) { const p = picPool(); fillImg($(".i1", root), p[1]); fillImg($(".i2", root), p[4] || p[2]); },
  };

  W.stats = {
    render() {
      const st = [[S.stat1_number, S.stat1_label], [S.stat2_number, S.stat2_label], [S.stat3_number, S.stat3_label]].filter((x) => x[0]);
      if (!st.length) return "";
      return `<section class="stats" data-w="stats"><div class="wrap"><div class="stat-row">${st.map(([n, l], i) => `<div class="stat" data-r style="--d:${i * 90}ms"><strong data-count="${esc(n)}">${esc(n)}</strong><span>${esc(l)}</span></div>`).join("")}</div></div></section>`;
    },
  };

  W.categories = {
    render(o) {
      const v = o.v || "tiles", vis = DATA.cats.filter((c) => DATA.items.some((i) => i.category_id === c.id));
      if (!vis.length) return "";
      const tiles = vis.map((c, n) => {
        const its = DATA.items.filter((i) => i.category_id === c.id), from = Math.min(...its.map((i) => i.price || 1e9));
        return v === "compact"
          ? `<a class="pillc" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 50}ms" href="${pageUrl("menu")}#c${c.id}">${esc(c.name)}<small>${its.length}</small></a>`
          : `<a class="tile tilt" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 70}ms" href="${pageUrl("menu")}#c${c.id}"><span class="t-n">${its.length} dishes</span><h3>${esc(c.name)}</h3><p>${esc(c.description || its.slice(0, 2).map((i) => i.name).join(", "))}</p><span class="t-go">${from < 1e8 ? "from " + money(from) : "See all"}<i>→</i></span></a>`;
      }).join("");
      return `<section class="sec tiles-sec v-${v}" data-w="categories"><div class="wrap">${head(opt(o, "title"), opt(o, "text"))}<div class="${v === "compact" ? "pills" : "tiles"}">${tiles}</div></div></section>`;
    },
  };

  W.favorites = {
    render(o) {
      let fav = DATA.items.filter((i) => (i.tags || []).some((t) => /signature|chef|house/i.test(t)) && i.available !== false);
      if (fav.length < 3) fav = fav.concat(DATA.items.filter((i) => i.price >= 20 && !fav.includes(i))).slice(0, 6);
      fav = fav.slice(0, 6); if (!fav.length) return "";
      const v = o.v || "dark";
      return `<section class="sec sigs v-${v}" data-w="favorites"><div class="sigs-bg"></div><div class="wrap">${head(opt(o, "title"), opt(o, "text"), v === "dark" ? "light" : "")}
        <div class="sig-grid">${fav.map((i, n) => `<article class="sig tilt" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 70}ms">${i.image_url ? `<img src="${esc(i.image_url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}<div><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p></div><span class="price">${money(i.price)}</span></article>`).join("")}</div></div></section>`;
    },
  };

  function eventsWidget(o, all) {
    const ev = upcoming(DATA.events).slice(0, all ? 99 : 3);
    const v = o.v || "cards";
    if (!ev.length && !all) return "";
    const btn = all ? "" : btnHtml(opt(o, "btn"), opt(o, "link"), "btn-line-dark");
    return `<section class="sec events-sec" data-w="events"><div class="wrap">${all ? "" : `<div class="sec-head split" data-r><div><h2>${esc(opt(o, "title"))}</h2><p>${esc(opt(o, "text"))}</p></div>${btn}</div>`}
      <div class="events v-${v}">${ev.length ? ev.map(eventCard).join("") : `<p class="empty">New events are coming soon. Join our email list below to hear first.</p>`}</div></div></section>`;
  }
  W.events = { render: (o) => eventsWidget(o, false) };
  W.eventsfull = { render: (o) => eventsWidget(o, true) };

  W.reviews = {
    render(o) {
      const rv = DATA.reviews, v = o.v || "carousel", avg = rv.length ? rv.reduce((s, r) => s + r.rating, 0) / rv.length : 0;
      return `<section class="sec reviews v-${v}" data-w="reviews"><div class="wrap">
        <div class="sec-head split" data-r><div><h2>${esc(opt(o, "title"))}</h2></div>
          <div class="rev-tools">${rv.length ? `<div class="rev-summary"><div class="rev-score">${avg.toFixed(1)}</div><div><div class="rev-stars big">${stars(Math.round(avg))}</div><div class="rev-count">${rv.length} guest review${rv.length === 1 ? "" : "s"}</div></div></div>` : ""}<button class="btn btn-ink" data-write-review>Write a review</button></div></div>
        <div class="rev-wrap"><div class="rev-track">${rv.length ? rv.map(reviewCard).join("") : `<p class="empty">Be the first to share your evening with us.</p>`}</div>
          ${v === "carousel" ? `<div class="rev-nav"><button class="prev" aria-label="Previous reviews">←</button><button class="next" aria-label="Next reviews">→</button></div>` : ""}</div></div></section>`;
    },
    init(root) {
      const track = $(".rev-track", root);
      const p = $(".prev", root), n = $(".next", root);
      if (p) p.onclick = () => track.scrollBy({ left: -track.clientWidth * 0.8, behavior: "smooth" });
      if (n) n.onclick = () => track.scrollBy({ left: track.clientWidth * 0.8, behavior: "smooth" });
    },
  };

  W.team = {
    render(o) {
      if (!DATA.team.length) return "";
      return `<section class="sec team v-${o.v || "arch"}" data-w="team"><div class="wrap">${head(opt(o, "title"), opt(o, "text"))}<div class="team-grid">${DATA.team.map((m, n) => `<article class="member tilt" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 80}ms">
        <div class="m-photo"><span class="m-init">${esc(initials(m.name))}</span>${m.image_url ? `<img src="${esc(m.image_url)}" alt="${esc(m.name)}" loading="lazy" onerror="this.remove()">` : ""}</div>
        <h3>${esc(m.name)}</h3><p class="m-role">${esc(m.role)}</p>${m.bio ? `<p class="m-bio">${esc(m.bio)}</p>` : ""}</article>`).join("")}</div></div></section>`;
    },
  };

  W.gallerystrip = {
    render(o) {
      const g = DATA.gallery.slice(0, 6); if (!g.length) return "";
      return `<section class="sec strip" data-w="gallerystrip"><div class="wrap"><div class="sec-head split" data-r><div><h2>${esc(opt(o, "title"))}</h2></div>${btnHtml(opt(o, "btn"), opt(o, "link"), "btn-line-dark")}</div>
        <div class="strip-row">${g.map((p, i) => `<a class="strip-item" data-r style="--d:${i * 60}ms" href="${pageUrl("gallery")}"><img src="${esc(p.image_url)}" alt="${esc(p.caption)}" loading="lazy" onerror="this.parentNode.remove()"></a>`).join("")}</div></div></section>`;
    },
  };

  let GAL = [], galIdx = 0;
  W.gallery = {
    render() {
      GAL = DATA.gallery;
      return `<section class="sec" data-w="gallery"><div class="wrap"><div class="masonry">${GAL.length ? GAL.map((p, i) => `<button class="g-item" data-r data-i="${i}" style="--d:${(i % 6) * 60}ms" aria-label="Open photo: ${esc(p.caption || "photo")}"><img src="${esc(p.image_url)}" alt="${esc(p.caption)}" loading="lazy" onerror="this.parentNode.remove()">${p.caption ? `<span>${esc(p.caption)}</span>` : ""}</button>`).join("") : `<p class="empty">Photos are coming soon.</p>`}</div></div></section>`;
    },
  };
  function lightboxInit() {
    const lb = $("#lightbox");
    const show = (n) => { galIdx = (n + GAL.length) % GAL.length; $("#lbImg").src = GAL[galIdx].image_url; $("#lbImg").alt = GAL[galIdx].caption || ""; $("#lbCap").textContent = GAL[galIdx].caption || ""; };
    const close = () => { lb.hidden = true; document.body.style.overflow = ""; };
    document.addEventListener("click", (e) => { const b = e.target.closest(".g-item"); if (!b || !GAL.length) return; show(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; $("#lbClose").focus(); });
    $("#lbClose").onclick = close; $("#lbPrev").onclick = () => show(galIdx - 1); $("#lbNext").onclick = () => show(galIdx + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(galIdx - 1); if (e.key === "ArrowRight") show(galIdx + 1); });
  }

  W.glance = {
    render() {
      const h = lines(S.hours), tel = String(S.phone);
      const items = [["Hours", esc(h[0] || ""), pageUrl("reserve") + "#visit", "See all hours"], ["Find us", esc(S.address), link(S.maps_link) || "https://maps.google.com/?q=" + encodeURIComponent(S.address), "Get directions"],
        ["Reservations", `Book online or call ${esc(tel)}`, pageUrl("reserve"), "Reserve a table"], ["Good to know", lines(S.features).slice(0, 3).map(esc).join(" · ") + (S.price_range ? `<br>${esc(S.price_range)}` : ""), pageUrl("about"), "About us"]];
      return `<section class="glance" data-w="glance"><div class="wrap glance-grid">${items.map(([t, b, hr, l], i) => `<div class="gl" data-r style="--acc:${ACC[i]};--d:${i * 70}ms"><h3>${t}</h3><p>${b}</p><a href="${esc(hr)}"${/^https/.test(hr) ? ' target="_blank" rel="noopener"' : ""}>${l} →</a></div>`).join("")}</div></section>`;
    },
  };

  W.faq = {
    render(o) {
      let qa = lines(S.faq).map((l) => l.split("|").map((x) => x.trim())).filter((a) => a[0] && a[1]);
      if (!qa.length) {
        const h = lines(S.hours);
        qa = [["Do I need a reservation?", "Reservations are recommended on weekends. Walk-ins are welcome and seated as tables open up."], ["What are your hours?", h.join(" · ")], ["Is there parking?", "Yes, there is a free lot next to the pier and street parking nearby."],
          ["Can you accommodate allergies?", "Yes. Tell your server and our kitchen will help. Dishes marked gluten-free, vegan or vegetarian are noted on the menu."], ["Do you take large parties?", `Yes. For parties of 9 or more please use our private dining form or call ${S.phone}.`]];
      }
      return `<section class="sec faq" data-w="faq"><div class="wrap faq-wrap">${head(opt(o, "title"), "")}<div class="faq-list" data-r>${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div></div></section>`;
    },
  };

  W.visit = {
    render(o) {
      const tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
      return `<section class="sec visit" id="visit" data-w="visit"><div class="wrap res-grid">
        <aside class="card info" data-r><h2>${esc(opt(o, "title"))}</h2><dl><dt>Address</dt><dd><a href="${esc(link(S.maps_link) || "https://maps.google.com/?q=" + encodeURIComponent(S.address))}" target="_blank" rel="noopener">${esc(S.address)}</a></dd>
          <dt>Hours</dt><dd>${lines(S.hours).map(esc).join("<br>")}</dd><dt>Call</dt><dd><a href="${tel}">${esc(S.phone)}</a></dd><dt>Email</dt><dd><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></dd></dl></aside>
        <div class="map-box" data-r><iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(S.name + ", " + S.address)}&z=15&output=embed"></iframe></div></div></section>`;
    },
  };

  W.cta = {
    render(o) {
      return `<section class="cta v-${o.v || "teal"}" data-w="cta"><div class="wrap cta-in" data-r><h2>${esc(opt(o, "title"))}</h2><p>${esc(opt(o, "text"))}</p>
        <div class="cta-btns">${btnHtml(opt(o, "btn"), opt(o, "link"), "btn-ink")}${btnHtml(opt(o, "btn2"), opt(o, "link2"), "btn-line-dark")}</div></div></section>`;
    },
  };

  W.textblock = {
    render(o) {
      return `<section class="sec textblock v-${o.v || "light"}" data-w="textblock"><div class="wrap narrow" data-r>${opt(o, "title") ? `<h2>${esc(opt(o, "title"))}</h2>` : ""}${paras(opt(o, "text")).map((p) => `<p>${esc(p)}</p>`).join("")}${btnHtml(opt(o, "btn"), opt(o, "link"), "btn-coral")}</div></section>`;
    },
  };

  /* menu */
  W.menu = {
    render() {
      return `<section class="sec menu-sec" data-w="menu"><div class="wrap">
        <div class="menu-bar"><div class="tabs" role="tablist" aria-label="Menu sections"></div>
          <div class="menu-tools"><label class="search"><span class="sr">Search the menu</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="menuSearch" type="search" placeholder="Search the menu"></label><div class="chips"></div></div></div>
        <div class="menu-body"></div><ul class="notes">${lines(S.menu_notes).map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div></section>`;
    },
    init(root, o, c) {
      const cats = DATA.cats.filter((x) => DATA.items.some((i) => i.category_id === x.id)), items = DATA.items;
      const tabs = $(".tabs", root), body = $(".menu-body", root), search = $("#menuSearch", root), chips = $(".chips", root);
      let active = "all", diet = "";
      tabs.innerHTML = `<button class="tab on" data-c="all" style="--acc:#0b3a44">All</button>` + cats.map((x, n) => `<button class="tab" data-c="${x.id}" style="--acc:${ACC[n % ACC.length]}">${esc(x.name)}</button>`).join("");
      const known = ["vegan", "vegetarian", "gluten-free", "signature"], present = known.filter((t) => items.some((i) => (i.tags || []).includes(t)));
      chips.innerHTML = present.map((t) => `<button class="chip" data-t="${t}" aria-pressed="false">${t === "signature" ? "Signature dishes" : t.replace(/^./, (x) => x.toUpperCase())}</button>`).join("");
      const item = (i) => `<article class="mi${i.available === false ? " sold" : ""}${i.image_url ? " has-img" : ""}">
        ${i.image_url ? `<img src="${esc(i.image_url)}" alt="${esc(i.name)}" loading="lazy" onerror="this.parentNode.classList.remove('has-img');this.remove()">` : ""}
        <div class="mi-main"><div class="mi-top"><h4>${esc(i.name)}</h4><span class="dots"></span><span class="price">${i.available === false ? "Sold out" : money(i.price)}</span></div>
        ${i.description ? `<p>${esc(i.description)}</p>` : ""}${(i.tags || []).length ? `<div class="tags">${i.tags.map((t) => `<span class="tag ${esc(String(t).toLowerCase().replace(/\s+/g, "-"))}">${esc(t)}</span>`).join("")}</div>` : ""}</div></article>`;
      function draw() {
        const q = search.value.trim().toLowerCase();
        const html = cats.map((x, n) => [x, n]).filter(([x]) => active === "all" || String(x.id) === active).map(([x, n]) => {
          const list = items.filter((i) => i.category_id === x.id && (!diet || (i.tags || []).includes(diet)) && (!q || (i.name + " " + i.description + " " + (i.tags || []).join(" ")).toLowerCase().includes(q)));
          return list.length ? `<section class="mcat" id="c${x.id}" style="--acc:${ACC[n % ACC.length]}"><header><h2>${esc(x.name)}</h2>${x.description ? `<p>${esc(x.description)}</p>` : ""}</header><div class="mgrid">${list.map(item).join("")}</div></section>` : "";
        }).join("");
        body.innerHTML = html || `<p class="empty">Nothing matches your search. Try another word or clear the filters.</p>`;
      }
      const setActive = (id) => { active = id; $$(".tab", tabs).forEach((t) => t.classList.toggle("on", t.dataset.c === id)); draw(); };
      tabs.addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (!b) return; setActive(b.dataset.c); b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); });
      chips.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (!b) return; diet = diet === b.dataset.t ? "" : b.dataset.t; $$(".chip", chips).forEach((x) => { const on = x.dataset.t === diet; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); draw(); });
      search.addEventListener("input", draw);
      const h = (c.hash || "").match(/^#c(\d+)$/);
      if (h && cats.some((x) => String(x.id) === h[1])) { setActive(h[1]); } else draw();
    },
  };

  /* reserve */
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function closedDays(hours) {
    const set = new Set(), idx = (w) => DAY_NAMES.findIndex((d) => d.slice(0, 3).toLowerCase() === String(w).slice(0, 3).toLowerCase());
    lines(hours).forEach((l) => {
      const m = l.match(/^([A-Za-z]+)\s*(?:[–—-]|to)?\s*([A-Za-z]+)?\s*:\s*(.*)$/);
      if (!m || !/closed/i.test(m[3])) return;
      const a = idx(m[1]), b = m[2] ? idx(m[2]) : a; if (a < 0 || b < 0) return;
      for (let x = a; ; x = (x + 1) % 7) { set.add(x); if (x === b) break; }
    });
    return set;
  }
  function slotList(hours) {
    const m = String(hours).match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
    const to24 = (h, mi, ap) => (+h % 12) + (/pm/i.test(ap) ? 12 : 0) + (+(mi || 0)) / 60;
    let a = 17, b = 22; if (m) { a = to24(m[1], m[2], m[3]); b = to24(m[4], m[5], m[6]); if (b <= a) b += 24; }
    const out = []; for (let t = a; t <= b - 1 + 1e-9; t += 0.5) { const h = Math.floor(t) % 24, mi = t % 1 ? "30" : "00", h12 = h % 12 || 12; out.push(`${h12}:${mi} ${h >= 12 ? "PM" : "AM"}`); }
    return out.length ? out : ["7:00 PM"];
  }
  function bookingCard(resForm) {
    const bookUrl = /^https:\/\//i.test(String(S.reservation_url || "").trim()) ? String(S.reservation_url).trim() : "";
    if (!bookUrl) return;
    const embed = S.reservation_embed === true || S.reservation_embed === "true";
    resForm.hidden = true; resForm.style.display = "none";
    const card = document.createElement("div"); card.className = "card book"; card.id = "extBook";
    const fallback = `<p class="form-msg" style="margin:10px 6px 4px">Calendar not loading? <a target="_blank" rel="noopener" href="${esc(bookUrl)}">Open the booking page</a> or call ${esc(S.phone)}.</p>`;
    if (embed) {
      let cal = null; try { const u = new URL(bookUrl); if (/(^|\.)cal\.com$/i.test(u.hostname)) cal = u.pathname.replace(/^\/+|\/+$/g, ""); } catch (e) {}
      if (cal) {
        card.innerHTML = '<div id="calEmbed" style="width:100%;min-height:560px;overflow:auto;border-radius:14px;background:#fff"></div>' + fallback;
        (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let dd = C.document; C.Cal = C.Cal || function () { let c = C.Cal; let ar = arguments; if (!c.loaded) { c.ns = {}; c.q = c.q || []; dd.head.appendChild(dd.createElement("script")).src = A; c.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { c.ns[namespace] = c.ns[namespace] || api; p(c.ns[namespace], ar); p(c, ["initNamespace", namespace]); } else p(c, ar); return; } p(c, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
        window.Cal("init", { origin: "https://cal.com" });
        window.Cal("inline", { elementOrSelector: "#calEmbed", calLink: cal, layout: "month_view", config: { layout: "month_view", theme: "light" } });
        window.Cal("ui", { theme: "light", hideEventTypeDetails: true, layout: "month_view" });
      } else {
        const src = bookUrl + (bookUrl.includes("?") ? "&" : "?") + "embed=true&theme=light&layout=month_view";
        card.innerHTML = `<iframe title="Book a table" src="${esc(src)}" loading="lazy" style="width:100%;height:700px;border:0;border-radius:14px;background:#fff"></iframe>` + fallback;
      }
    } else card.innerHTML = `<h2>Book online</h2><p>Pick a day and time on our booking page and you will get an email confirmation right away.</p><a class="btn btn-coral btn-block" target="_blank" rel="noopener" href="${esc(bookUrl)}">Open booking page</a><p class="form-msg" style="margin-top:12px">Prefer to call? ${esc(S.phone)}</p>`;
    resForm.after(card);
  }
  W.reserve = {
    render() {
      const tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
      return `<section class="sec" data-w="reserve"><div class="wrap res-grid">
        <div><form class="card" id="resForm" novalidate><h2>Your details</h2>
          <div class="grid2"><label class="field"><span>Name</span><input name="name" autocomplete="name" required></label><label class="field"><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <label class="field"><span>Email (for your confirmation)</span><input name="email" type="email" autocomplete="email" required></label>
          <div class="grid3"><label class="field"><span>Date</span><input name="res_date" type="date" required></label><label class="field"><span>Time</span><select name="res_time" id="resTime"></select></label><label class="field"><span>Party size</span><select name="guests" id="resGuests"></select></label></div>
          <label class="field"><span>Anything we should know? (optional)</span><textarea name="notes" rows="3" placeholder="Allergies, celebrations, high chair…"></textarea></label>
          <button class="btn btn-coral btn-block" id="resBtn">Request reservation</button><p class="form-msg" id="resMsg" role="status"></p></form></div>
        <aside class="card info" id="visit"><h2>Visit us</h2><dl><dt>Address</dt><dd><a target="_blank" rel="noopener" href="${esc(link(S.maps_link) || "https://maps.google.com/?q=" + encodeURIComponent(S.address))}">${esc(S.address)}</a></dd>
          <dt>Hours</dt><dd>${lines(S.hours).map(esc).join("<br>")}</dd><dt>Call</dt><dd><a href="${tel}">${esc(S.phone)}</a></dd><dt>Email</dt><dd><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></dd>${S.price_range ? `<dt>Price</dt><dd>${esc(S.price_range)}</dd>` : ""}</dl>
          <a class="btn btn-line-dark btn-block" href="${pageUrl("private")}">Parties of 9 or more? Private dining</a></aside></div>
        <div class="wrap map-wrap" data-r><iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(S.name + ", " + S.address)}&z=15&output=embed"></iframe></div></section>`;
    },
    init(root) {
      const f = $("#resForm", root), msg = $("#resMsg", root), closed = closedDays(S.hours), t = new Date();
      f.res_date.min = isoDate(t); f.res_date.value = isoDate(t);
      const slots = slotList(S.hours), def = slots.includes("7:00 PM") ? "7:00 PM" : slots[Math.min(2, slots.length - 1)];
      $("#resTime", root).innerHTML = slots.map((x) => `<option${x === def ? " selected" : ""}>${x}</option>`).join("");
      $("#resGuests", root).innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i === 1 ? " selected" : ""}>${i + 1} ${i ? "guests" : "guest"}</option>`).join("");
      bookingCard(f);
      f.addEventListener("submit", async (e) => {
        e.preventDefault(); msg.className = "form-msg"; msg.textContent = "";
        let bad = false;
        [f.name, f.phone, f.res_date].forEach((el) => { const v = el.value.trim(); const ok = v && (el !== f.phone || v.replace(/\D/g, "").length >= 7); el.classList.toggle("invalid", !ok); if (!ok) bad = true; });
        if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) { f.email.classList.add("invalid"); bad = true; } else f.email.classList.remove("invalid");
        const dow = new Date(f.res_date.value + "T00:00").getDay();
        if (closed.has(dow)) { msg.className = "form-msg err"; msg.textContent = `We're closed on ${DAY_NAMES[dow]}s. Please choose another day.`; return; }
        if (bad) { msg.className = "form-msg err"; msg.textContent = "Please fill in your name, a valid phone number, your email and a date."; return; }
        const data = { site: SITE, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), res_date: f.res_date.value, res_time: f.res_time.value, guests: +f.guests.value, notes: f.notes.value.trim() };
        if (!LIVE) return mailFallback("Reservation request — " + data.name, `Name: ${data.name}\nPhone: ${data.phone}\nDate: ${data.res_date} at ${data.res_time}\nGuests: ${data.guests}\nNotes: ${data.notes}`, msg);
        const btn = $("#resBtn", root); btn.disabled = true; btn.textContent = "Sending…";
        try {
          await post("reservations", data);
          f.reset(); f.res_date.value = isoDate(t); $("#resTime", root).value = def; $("#resGuests", root).value = "2";
          msg.className = "form-msg ok"; msg.textContent = `Thank you, ${data.name.split(" ")[0]}! We received your request and will confirm shortly.`;
        } catch (err) { console.error(err); msg.className = "form-msg err"; msg.textContent = `Sorry, something went wrong. Please call us at ${S.phone}.`; }
        finally { btn.disabled = false; btn.textContent = "Request reservation"; }
      });
    },
  };

  /* private dining & gift cards */
  W.private = {
    render() {
      return `<section class="sec" data-w="private"><div class="wrap">
        <div class="seg" role="tablist" aria-label="Choose"><button class="on" data-tab="private" role="tab" aria-selected="true">Private dining</button><button data-tab="gift" role="tab" aria-selected="false">Gift cards</button></div>
        <div class="two pane" data-pane="private"><div class="copy"><h2>${esc(S.private_title)}</h2><p class="lead">${esc(S.private_text)}</p>${S.private_capacity ? `<p class="cap">${esc(S.private_capacity)}</p>` : ""}<div class="ar wide"><img class="pimg" alt=""></div></div>
          <form class="card" id="privForm" novalidate><h3>Tell us about your event</h3>
            <div class="grid2"><label class="field"><span>Name</span><input name="name" autocomplete="name" required></label><label class="field"><span>Phone</span><input name="phone" type="tel" autocomplete="tel"></label></div>
            <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
            <div class="grid2"><label class="field"><span>Preferred date</span><input name="event_date" id="pDate" type="date"></label><label class="field"><span>Guests</span><input name="guests" type="number" min="1" max="200" placeholder="e.g. 24"></label></div>
            <label class="field"><span>What are you celebrating?</span><textarea name="message" rows="4" placeholder="Birthday, rehearsal dinner, company dinner…"></textarea></label>
            <button class="btn btn-coral btn-block" id="privBtn">Send enquiry</button><p class="form-msg" id="privMsg" role="status"></p></form></div>
        <div class="two pane" data-pane="gift" hidden><div class="copy"><h2>Give a table by the water</h2><p class="lead">${esc(S.gift_text)}</p><div class="ar wide"><img class="gimg" alt=""></div></div>
          <form class="card" id="giftForm" novalidate><h3>Choose an amount</h3><div class="amt" id="amtChips"></div>
            <div class="grid2"><label class="field"><span>Your name</span><input name="name" autocomplete="name" required></label><label class="field"><span>Your phone</span><input name="phone" type="tel" autocomplete="tel"></label></div>
            <label class="field"><span>Your email</span><input name="email" type="email" autocomplete="email" required></label>
            <label class="field"><span>Who is it for?</span><input name="recipient" placeholder="Their name"></label>
            <fieldset class="radios"><legend>How should we deliver it?</legend><label><input type="radio" name="delivery" value="email" checked> Email the card</label><label><input type="radio" name="delivery" value="pickup"> I'll pick it up</label></fieldset>
            <label class="field" id="recipEmailWrap"><span>Recipient's email</span><input name="recipient_email" type="email"></label>
            <label class="field"><span>Card message (optional)</span><textarea name="message" rows="3"></textarea></label>
            <button class="btn btn-coral btn-block" id="giftBtn">Request gift card</button><p class="form-msg" id="giftMsg" role="status"></p>
            <p class="fine">We will confirm and arrange payment with you directly. No payment is taken on this page.</p></form></div></div></section>`;
    },
    init(root, o, c) {
      const p = picPool(); fillImg($(".pimg", root), p[3] || p[0]); fillImg($(".gimg", root), p[2] || p[1]);
      const tabs = $$("[data-tab]", root), panes = $$("[data-pane]", root);
      const show = (k) => { tabs.forEach((t) => { const on = t.dataset.tab === k; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); }); panes.forEach((x) => (x.hidden = x.dataset.pane !== k)); };
      tabs.forEach((t) => (t.onclick = () => { show(t.dataset.tab); history.replaceState(null, "", t.dataset.tab === "gift" ? pageUrl("gift") : pageUrl("private")); document.title = (t.dataset.tab === "gift" ? "Gift cards" : "Private dining") + " — " + S.name; }));
      show(c.route === "gift" || c.hash === "#gift" ? "gift" : "private");
      const t0 = new Date(); $("#pDate", root).min = isoDate(t0);
      const amts = String(S.gift_amounts || "50,100,150,250").split(/[,\s]+/).map(Number).filter((n) => n > 0);
      const gf = $("#giftForm", root); let amount = amts[1] || amts[0] || 100;
      const draw = () => { $("#amtChips", root).innerHTML = amts.map((a) => `<button type="button" class="chip${a === amount ? " on" : ""}" data-a="${a}" aria-pressed="${a === amount}">$${a}</button>`).join("") + `<label class="chip other${amts.includes(amount) ? "" : " on"}">Other <input type="number" min="10" max="2000" step="5" id="amtOther" placeholder="$" value="${amts.includes(amount) ? "" : amount}"></label>`; };
      draw();
      $("#amtChips", root).addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; amount = +b.dataset.a; draw(); });
      $("#amtChips", root).addEventListener("input", (e) => { if (e.target.id === "amtOther") { amount = +e.target.value || 0; $$("#amtChips .chip", root).forEach((x) => x.classList.toggle("on", x.classList.contains("other"))); } });
      $$("input[name=delivery]", gf).forEach((r) => (r.onchange = () => ($("#recipEmailWrap", root).hidden = gf.delivery.value !== "email")));
      const send = async (form, msgEl, btn, row, subject, body) => {
        msgEl.className = "form-msg";
        if (!LIVE) return mailFallback(subject, body, msgEl);
        btn.disabled = true; const old = btn.textContent; btn.textContent = "Sending…";
        try { await post("inquiries", { site: SITE, status: "new", ...row }); form.reset(); msgEl.className = "form-msg ok"; msgEl.textContent = "Thank you! We received your request and will email or call you within one business day."; return true; }
        catch (err) { console.error(err); msgEl.className = "form-msg err"; msgEl.textContent = `Sorry, something went wrong. Please call us at ${S.phone}.`; }
        finally { btn.disabled = false; btn.textContent = old; }
      };
      const valid = (f, msgEl) => {
        let bad = false;
        [f.name, f.email].forEach((el) => { const ok = el === f.email ? /^\S+@\S+\.\S+$/.test(el.value.trim()) : el.value.trim(); el.classList.toggle("invalid", !ok); if (!ok) bad = true; });
        if (bad) { msgEl.className = "form-msg err"; msgEl.textContent = "Please add your name and a valid email."; }
        return !bad;
      };
      const pf = $("#privForm", root);
      pf.addEventListener("submit", (e) => {
        e.preventDefault(); const m = $("#privMsg", root); if (!valid(pf, m)) return;
        const row = { kind: "private", name: pf.name.value.trim(), email: pf.email.value.trim(), phone: pf.phone.value.trim(), event_date: pf.event_date.value || null, guests: +pf.guests.value || null, message: pf.message.value.trim() };
        send(pf, m, $("#privBtn", root), row, "Private dining enquiry — " + row.name, `Name: ${row.name}\nEmail: ${row.email}\nPhone: ${row.phone}\nDate: ${row.event_date || ""}\nGuests: ${row.guests || ""}\n\n${row.message}`);
      });
      gf.addEventListener("submit", (e) => {
        e.preventDefault(); const m = $("#giftMsg", root); if (!valid(gf, m)) return;
        if (!(amount >= 10)) { m.className = "form-msg err"; m.textContent = "Please choose an amount of $10 or more."; return; }
        const how = gf.delivery.value === "email" ? `Email the card to ${gf.recipient_email.value.trim() || "(recipient email missing)"}` : "Pick up at the restaurant";
        const row = { kind: "gift", name: gf.name.value.trim(), email: gf.email.value.trim(), phone: gf.phone.value.trim(), amount, recipient: gf.recipient.value.trim(), message: `${how}.${gf.message.value.trim() ? "\nCard message: " + gf.message.value.trim() : ""}` };
        send(gf, m, $("#giftBtn", root), row, "Gift card request — $" + amount, `Amount: $${amount}\nFrom: ${row.name} (${row.email}, ${row.phone})\nFor: ${row.recipient}\n${row.message}`).then((ok) => ok && (amount = amts[1] || amts[0] || 100, draw()));
      });
    },
  };

  /* ---------------- Page rendering & navigation ---------------- */
  function layoutFor(page) {
    const mine = S.layout && Array.isArray(S.layout[page]) ? S.layout[page] : null;
    return (mine || META.pages[page].def).filter((o) => o && W[o.w] && !o.off);
  }
  const main = () => $("#main");
  let curRoute = null;
  function renderRoute(route, hash) {
    const page = PAGE_OF[route] || route;
    curRoute = route;
    document.body.dataset.page = page;
    const ctx = { page, route, hash };
    const list = layoutFor(page);
    const frag = list.map((o, i) => `<div class="wx" data-i="${i}">${W[o.w].render(o, ctx) || ""}</div>`).join("");
    main().innerHTML = frag;
    $$(".wx", main()).forEach((box, i) => { const o = list[i]; const root = box.firstElementChild; if (root && !root.id && !document.getElementById("w-" + o.w)) root.id = "w-" + o.w; if (root && W[o.w].init) W[o.w].init(root, o, ctx); });
    const first = main().firstElementChild?.firstElementChild;
    document.body.classList.toggle("no-hero", !first || !/hero/.test(first.className));
    $$("#navLinks a:not(.btn)").forEach((a) => { let on = false; try { const u = new URL(a.href, location.href); on = !u.hash && u.origin === location.origin && routeOf(u.pathname) === route; } catch (e) {} a.classList.toggle("active", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
    const t = { home: S.name, menu: "Menu", about: "About us", events: "Events", gallery: "Gallery", reserve: "Reserve a table", private: route === "gift" ? "Gift cards" : "Private dining & gift cards" }[page];
    document.title = page === "home" ? S.name : t + " — " + S.name;
    watch(main());
  }
  async function navigate(href, push = true) {
    const u = new URL(href, location.href), route = routeOf(u.pathname);
    if (!route) { location.href = href; return; }
    if (route === curRoute && u.pathname === location.pathname) {
      if (push && u.hash !== location.hash) history.pushState(null, "", u.pathname + u.search + u.hash);
      const el = u.hash ? $(u.hash.replace(/[^#\w-]/g, "")) : null;
      if (el) el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); else scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
      return;
    }
    const m = main(); m.classList.add("out");
    if (!REDUCED) await sleep(170);
    if (push) history.pushState(null, "", u.pathname + u.search + u.hash);
    renderRoute(route, u.hash);
    m.classList.remove("out");
    scrollTo({ top: 0, behavior: "instant" });
    if (u.hash) setTimeout(() => { const el = $(u.hash.replace(/[^#\w-]/g, "")); el && el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); }, 120);
    sizeTop();
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (u.origin !== location.origin || !routeOf(u.pathname)) return;
    e.preventDefault(); navigate(u.href);
  });
  addEventListener("popstate", () => navigate(location.href, false));

  /* ---------------- "Unsubscribe" link from the emails we send ---------------- */
  async function unsubscribeFromLink() {
    const q = new URLSearchParams(location.search), id = q.get("unsubscribe"), em = q.get("e");
    if (!id || !em) return;
    const bar = document.createElement("div");
    bar.setAttribute("role", "status");
    bar.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;background:#0c3b40;color:#fff;padding:14px 20px;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);max-width:92vw;font:500 15px/1.4 system-ui,sans-serif";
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
  (async () => {
    motionInit();
    DATA = await load(); S = DATA.settings;
    buildChrome(); lightboxInit(); unsubscribeFromLink();
    const route = routeOf(location.pathname) || "home";
    renderRoute(route, location.hash);
    document.body.classList.add("ready");
    if (location.hash) { const el = $(location.hash.replace(/[^#\w-]/g, "")); el && setTimeout(() => el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }), 250); }
  })();
})();
