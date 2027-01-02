/* Ember & Olive — Admin panel app */
(() => {
  const { sb, configured, $, $$, esc, toast, nice, notConfiguredHTML, uploadImage, pageUrl } = window.SolaAdmin;
  const root = $("#root");
  let me = null;           // staff row of the logged-in user
  let session = null;
  /* ---- several websites, one admin panel ---- */
  let SITES = [{ slug: "ember", name: "Ember & Olive", url: "" }];
  let SITE = "ember";
  const LSK = "ember_admin_site";
  const curSite = () => SITES.find((x) => x.slug === SITE) || SITES[0];
  const sel = (table, ...a) => sb.from(table).select(...a).eq("site", SITE);   // read only the current website's rows
  const isManager = () => me && (me.role === "owner" || me.role === "manager");
  const isOwner = () => me && me.role === "owner";
  const money = (p) => (p === null || p === undefined || p === "" ? "—" : "$" + (Number(p) % 1 ? Number(p).toFixed(2) : Number(p)));
  const todayISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const fmtDate = (iso, opts = { weekday: "short", month: "short", day: "numeric" }) => iso ? new Date(iso + "T00:00").toLocaleDateString("en-US", opts) : "";

  const ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    slides: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 15l3-3 2 2 3-3 3 3"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
    layout: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><rect x="3" y="11" width="11" height="9" rx="1.5"/><rect x="16" y="11" width="5" height="9" rx="1.5"/>',
    chef: '<path d="M7 14a4 4 0 11.8-7.9A4 4 0 0116 6a4 4 0 011 8v6H7z"/><path d="M7 17h10"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8s-1-4-4-4a2 2 0 000 4M12 8s1-4 4-4a2 2 0 010 4"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;

  /* What each admin section changes / where it shows on the website (the "?" notes) */
  const HELP = {
    dashboard: "How many people visit this website, from which countries and pages, plus new bookings and shortcuts. Nothing here changes the website.",
    reservations: "Table requests that guests send from the website's booking form. Confirm or decline them here. Confirming can also email the guest.",
    requests: "Private dining and gift card enquiries sent from the Private dining & gifts page. Mark them as contacted or done.",
    menu: "The dishes and prices on the Menu page, and the menu cards on the home page. Tick “sold out” to grey a dish out. Tag a dish “signature” to show it in House favorites.",
    slides: "The big rotating photos at the top of the home page. Each has a headline, a short text and up to two buttons.",
    events: "Shown on the Events page and in the short “What's on” list on the home page. Past events hide by themselves.",
    gallery: "Photos on the Gallery page and in the photo strips on other pages. The first photo is shown largest.",
    crew: "The people in the Chef & team block on the About us page: photo, name, role and a short bio.",
    reviews: "Guest reviews. Reviews that guests write on the website wait here until you approve them. Only approved reviews are shown.",
    layout: "Choose which blocks each page has, their order and how they look. The website changes when you press Save.",
    nav: "The menu at the top of every page, and the Explore links in the footer. Change the words, choose where each one goes, add or remove items.",
    settings: "Text and contact details used all over the website: name, story, opening hours, address, links and booking settings.",
    subscribers: "People who joined from the website footer. Send them news, event invitations and promotions from here.",
    history: "Changes saved on this website, with who made it and when. Quick edits of the same item are shown as one step and steps are kept for 60 days. Undo a single step, or restore the website to how it was before a moment. Each website has its own separate list.",
    team: "Who can log in to this admin panel, and invite links for new team members.",
    account: "Your own name and password.",
  };
  const GROUP_HELP = {
    "Basics": "The name and tagline appear in the header, the footer, the browser tab and search results.",
    "Announcement bar (top of the website)": "A coloured strip above the header on every page. Tick “Show” to display it, untick to hide it.",
    "Our story": "Shown in the story section (About us page, welcome block on the home page).",
    "Contact & hours": "Shown in the footer, the hours & map section, the quick-facts boxes, the booking page and confirmation emails.",
    "Reviews & links": "Rating badges and social links shown in the reviews area and the footer.",
    "Questions & answers": "Fills the “Questions & answers” block.",
    "Menu page intro": "The sentence under the title of the Menu page.",
    "About page numbers": "The three big numbers on the About us page.",
    "Private dining & gift cards": "Texts on the Private dining & gift cards page. Requests arrive in “Party & gift requests”.",
    "Menu & reservations": "How guests book: the built-in form, or a link to an outside booking page (Cal.com, OpenTable…).",
  };
  const WIDGET_HELP = {
    hero: "Appears at the very top of the page. Photos, headlines and buttons are edited in Home slides.",
    pagehero: "The dark title banner at the top of an inner page. Change its words under “Change text & buttons”.",
    marquee: "A moving line of short phrases. Separate the phrases with commas.",
    welcome: "A short welcome with two photos. The story text comes from Restaurant info → Our story.",
    categories: "One card for each menu section. Sections and dishes come from Menu.",
    favorites: "Shows the dishes you tagged “signature” in Menu.",
    events: "The next few events from Events.",
    eventsfull: "Every upcoming event from Events.",
    reviews: "Approved reviews from Guest reviews, plus a “Write a review” button for visitors.",
    team: "People from Chef & team photos.",
    story: "The full story from Restaurant info → Our story, with the highlights list.",
    stats: "Three big numbers from Restaurant info → About page numbers.",
    gallerystrip: "A few photos from Gallery with a button to see them all.",
    gallery: "All photos from Gallery with a full-screen viewer.",
    glance: "Four quick-fact boxes built from the hours, address and phone in Restaurant info.",
    faq: "Questions and answers from Restaurant info → Questions & answers.",
    visit: "Opening hours, address and a map, from Restaurant info.",
    cta: "A coloured banner. Its heading, text and two buttons are edited here, under “Change text & buttons”.",
    textblock: "Your own heading, text and optional button, edited here. Add as many as you like.",
    menu: "The full menu with tabs, search and diet filters, from Menu.",
    reserve: "The booking form. Opening hours come from Restaurant info; bookings arrive in Reservations.",
    private: "The private dining and gift card forms. Texts: Restaurant info → Private dining & gift cards. Requests arrive in Party & gift requests.",
  };
  const FIXED_DESIGN = ["hinoki"];                    // sites with their own fixed design: no page-layout editor, header-menu editor or gift/party forms
  const fixedDesign = () => FIXED_DESIGN.includes(curSite().slug);
  const classic = () => curSite().slug === "ember";   // Ember & Olive: classic one-page design (sections), Saltwater-style sites: pages made of blocks
  const layoutMeta = () => (classic() ? window.EMBER_LAYOUT : window.SW_LAYOUT);
  let CLASSIC_HIDDEN = new Set();                      // Ember sections that are switched off (their links are not offered)
  async function refreshHidden() {
    CLASSIC_HIDDEN = new Set(); if (!classic() || !window.EMBER_LAYOUT || !sb) return;
    try {
      const row = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
      const M = window.EMBER_LAYOUT, mine = row?.data?.layout?.home, list = Array.isArray(mine) ? mine : M.pages.home.def;
      Object.keys(M.widgets).forEach((w) => { if (w !== "hero" && !M.widgets[w].extra && !list.some((o) => o.w === w && !o.off)) CLASSIC_HIDDEN.add(w); });
    } catch (e) {}
  }

  const PAGES = [
    { id: "dashboard", label: "Dashboard", icon: "home" },
    { id: "reservations", label: "Reservations", icon: "cal" },
    { id: "requests", label: "Party & gift requests", icon: "gift" },
    { grp: "Website content" },
    { id: "menu", label: "Menu", icon: "menu" },
    { id: "slides", label: "Home slides", icon: "slides" },
    { id: "events", label: "Events", icon: "star" },
    { id: "gallery", label: "Gallery", icon: "img" },
    { id: "crew", label: "Chef & team photos", icon: "chef" },
    { id: "reviews", label: "Guest reviews", icon: "chat" },
    { grp: "Design", manager: true },
    { id: "layout", label: "Page layout & looks", icon: "layout", manager: true },
    { id: "nav", label: "Header menu", icon: "menu", manager: true },
    { grp: "Restaurant", manager: true },
    { id: "settings", label: "Restaurant info", icon: "cog", manager: true },
    { id: "subscribers", label: "Mailing list & messages", icon: "mail", manager: true },
    { id: "history", label: "Activity & rollback", icon: "clock", manager: true },
    { id: "team", label: "Team & invites", icon: "team", manager: true },
    { grp: "You" },
    { id: "account", label: "My account", icon: "user" },
  ];

  /* ============================ AUTH SCREENS ============================ */
  function authShell(inner) {
    root.innerHTML = `<div class="auth"><div class="auth-card">
      <div class="auth-brand"><div class="mark">Ember</div><div class="sub">&amp; Olive · Admin</div></div>${inner}</div></div>`;
  }

  async function renderLogin(message = "") {
    authShell(`
      <h1>Staff login</h1><p class="hint">Sign in to manage the website.</p>
      <form id="loginF">
        <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="username" /></label>
        <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password" /></label>
        <button class="btn primary block" id="loginB">Log in</button>
        <p class="msg ${message ? "ok" : ""}" id="loginM">${esc(message)}</p>
      </form>
      <div class="auth-links"><a id="forgot">Forgot password?</a><a href="../">← Website</a></div>
      <div id="setupLink"></div>`);
    $("#loginF").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target; const b = $("#loginB"); b.disabled = true; b.textContent = "Logging in…";
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      b.disabled = false; b.textContent = "Log in";
      if (error) { $("#loginM").className = "msg err"; $("#loginM").textContent = nice(error); return; }
      try { localStorage.removeItem(IDLE_KEY); } catch (x) {}      // a fresh login starts a fresh inactivity clock
      boot();
    };
    $("#forgot").onclick = renderForgot;
    const { data } = await sb.rpc("setup_needed");
    if (data === true) $("#setupLink").innerHTML = `<p class="msg ok" style="text-align:center">New installation? <a href="join.html?setup=1">Create the owner account →</a></p>`;
  }

  function renderForgot() {
    authShell(`
      <h1>Reset your password</h1><p class="hint">We'll email you a link to choose a new password.</p>
      <form id="fF"><label class="field"><span>Email</span><input name="email" type="email" required /></label>
      <button class="btn primary block" id="fB">Send reset link</button><p class="msg" id="fM"></p></form>
      <div class="auth-links"><a id="back">← Back to login</a></div>`);
    $("#back").onclick = () => renderLogin();
    $("#fF").onsubmit = async (e) => {
      e.preventDefault(); $("#fB").disabled = true;
      const { error } = await sb.auth.resetPasswordForEmail(e.target.email.value.trim(), { redirectTo: pageUrl("reset.html") });
      $("#fB").disabled = false;
      $("#fM").className = "msg " + (error ? "err" : "ok");
      $("#fM").textContent = error ? nice(error) : "If that email has an account, a reset link is on its way. Check your inbox (and spam).";
    };
  }

  function renderNoAccess() {
    authShell(`
      <h1>No access yet</h1>
      <p class="hint">You're signed in as <b>${esc(session.user.email)}</b>, but this account isn't on the Ember & Olive team.<br><br>Ask the owner or a manager to send you an <b>invite link</b>, then open it while signed in.</p>
      <div id="claim"></div>
      <button class="btn block" id="out">Log out</button>`);
    $("#out").onclick = logout;
    sb.rpc("setup_needed").then(({ data }) => {
      if (data === true) $("#claim").innerHTML = `<a class="btn primary block" href="join.html?setup=1" style="margin-bottom:10px">Finish first-time setup (become Owner)</a>`;
    });
  }

  async function logout(message = "You have been logged out.") {
    stopIdle();
    await sb.auth.signOut(); me = null; session = null; location.hash = ""; renderLogin(typeof message === "string" ? message : "You have been logged out.");
  }

  /* ============================ AUTO LOGOUT AFTER INACTIVITY ============================ */
  const IDLE_MS = Math.max(0.05, Number((window.SOLA_CONFIG || {}).IDLE_MINUTES) || 30) * 60000;   // 30 minutes
  const IDLE_KEY = "ember_admin_last_active";
  let idleTimer = null, idleOn = false, lastTouch = 0;
  const readLast = () => { try { return Number(localStorage.getItem(IDLE_KEY)) || 0; } catch (e) { return 0; } };
  const writeLast = (t) => { try { localStorage.setItem(IDLE_KEY, String(t)); } catch (e) {} };
  function touch(force) {
    const now = Date.now();
    if (!force && now - lastTouch < 1000) return;       // at most once a second
    lastTouch = now; writeLast(now);
    const w = $("#idleWarn"); if (w) w.remove();
  }
  const ACTIVITY = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click", "wheel"];
  function startIdle() {
    if (idleOn) return; idleOn = true; touch(true);
    ACTIVITY.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true, capture: true }));
    idleTimer = setInterval(idleCheck, Math.min(15000, Math.max(250, IDLE_MS / 8)));
  }
  function stopIdle() {
    idleOn = false; clearInterval(idleTimer); idleTimer = null;
    ACTIVITY.forEach((ev) => window.removeEventListener(ev, onActivity, { capture: true }));
    try { localStorage.removeItem(IDLE_KEY); } catch (e) {}
    const w = $("#idleWarn"); if (w) w.remove();
  }
  const onActivity = () => touch(false);
  async function idleCheck() {
    if (!me) return;
    const idle = Date.now() - readLast();              // shared by all open tabs of the admin panel
    if (idle >= IDLE_MS) { await logout("You were logged out because there was no activity for " + Math.round(IDLE_MS / 60000) + " minutes."); return; }
    const left = IDLE_MS - idle, warnAt = Math.min(120000, IDLE_MS / 4);
    let w = $("#idleWarn");
    if (left <= warnAt) {
      if (!w) { w = document.createElement("div"); w.id = "idleWarn"; w.setAttribute("role", "alert"); document.body.appendChild(w); w.onclick = () => touch(true); }
      const sec = Math.max(1, Math.ceil(left / 1000));
      w.innerHTML = `<b>Still there?</b> You will be logged out in ${sec >= 60 ? Math.ceil(sec / 60) + " min" : sec + " s"} because of inactivity. <button class="btn sm" type="button">Stay logged in</button>`;
    } else if (w) w.remove();
  }

  /* ============================ TWO-STEP LOGIN (2FA) ============================ */
  function renderMfa() {
    authShell(`
      <h1>Two-step login</h1><p class="hint">Open your authenticator app (Google Authenticator, Microsoft Authenticator, Authy…) and enter the 6-digit code for this account.</p>
      <form id="mfaF"><label class="field"><span>6-digit code</span><input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" maxlength="8" required autofocus /></label>
      <button class="btn primary block" id="mfaB">Verify</button><p class="msg" id="mfaM"></p></form>
      <div class="auth-links"><a id="mfaOut">← Log out</a></div>`);
    $("#mfaOut").onclick = () => logout();
    $("#mfaF").onsubmit = async (e) => {
      e.preventDefault(); const b = $("#mfaB"), m = $("#mfaM"); b.disabled = true; b.textContent = "Checking…";
      try {
        const f = await sb.auth.mfa.listFactors(); if (f.error) throw f.error;
        const factor = (f.data.totp || [])[0]; if (!factor) throw new Error("No authenticator is set up for this account.");
        const ch = await sb.auth.mfa.challenge({ factorId: factor.id }); if (ch.error) throw ch.error;
        const vr = await sb.auth.mfa.verify({ factorId: factor.id, challengeId: ch.data.id, code: e.target.code.value.replace(/\s/g, "") });
        if (vr.error) throw vr.error;
        boot();
      } catch (err) {
        m.className = "msg err"; m.textContent = /invalid|expired/i.test(err.message || "") ? "That code is not right or has expired. Wait for the next code and try again." : nice(err);
        b.disabled = false; b.textContent = "Verify"; e.target.code.select();
      }
    };
  }

  /* ============================ APP SHELL ============================ */
  function renderShell() {
    root.innerHTML = `
      <div class="mobile-bar"><span class="mark">${esc(curSite().name)}</span><button id="navT">Menu</button></div>
      <div class="app" id="app">
        <aside class="side">
          <div class="brand"><div class="mark">${esc(curSite().name)}</div><div class="sub">Admin panel</div>
            <div class="siteSw"><select id="siteSel" aria-label="Website">${SITES.map((x) => `<option value="${esc(x.slug)}" ${x.slug === SITE ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
            ${isOwner() ? `<div class="siteBtns"><button class="btn sm" id="siteAdd">+ Add website</button><button class="btn sm" id="siteEdit">Edit</button></div>` : ""}</div></div>
          <nav id="nav">${PAGES.filter((p) => (!p.manager || isManager()) && !(fixedDesign() && (p.grp === "Design" || ["layout", "nav", "requests"].includes(p.id)))).map((p) => p.grp
            ? `<div class="grp">${p.grp}</div>`
            : `<a data-p="${p.id}" href="#/${p.id}" title="${esc((HELP[p.id] || "").split(". ")[0])}">${svg(p.icon)}<span>${p.label}</span>${p.id === "reservations" ? '<span class="badge" id="newBadge" hidden></span>' : p.id === "requests" ? '<span class="badge" id="reqBadge" hidden></span>' : p.id === "reviews" ? '<span class="badge" id="revBadge" hidden></span>' : ""}</a>`).join("")}</nav>
          <div class="me">
            <b>${esc(me.full_name || me.email)}</b><span class="role ${me.role}">${me.role}</span>
            <div class="row">${curSite().url ? `<a class="btn sm" id="viewSite" href="${esc(curSite().url)}" target="_blank" rel="noopener">View site ↗</a>` : isOwner() ? `<button class="btn sm" id="viewSite" title="Add this website's address first">Set site address</button>` : ""}<button class="btn sm" id="logout">Log out</button></div>
          </div>
        </aside>
        <main class="main" id="view"></main>
      </div>`;
    $("#logout").onclick = logout;
    $("#siteSel").onchange = async (e) => { SITE = e.target.value; try { localStorage.setItem(LSK, SITE); } catch (x) {} await refreshHidden(); renderShell(); route(); };
    if ($("#siteAdd")) { $("#siteAdd").onclick = () => siteForm(); $("#siteEdit").onclick = () => siteForm(curSite()); }
    if ($("#viewSite") && $("#viewSite").tagName === "BUTTON") $("#viewSite").onclick = () => siteForm(curSite());
    $("#navT").onclick = () => $("#app").classList.toggle("nav-open");
    $("#nav").addEventListener("click", () => $("#app").classList.remove("nav-open"));
    $("#app").addEventListener("click", (e) => { if (e.target.id === "app") $("#app").classList.remove("nav-open"); });
    refreshBadge();
  }

  function siteForm(existing) {
    openForm({
      title: existing ? "Edit website" : "Add a website",
      fields: [
        ...(existing ? [] : [{ k: "slug", label: "Short id (letters, numbers, dashes — cannot be changed later)", required: true, placeholder: "e.g. saffron" }]),
        { k: "name", label: "Website name", required: true, placeholder: "e.g. Saffron & Sage" },
        { k: "url", label: "Website address (for the “View site” button)", placeholder: "https://yourname.github.io/repository/" },
      ],
      values: existing || {},
      saveLabel: existing ? "Save" : "Add website",
      onSave: async (d) => {
        if (existing) { await q(sb.from("sites").update({ name: d.name, url: d.url }).eq("slug", existing.slug)); }
        else {
          if (!/^[a-z0-9-]{2,40}$/.test(d.slug)) throw new Error("The short id must be 2–40 characters: small letters, numbers and dashes only.");
          if (SITES.some((x) => x.slug === d.slug)) throw new Error("A website with this id already exists.");
          await q(sb.from("sites").insert({ slug: d.slug, name: d.name, url: d.url }));
          await q(sb.from("settings").insert({ site: d.slug, data: { name: d.name, short_name: d.name } }));
          SITE = d.slug; try { localStorage.setItem(LSK, SITE); } catch (x) {}
        }
        await loadSites(); renderShell(); route(); toast(existing ? "Saved" : "Website added — now fill in its info, menu and photos");
      },
    });
  }

  async function loadSites() {
    const { data, error } = await sb.from("sites").select("*").order("created_at");
    if (!error && data && data.length) SITES = data;
    let saved = ""; try { saved = localStorage.getItem(LSK) || ""; } catch (x) {}
    SITE = SITES.some((x) => x.slug === saved) ? saved : (SITES.some((x) => x.slug === SITE) ? SITE : SITES[0].slug);
  }

  async function refreshBadge() {
    const { count } = await sel("reservations", "id", { count: "exact", head: true }).eq("status", "new");
    const b = $("#newBadge"); if (!b) return;
    b.hidden = !count; b.textContent = count || "";
    // new website features (their tables may not exist yet on older databases)
    for (const [tbl, col, val, id] of [["inquiries", "status", "new", "reqBadge"], ["reviews", "approved", false, "revBadge"]]) {
      try {
        const r = await sel(tbl, "id", { count: "exact", head: true }).eq(col, val);
        const el = $("#" + id); if (el && !r.error) { el.hidden = !r.count; el.textContent = r.count || ""; }
      } catch (e) {}
    }
  }

  function route() {
    if (!me) return;
    let id = (location.hash.match(/^#\/(\w+)/) || [])[1] || "dashboard";
    const page = PAGES.find((p) => p.id === id);
    if (!page || (page.manager && !isManager())) id = "dashboard";
    $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.p === id));
    PAGE_ID = id;
    const v = $("#view"); v.onclick = null; v.innerHTML = '<div class="spinner"></div>';
    VIEWS[id](v).then(() => openPending(id, v)).catch((err) => { console.error(err); v.innerHTML = `<div class="card"><b>Could not load this page.</b><p class="msg err">${esc(nice(err))}</p></div>`; });
    scrollTo(0, 0);
  }

  /* "Activity & rollback": clicking a change opens the page and the very pop-up where that change was made */
  let PENDING = null;
  function openPending(id, v) {
    const p = PENDING; if (!p || p.page !== id) return; PENDING = null;
    setTimeout(() => {
      let btn = null;
      if (p.focus) { const el = v.querySelector(p.focus); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 2200); } return; }
      if (p.group != null) btn = v.querySelector(`[data-g="${p.group}"]`);
      else if (p.label) {
        const want = p.label.toLowerCase();
        btn = [...v.querySelectorAll(p.sel === "dish" ? '[data-iact="edit"]' : p.sel === "cat" ? '[data-cact="edit"]' : '[data-act="edit"]')]
          .find((b) => (p.sel === "cat" ? (b.closest(".card-head, .cat-head, .row-item, .row-main")?.textContent || b.parentElement?.parentElement?.textContent || "") : (b.closest(".row-item")?.textContent || "")).toLowerCase().includes(want)) || null;
      }
      if (btn) { btn.closest(".row-item, .card")?.scrollIntoView({ block: "center" }); btn.click(); }
      else if (p.label || p.group != null) toast("That item was changed or removed, so it cannot be opened. It is on this page.");
    }, 120);
  }
  let PAGE_ID = "dashboard";
  const tip = (txt) => `<span class="help" tabindex="0" role="note" aria-label="${esc(txt)}" data-tip="${esc(txt)}">?</span>`;
  const top = (title, sub = "", acts = "") => `<div class="topbar"><div><h1>${title}${HELP[PAGE_ID] ? tip(HELP[PAGE_ID]) : ""}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="acts">${acts}</div></div>`;
  async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }

  /* ============================ MODAL FORM ============================ */
  /* "Button goes to": pick one of the website's pages, or type any web address */
  const LINKS_LAGOON = [["#reserve", "Reserve a table"], ["#menu", "Menu"], ["#about", "About us"], ["#events", "Events"], ["#gallery", "Gallery"], ["#private", "Private dining"], ["#gift", "Gift cards"], ["#visit", "Hours & location"], ["#home", "Home"]];
  const LINKS_CLASSIC = [["#reserve", "Reserve a table (booking form)"], ["#menu", "Menu"], ["#about", "Our story"], ["#glance", "Quick facts (hours & booking boxes)"], ["#experience", "The experience"], ["#signatures", "Chef's favorites"], ["#wine", "The bar (photo banner)"], ["#events", "Events"], ["#gallery", "Gallery (photos)"], ["#reviews", "Guest reviews"], ["#faq", "Questions & answers"], ["#visit", "Visit us (hours & map)"], ["#home", "Top of the page"]];
  const linkList = () => (classic() ? LINKS_CLASSIC.filter(([k]) => !CLASSIC_HIDDEN.has(k.slice(1))) : LINKS_LAGOON);
  let LINK_EXTRA = [];   // extra "a block on a page" choices (header menu editor only)
  const linkPick = (name, value) => {
    const v = String(value ?? ""), hid = classic() ? LINKS_CLASSIC.find(([k]) => k === v && CLASSIC_HIDDEN.has(k.slice(1))) : null;   // a saved link to a section that is switched off now
    const all = [...linkList(), ...(hid ? [[hid[0], hid[1] + " (section is hidden)"]] : []), ...LINK_EXTRA.map((g) => g.items).flat()], known = all.some(([k]) => k === v) || v === "";
    const opt = ([k, l]) => `<option value="${esc(k)}" ${v === k ? "selected" : ""}>${esc(l)}</option>`;
    return `<div class="linkpick" data-lp><select data-lps aria-label="Goes to">${[...linkList(), ...(hid ? [[hid[0], hid[1] + " (section is hidden)"]] : [])].map(opt).join("")}${LINK_EXTRA.map((g) => `<optgroup label="${esc(g.label)}">${g.items.map(opt).join("")}</optgroup>`).join("")}<option value="" ${v === "" ? "selected" : ""}>No link</option><option value="__other" ${known ? "" : "selected"}>Other web address…</option></select>
      <input name="${esc(name)}" data-lpi value="${esc(v)}" placeholder="https://…" ${known ? "hidden" : ""} /></div>`;
  };
  const wireLinks = (root) => $$("[data-lp]", root).forEach((box) => {
    const sl = $("[data-lps]", box), inp = $("[data-lpi]", box);
    sl.addEventListener("change", () => { if (sl.value === "__other") { inp.hidden = false; inp.value = ""; inp.focus(); } else { inp.hidden = true; inp.value = sl.value; inp.dispatchEvent(new Event("input", { bubbles: true })); } });
  });
  function openForm({ title, fields, values = {}, saveLabel = "Save", onSave }) {
    const bg = document.createElement("div"); bg.className = "modal-bg";
    const input = (f) => {
      const v = values[f.k] ?? f.def ?? "";
      const req = f.required ? "required" : "";
      switch (f.type) {
        case "textarea": return `<label class="field"><span>${f.label}</span><textarea name="${f.k}" rows="${f.rows || 4}" ${req}>${esc(v)}</textarea>${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
        case "checkbox": return `<label class="check"><input type="checkbox" name="${f.k}" ${v === true || (v === "" && f.def !== false) ? "checked" : ""} /> ${f.label}</label>`;
        case "select": return `<label class="field"><span>${f.label}</span><select name="${f.k}" ${req}>${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
        case "image": return `<div class="field"><span>${f.label}</span><div class="img-field">
            <img class="img-prev" data-prev="${f.k}" src="${esc(v)}" alt="" onerror="this.removeAttribute('src')" />
            <div class="img-ctrl"><span class="btn upload-btn">⬆ Upload photo<input type="file" accept="image/*" data-up="${f.k}" /></span>
            <input name="${f.k}" value="${esc(v)}" placeholder="…or paste an image link (https://…)" /><small data-st="${f.k}">${f.hint || "JPG/PNG. Big photos are resized automatically."}</small></div></div></div>`;
        case "link": return `<div class="field"><span>${f.label}</span>${linkPick(f.k, v)}${f.hint ? `<small>${f.hint}</small>` : ""}</div>`;
        case "tags": return `<label class="field"><span>${f.label}</span><input name="${f.k}" value="${esc((v || []).join(", "))}" placeholder="${f.placeholder || ""}" />${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
        default: return `<label class="field"><span>${f.label}</span><input name="${f.k}" type="${f.type || "text"}" value="${esc(v)}" ${f.step ? `step="${f.step}"` : ""} placeholder="${esc(f.placeholder || "")}" ${req} />${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
      }
    };
    // pair "half" fields into rows
    let html = "", buf = [];
    fields.forEach((f) => { if (f.half) { buf.push(input(f)); if (buf.length === 2) { html += `<div class="grid2">${buf.join("")}</div>`; buf = []; } } else { if (buf.length) { html += `<div class="grid2">${buf.join("")}</div>`; buf = []; } html += input(f); } });
    if (buf.length) html += `<div class="grid2">${buf.join("")}</div>`;

    bg.innerHTML = `<form class="modal" novalidate><header><h2>${esc(title)}</h2><button type="button" class="x" aria-label="Close">×</button></header>
      <div class="body">${html}<p class="msg err" data-msg></p></div>
      <footer><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary" data-save>${saveLabel}</button></footer></form>`;
    document.body.appendChild(bg);
    const form = $("form", bg);
    const close = () => { bg.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    $(".x", bg).onclick = close; $("[data-cancel]", bg).onclick = close;
    bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
    setTimeout(() => { const first = $("input:not([type=file]):not([type=checkbox]), textarea, select", form); first && first.focus(); }, 50);

    wireLinks(bg);
    $$("[data-up]", bg).forEach((inp) => inp.onchange = async () => {
      const k = inp.dataset.up, file = inp.files[0]; if (!file) return;
      const st = $(`[data-st="${k}"]`, bg); st.textContent = "Uploading…"; $("[data-save]", bg).disabled = true;
      try { const url = await uploadImage(file, k === "image_url" ? "photos" : k); form[k].value = url; $(`[data-prev="${k}"]`, bg).src = url; st.textContent = "Uploaded ✓"; }
      catch (err) { st.textContent = nice(err); st.style.color = "var(--bad)"; }
      finally { $("[data-save]", bg).disabled = false; inp.value = ""; }
    });
    $$("input[name]", bg).forEach((i) => { const p = $(`[data-prev="${i.name}"]`, bg); if (p) i.addEventListener("change", () => (p.src = i.value)); });

    form.onsubmit = async (e) => {
      e.preventDefault();
      const out = {};
      for (const f of fields) {
        const el = form[f.k]; if (!el) continue;
        if (f.type === "checkbox") out[f.k] = el.checked;
        else if (f.type === "number") out[f.k] = el.value === "" ? null : Number(el.value);
        else if (f.type === "tags") out[f.k] = el.value.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
        else if (f.type === "date") out[f.k] = el.value || null;
        else if (f.type === "select" && f.numeric) out[f.k] = Number(el.value);
        else out[f.k] = el.value.trim();
        if (f.required && (out[f.k] === "" || out[f.k] === null)) { $("[data-msg]", bg).textContent = `Please fill in “${f.label}”.`; el.focus(); return; }
      }
      const b = $("[data-save]", bg); b.disabled = true; b.textContent = "Saving…";
      try { await onSave(out); close(); }
      catch (err) { console.error(err); $("[data-msg]", bg).textContent = nice(err); b.disabled = false; b.textContent = saveLabel; }
    };
  }

  function confirmBox(text, yes = "Delete") {
    return new Promise((res) => {
      const bg = document.createElement("div"); bg.className = "modal-bg";
      bg.innerHTML = `<div class="modal" style="width:min(420px,100%)"><div class="body"><p style="margin:0;font-weight:600">${esc(text)}</p></div>
        <footer><button class="btn" data-n>Cancel</button><button class="btn primary" data-y>${esc(yes)}</button></footer></div>`;
      document.body.appendChild(bg);
      const done = (v) => { bg.remove(); res(v); };
      $("[data-n]", bg).onclick = () => done(false); $("[data-y]", bg).onclick = () => done(true);
      bg.addEventListener("mousedown", (e) => { if (e.target === bg) done(false); });
      $("[data-y]", bg).focus();
    });
  }

  /* Move a row up/down by renumbering sort for the whole list */
  async function move(table, list, idx, dir) {
    const j = idx + dir; if (j < 0 || j >= list.length) return;
    const arr = list.slice(); [arr[idx], arr[j]] = [arr[j], arr[idx]];
    const changes = arr.map((r, i) => ({ id: r.id, sort: i + 1 })).filter((c, i) => arr[i].sort !== c.sort);
    await Promise.all(changes.map((c) => q(sb.from(table).update({ sort: c.sort }).eq("id", c.id))));
  }

  const rowActs = (i, n, extra = "") => `${extra}
    <button class="btn icon sm" data-act="up" data-i="${i}" title="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
    <button class="btn icon sm" data-act="down" data-i="${i}" title="Move down" ${i === n - 1 ? "disabled" : ""}>↓</button>
    <button class="btn sm" data-act="edit" data-i="${i}">Edit</button>
    <button class="btn sm danger" data-act="del" data-i="${i}">Delete</button>`;

  /* ============================ VIEWS ============================ */
  const VIEWS = {};

  /* ---------- Dashboard ---------- */
  let dashDays = 30;
  const nf = (n) => Number(n || 0).toLocaleString("en-US");
  const regionName = (() => { try { const d = new Intl.DisplayNames(["en"], { type: "region" }); return (c) => { try { return d.of(c) || c; } catch (e) { return c; } }; } catch (e) { return (c) => c; } })();
  const flag = (c) => /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((x) => 127397 + x.charCodeAt(0))) : "🌐";
  const srcName = (h) => {
    if (!h) return "Direct / unknown";
    const m = [[/google\./, "Google"], [/instagram\./, "Instagram"], [/facebook\.|fb\.com|fb\.me/, "Facebook"], [/^t\.co$|twitter\.|x\.com/, "X / Twitter"], [/tiktok\./, "TikTok"], [/tripadvisor\./, "TripAdvisor"], [/bing\./, "Bing"], [/yandex\./, "Yandex"], [/duckduckgo\./, "DuckDuckGo"], [/youtube\.|youtu\.be/, "YouTube"], [/telegram\.|t\.me/, "Telegram"], [/whatsapp\./, "WhatsApp"], [/linkedin\.|lnkd\.in/, "LinkedIn"]].find(([re]) => re.test(h));
    return m ? m[1] : h;
  };
  const pageName = (p) => { const s = String(p || "/").replace(/^\/+|\/+$/g, ""); if (!s) return "Home page"; const t = s.split("/").pop().replace(/\.html$/, "").replace(/-/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };
  const delta = (cur, prev) => {
    if (!prev && !cur) return `<span class="dl flat">no visits yet</span>`;
    if (!prev) return `<span class="dl up">new</span>`;
    const p = Math.round(((cur - prev) / prev) * 100);
    return `<span class="dl ${p > 0 ? "up" : p < 0 ? "down" : "flat"}">${p > 0 ? "▲" : p < 0 ? "▼" : "•"} ${Math.abs(p)}% vs. previous ${dashDays} days</span>`;
  };
  const bars = (rows, label, val, fmt = (x) => x) => {
    const max = Math.max(1, ...rows.map(val));
    return rows.length ? `<div class="bars">${rows.map((r) => `<div class="bar"><div class="bl">${label(r)}</div><div class="bt"><i style="width:${Math.max(3, Math.round((val(r) / max) * 100))}%"></i></div><div class="bn">${fmt(val(r))}</div></div>`).join("")}</div>` : `<div class="empty small">No data yet.</div>`;
  };
  const chartW = () => (innerWidth < 700 ? 330 : 640);   // real pixels on phones, so the numbers stay readable
  function areaChart(daily) {
    const W = chartW(), H = 200, P = { l: 34, r: 10, t: 14, b: 26 };
    const n = daily.length, max = Math.max(3, ...daily.map((d) => d.visitors));
    const nice = max <= 5 ? max : Math.ceil(max / 5) * 5;
    const x = (i) => P.l + (n === 1 ? (W - P.l - P.r) / 2 : (i / (n - 1)) * (W - P.l - P.r));
    const y = (v) => P.t + (1 - v / nice) * (H - P.t - P.b);
    const pts = daily.map((d, i) => [x(i), y(d.visitors)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = `${line} L${pts[n - 1][0].toFixed(1)} ${H - P.b} L${pts[0][0].toFixed(1)} ${H - P.b} Z`;
    const grid = [0, 0.5, 1].map((f) => { const v = Math.round(nice * f), yy = y(nice * f); return `<line x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}" class="g"/><text x="${P.l - 6}" y="${yy + 4}" text-anchor="end">${v}</text>`; }).join("");
    const lbl = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${fmtDate(daily[i].d, { month: "short", day: "numeric" })}</text>`).join("");
    return `<div class="chart" id="dchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitors per day">${grid}${lbl}
      <defs><linearGradient id="dg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7a2a3e" stop-opacity=".28"/><stop offset="1" stop-color="#7a2a3e" stop-opacity="0"/></linearGradient></defs>
      <path d="${area}" fill="url(#dg)"/><path d="${line}" class="ln"/><g id="dhov" hidden><line class="hl" y1="${P.t}" y2="${H - P.b}"/><circle r="4.5" class="hd"/></g></svg>
      <div class="tip" id="dtip" hidden></div></div>`;
  }
  function wireChart(daily) {
    const box = $("#dchart"); if (!box || !daily.length) return;
    const svg = box.querySelector("svg"), hov = $("#dhov"), tip = $("#dtip"), W = chartW(), Pl = 34, Pr = 10, n = daily.length;
    const max = Math.max(3, ...daily.map((d) => d.visitors)), nice = max <= 5 ? max : Math.ceil(max / 5) * 5, H = 200, Pt = 14, Pb = 26;
    const on = (e) => {
      const r = svg.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(n === 1 ? 0 : ((px - Pl) / (W - Pl - Pr)) * (n - 1)))); const d = daily[i];
      const cx = Pl + (n === 1 ? (W - Pl - Pr) / 2 : (i / (n - 1)) * (W - Pl - Pr)), cy = Pt + (1 - d.visitors / nice) * (H - Pt - Pb);
      hov.hidden = false; hov.querySelector("line").setAttribute("x1", cx); hov.querySelector("line").setAttribute("x2", cx); hov.querySelector("circle").setAttribute("cx", cx); hov.querySelector("circle").setAttribute("cy", cy);
      tip.hidden = false; tip.innerHTML = `<b>${fmtDate(d.d, { weekday: "short", month: "short", day: "numeric" })}</b><br>${nf(d.visitors)} visitor${d.visitors === 1 ? "" : "s"} · ${nf(d.views)} page view${d.views === 1 ? "" : "s"}`;
      tip.style.left = Math.min(Math.max((cx / W) * r.width, 70), r.width - 70) + "px";
    };
    box.addEventListener("pointermove", on); box.addEventListener("pointerdown", on);
    box.addEventListener("pointerleave", () => { hov.hidden = true; tip.hidden = true; });
  }

  VIEWS.dashboard = async (v) => {
    const t = todayISO(), tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; } })();
    const [newRes, upcoming, items, subs, stats] = await Promise.all([
      sel("reservations", "id", { count: "exact", head: true }).eq("status", "new"),
      q(sel("reservations", "*").gte("res_date", t).in("status", ["new", "confirmed"]).order("res_date").order("res_time").limit(8)),
      sel("menu_items", "id", { count: "exact", head: true }),
      isManager() ? sel("subscribers", "id", { count: "exact", head: true }) : Promise.resolve({ count: null }),
      sb.rpc("dash_stats", { p_site: SITE, p_days: dashDays, p_tz: tz }).then((r) => r, (e) => ({ error: e })),
    ]);
    const todayList = upcoming.filter((r) => r.res_date === t);
    const guestsToday = todayList.reduce((s, r) => s + r.guests, 0);
    const hello = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";
    const S = stats && !stats.error ? stats.data : null;
    let visits;
    if (!S) {
      visits = `<div class="card"><h2>Website visitors</h2><div class="empty">The visitor statistics could not be loaded${stats && stats.error ? ": " + esc(stats.error.message || "") : ""}. Please refresh the page.</div></div>`;
    } else {
      const retPct = S.visitors ? Math.round((S.returning / S.visitors) * 100) : 0;
      const totalDev = S.devices.reduce((s, d) => s + d.visitors, 0) || 1;
      const devCol = { mobile: "#7a2a3e", desktop: "#c19a5b", tablet: "#2f7a3a" };
      const devNice = { mobile: "Phone", desktop: "Computer", tablet: "Tablet" };
      const maxH = Math.max(1, ...S.hours.map((h) => h.views));
      const knownC = S.countries.filter((c) => c.c);
      const unk = S.countries.find((c) => !c.c);
      visits = `
      <div class="card dash-head"><div class="dh-l"><h2>Website visitors <span class="live"><i></i>${nf(S.live)} on the site now</span></h2><div class="sub">${esc(curSite().name)} · counted without cookies, no personal data stored</div></div>
        <div class="dh-r"><button type="button" class="btn sm" id="dRefresh" title="Load the newest numbers">↻ Refresh</button><span class="upd">Updated ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span></div>
        <div class="seg" id="dRange" role="group" aria-label="Period">${[7, 30, 90].map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === dashDays}">${d} days</button>`).join("")}</div></div>
      <div class="kpis vis">
        <div class="kpi"><div class="n">${nf(S.visitors)}</div><div class="l">Visitors</div>${delta(S.visitors, S.prev_visitors)}</div>
        <div class="kpi"><div class="n">${nf(S.views)}</div><div class="l">Pages viewed</div>${delta(S.views, S.prev_views)}</div>
        <div class="kpi"><div class="n">${nf(S.today)}</div><div class="l">Visitors today</div><span class="dl flat">${S.visitors ? "≈ " + nf(Math.round(S.visitors / S.days)) + " a day on average" : "&nbsp;"}</span></div>
        <div class="kpi"><div class="n">${retPct}%</div><div class="l">Came back again</div><span class="dl flat">${nf(S.returning)} of ${nf(S.visitors)} had visited before</span></div>
      </div>
      <div class="card"><h2>Visitors per day</h2>${S.views ? areaChart(S.daily) : `<div class="empty">No visits counted yet. Visits appear here a few seconds after someone opens your website (your own visits while you are logged in to this admin are not counted).</div>`}</div>
      <div class="grid2 dgrid">
        <div class="card"><h2>Where visitors come from</h2>${knownC.length || unk ? bars(knownC, (c) => `<span class="fl">${flag(c.c)}</span> ${esc(regionName(c.c))}`, (c) => c.visitors) : `<div class="empty small">No data yet.</div>`}${unk && knownC.length ? `<div class="note">${nf(unk.visitors)} visitor${unk.visitors === 1 ? "" : "s"} with unknown country</div>` : ""}${unk && !knownC.length ? `<div class="note">Country is not known yet for ${nf(unk.visitors)} visitor${unk.visitors === 1 ? "" : "s"}.</div>` : ""}</div>
        <div class="card"><h2>How they found you</h2>${bars(S.sources, (s) => esc(srcName(s.s)), (s) => s.visitors)}</div>
        <div class="card"><h2>Most viewed pages</h2>${bars(S.pages, (p) => esc(pageName(p.p)), (p) => p.views)}</div>
        <div class="card"><h2>Phone or computer</h2>${S.devices.length ? `<div class="stack">${S.devices.map((d) => `<i style="width:${(d.visitors / totalDev) * 100}%;background:${devCol[d.d] || "#999"}"></i>`).join("")}</div>
          <div class="legend">${S.devices.map((d) => `<span><b style="background:${devCol[d.d] || "#999"}"></b>${devNice[d.d] || d.d} <em>${Math.round((d.visitors / totalDev) * 100)}%</em></span>`).join("")}</div>` : `<div class="empty small">No data yet.</div>`}
          <h3 class="mini">Busiest hours</h3><div class="hours" title="Page views by hour of the day">${S.hours.map((h) => `<i style="height:${Math.max(4, Math.round((h.views / maxH) * 100))}%" title="${String(h.h).padStart(2, "0")}:00 · ${h.views} views"></i>`).join("")}</div>
          <div class="hl2"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div></div>
      </div>`;
    }
    v.innerHTML = top(`${hello}${me.full_name ? ", " + esc(me.full_name.split(" ")[0]) : ""}`, fmtDate(t, { weekday: "long", month: "long", day: "numeric" }),
      `<a class="btn" href="../" target="_blank">View website ↗</a>`) + visits + `
      <div class="kpis biz">
        <div class="kpi"><div class="n">${newRes.count ?? 0}</div><div class="l">New reservation requests</div></div>
        <div class="kpi"><div class="n">${todayList.length}</div><div class="l">Bookings today · ${guestsToday} guests</div></div>
        <div class="kpi"><div class="n">${items.count ?? 0}</div><div class="l">Dishes on the menu</div></div>
        <div class="kpi"><div class="n">${subs.count ?? "—"}</div><div class="l">Mailing list subscribers</div></div>
      </div>
      <div id="mfaNudge"></div>
      <div class="card"><h2>Upcoming reservations</h2>${upcoming.length ? `<div class="list">${upcoming.map((r) => `
        <div class="row-item"><div class="res-when" style="min-width:74px"><b>${new Date(r.res_date + "T00:00").getDate()}</b><span>${fmtDate(r.res_date, { month: "short" })}</span></div>
        <div class="row-main"><div class="row-title">${esc(r.name)} <span class="pill ${r.status}">${r.status}</span></div><div class="row-sub">${esc(r.res_time)} · ${r.guests} guests · ${esc(r.phone)}</div></div></div>`).join("")}</div>
        <p style="margin:14px 0 0"><a href="#/reservations">Manage all reservations →</a></p>` : `<div class="empty">No upcoming reservations yet.</div>`}</div>
      <div class="card"><h2>Quick actions</h2><div class="toolbar" style="margin:0">
        <a class="btn" href="#/menu">+ Add a dish</a><a class="btn" href="#/events">+ Add an event</a><a class="btn" href="#/slides">Change home slides</a><a class="btn" href="#/gallery">Upload photos</a><a class="btn" href="#/reviews">Approve reviews</a><a class="btn" href="#/requests">Party &amp; gift requests</a>
        ${isManager() ? `<a class="btn" href="#/team">Invite a team member</a>` : ""}</div></div>
      <details class="card guide"><summary><h2 style="display:inline">Where do I change…?</h2></summary><div class="where">
        <div><b>Top menu (header)</b><span>Words, order and where each item goes → <a href="#/nav">Header menu</a></span></div>
        <div><b>News & promotions to guests</b><span>Write and send emails → <a href="#/subscribers">Mailing list &amp; messages</a></span></div>
        <div><b>Made a mistake?</b><span>See every change and undo it → <a href="#/history">Activity &amp; rollback</a></span></div>
        <div><b>Design of any page</b><span>Order, show/hide and look of every block → <a href="#/layout">Page layout &amp; looks</a></span></div>
        <div><b>Home page</b><span>Photos &amp; headlines → <a href="#/slides">Home slides</a> · Welcome text → <a href="#/settings">Restaurant info</a></span></div>
        <div><b>Menu page</b><span><a href="#/menu">Menu</a> (dishes, prices, photos, sold out)</span></div>
        <div><b>About us page</b><span>Story &amp; numbers → <a href="#/settings">Restaurant info</a> · People → <a href="#/crew">Chef &amp; team photos</a> · Reviews → <a href="#/reviews">Guest reviews</a></span></div>
        <div><b>Events page</b><span><a href="#/events">Events</a></span></div>
        <div><b>Gallery page</b><span><a href="#/gallery">Gallery</a></span></div>
        <div><b>Reserve page</b><span>Hours, phone, address → <a href="#/settings">Restaurant info</a> · Bookings → <a href="#/reservations">Reservations</a></span></div>
        <div><b>Private dining &amp; gifts page</b><span>Texts → <a href="#/settings">Restaurant info</a> · Requests → <a href="#/requests">Party &amp; gift requests</a></span></div></div></details>`;
    const rf = $("#dRefresh"); if (rf) rf.onclick = () => { rf.disabled = true; rf.textContent = "Refreshing…"; route(); };
        const rg = $("#dRange"); if (rg) rg.onclick = (e) => { const b = e.target.closest("button[data-d]"); if (b) { dashDays = +b.dataset.d; route(); } };
    if (S && S.views) wireChart(S.daily);
    VIEWS._nudge();
  };

  /* gentle reminder on the dashboard while 2FA is still off */
  VIEWS._nudge = async () => {
    try { const f = await sb.auth.mfa.listFactors(); const el = $("#mfaNudge"); if (el && !f.error && !(f.data.totp || []).length) el.innerHTML = `<div class="card nudge"><b>Protect your account:</b> turn on two-step login. <a href="#/account">Set it up (1 minute) →</a></div>`; } catch (e) {}
  };
  /* ---------- Reservations ---------- */
  async function emailGuest(r) {
    if (!r.email) { toast("Confirmed. This guest left no email, so please call them.", false); return; }
    let error;
    try { ({ error } = await sb.functions.invoke("send-confirmation", { body: { id: r.id } })); } catch (e) { error = e; }
    if (!error) { toast(`Confirmed and email sent to ${r.email} ✓`); return; }
    let why = error.message || "unknown error";
    try { const j = await error.context.json(); if (j && j.error) why = j.error; } catch {}
    if (/Failed to send a request|Failed to fetch|NetworkError/i.test(why)) why = "the email function can't be reached. Check that send-confirmation is deployed in Supabase.";
    if (/not found|404/i.test(why) && !/Reservation/.test(why)) why = "the email function was not found. Deploy send-confirmation in Supabase (Edge Functions).";
    toast(`Confirmed, but the email was NOT sent: ${why}`, true);
  }
  let resFilter = "upcoming";
  VIEWS.reservations = async (v) => {
    const t = todayISO();
    let query = sel("reservations", "*");
    if (resFilter === "upcoming") query = query.gte("res_date", t).in("status", ["new", "confirmed"]).order("res_date").order("res_time");
    else if (resFilter === "new") query = query.eq("status", "new").order("res_date");
    else if (resFilter === "past") query = query.lt("res_date", t).order("res_date", { ascending: false }).limit(200);
    else query = query.order("created_at", { ascending: false }).limit(300);
    const rows = await q(query);
    v.innerHTML = top("Reservations", "Requests sent from the website’s booking form.", `<button class="btn" id="rf">↻ Refresh</button>`) + `
      <div class="toolbar"><div class="seg" id="seg">${[["upcoming", "Upcoming"], ["new", "New"], ["past", "Past"], ["all", "All"]].map(([k, l]) => `<button data-f="${k}" class="${resFilter === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <div class="list" id="rl">${rows.length ? rows.map((r, i) => `
        <div class="row-item res-card">
          <div class="res-when"><b>${new Date(r.res_date + "T00:00").getDate()}</b><span>${fmtDate(r.res_date, { weekday: "short", month: "short" })}</span></div>
          <div class="row-main">
            <div class="row-title">${esc(r.name)} <span class="pill ${r.status}">${r.status}</span>${r.notified_at ? ` <span class="pill done" title="Confirmation email sent">emailed ✓</span>` : ""}</div>
            <div class="row-sub">${esc(r.res_time)} · ${r.guests} ${r.guests === 1 ? "guest" : "guests"} · <a href="tel:${esc(r.phone.replace(/[^\d+]/g, ""))}">${esc(r.phone)}</a>${r.email ? ` · <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ""}</div>
            ${r.notes ? `<div class="res-notes">${esc(r.notes)}</div>` : ""}
          </div>
          <div class="row-acts">
            ${r.status !== "confirmed" ? `<button class="btn sm" data-s="confirmed" data-i="${i}">✓ Confirm${r.email ? " + email" : ""}</button>` : ""}
            ${r.status === "confirmed" && r.email ? `<button class="btn sm" data-mail="${i}">${r.notified_at ? "✉ Resend email" : "✉ Send email"}</button>` : ""}
            ${r.status !== "declined" ? `<button class="btn sm" data-s="declined" data-i="${i}">Decline</button>` : ""}
            ${r.status !== "done" ? `<button class="btn sm" data-s="done" data-i="${i}">Done</button>` : ""}
            ${isManager() ? `<button class="btn sm danger" data-del="${i}">Delete</button>` : ""}
          </div>
        </div>`).join("") : `<div class="empty">No reservations here.</div>`}</div>`;
    $("#rf").onclick = () => route();
    $("#seg").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; resFilter = b.dataset.f; route(); };
    $("#rl").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      try {
        if (b.dataset.s) {
          const r = rows[b.dataset.i];
          await q(sb.from("reservations").update({ status: b.dataset.s }).eq("id", r.id));
          if (b.dataset.s === "confirmed") await emailGuest(r); else toast(`Marked as ${b.dataset.s}`);
          refreshBadge(); route();
        }
        if (b.dataset.mail) { await emailGuest(rows[b.dataset.mail]); route(); }
        if (b.dataset.del) { const r = rows[b.dataset.del]; if (!(await confirmBox(`Delete the reservation for ${r.name}?`))) return; await q(sb.from("reservations").delete().eq("id", r.id)); toast("Deleted"); refreshBadge(); route(); }
      } catch (err) { console.error(err); toast(nice(err), true); }
    };
  };

  /* ---------- Menu ---------- */
  let menuSearch = "";
  VIEWS.menu = async (v) => {
    const [cats, items] = await Promise.all([
      q(sel("menu_categories", "*").order("sort").order("id")),
      q(sel("menu_items", "*").order("sort").order("id")),
    ]);
    const catFields = [
      { k: "name", label: "Category name", required: true, placeholder: "e.g. Starters" },
      { k: "description", label: "Short note (optional)", placeholder: "e.g. Made for sharing." },
      { k: "active", label: "Show this category on the website", type: "checkbox", def: true },
    ];
    const itemFields = () => [
      { k: "name", label: "Dish name", required: true },
      { k: "description", label: "Description", type: "textarea", rows: 3 },
      { k: "price", label: "Price ($)", type: "number", step: "0.01", half: true },
      { k: "category_id", label: "Category", type: "select", numeric: true, options: cats.map((c) => ({ value: c.id, label: c.name })), half: true },
      { k: "tags", label: "Labels", type: "tags", placeholder: "signature, vegetarian, new", hint: "Comma separated. Useful: signature, house-made, vegetarian, vegan, gluten-free, new, spicy. “signature” dishes appear in Chef's favorites." },
      { k: "image_url", label: "Photo (optional)", type: "image" },
      { k: "available", label: "Available (uncheck to show “Sold out”)", type: "checkbox", def: true },
    ];
    const setRow = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
    const photoMode = ["always", "hover", "off"].includes(setRow?.data?.menu_photos) ? setRow.data.menu_photos : "always";
    const DISH_HAVE = "agedashi-tofu asparagus-bacon black-sesame-pudding chicken-skin chicken-thigh-tare cucumber-salad edamame garden-ramen gyoza hamachi-crudo highball hojicha junmai-glass karaage matcha-ice-cream ochazuke pork-belly-miso potato-salad sake-flight salmon-sashimi sashimi-moriawase shiitake shoyu-ramen spicy-miso-ramen tsukune tuna-tataki yuzu-sour".split(" ");
    const slug = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const drawn = (n) => SITE === "hinoki" && DISH_HAVE.includes(slug(n)) ? `https://erik172006.github.io/hinoki-demo/assets/img/dishes/${slug(n)}.svg` : "";
    const ql = menuSearch.toLowerCase();
    const match = (i) => !ql || (i.name + " " + i.description + " " + (i.tags || []).join(" ")).toLowerCase().includes(ql);

    v.innerHTML = top("Menu", `${cats.length} categories · ${items.length} dishes`, `<button class="btn" id="addCat">+ Category</button><button class="btn primary" id="addItem" ${cats.length ? "" : "disabled"}>+ Add dish</button>`) + `
      <div class="toolbar"><input id="ms" type="search" placeholder="Search dishes…" value="${esc(menuSearch)}" />
        <label class="photoMode">Dish pictures on the website ${tip("Always: a round picture next to every dish. Hover: a pop-up plate on computers only. Hide: no pictures. Dishes without a photo show a drawn plate (Hinoki) or nothing. Used by the Hinoki website.")}
          <select id="pm" aria-label="Dish pictures on the website"><option value="always" ${photoMode === "always" ? "selected" : ""}>Always visible</option><option value="hover" ${photoMode === "hover" ? "selected" : ""}>Only on hover (computer)</option><option value="off" ${photoMode === "off" ? "selected" : ""}>Hide pictures</option></select></label></div>
      <div id="cats">${cats.length ? cats.map((c, ci) => {
        const list = items.filter((i) => i.category_id === c.id);
        const shown = list.filter(match);
        if (ql && !shown.length) return "";
        return `<div class="cat-block">
          <div class="cat-head"><h3>${esc(c.name)} ${c.active ? "" : '<span class="pill hidden">hidden</span>'}</h3>
            <div class="row-acts">
              <button class="btn sm" data-cact="add" data-ci="${ci}">+ Dish</button>
              <button class="btn icon sm" data-cact="up" data-ci="${ci}" ${ci === 0 ? "disabled" : ""}>↑</button>
              <button class="btn icon sm" data-cact="down" data-ci="${ci}" ${ci === cats.length - 1 ? "disabled" : ""}>↓</button>
              <button class="btn sm" data-cact="edit" data-ci="${ci}">Edit</button>
              <button class="btn sm danger" data-cact="del" data-ci="${ci}">Delete</button>
            </div></div>
          <div class="list">${shown.length ? shown.map((it) => { const ii = list.indexOf(it); return `
            <div class="row-item ${it.available ? "" : "off"}">
              ${(() => { const pic = it.image_url || drawn(it.name); return pic ? `<img class="thumb${it.image_url ? "" : " drawn"}" src="${esc(pic)}" alt="" title="${it.image_url ? "Your photo" : "No photo yet: a drawn plate is shown. Click Edit to add a photo."}" onerror="this.outerHTML='<span class=&quot;thumb ph&quot;>${esc((it.name || "?")[0])}</span>'">` : `<span class="thumb ph" title="No photo yet. Click Edit to add one.">${esc((it.name || "?")[0])}</span>`; })()}
              <div class="row-main"><div class="row-title">${esc(it.name)} ${(it.tags || []).map((t) => `<span class="pill">${esc(t)}</span>`).join("")} ${it.available ? "" : '<span class="pill declined">sold out</span>'}</div>
                <div class="row-sub">${esc(it.description) || "<i>No description</i>"}</div></div>
              <div class="price">${money(it.price)}</div>
              <div class="row-acts">
                <button class="btn sm" data-iact="avail" data-id="${it.id}" title="Toggle sold out">${it.available ? "Sold out" : "Available"}</button>
                <button class="btn icon sm" data-iact="up" data-id="${it.id}" ${ii === 0 || ql ? "disabled" : ""}>↑</button>
                <button class="btn icon sm" data-iact="down" data-id="${it.id}" ${ii === list.length - 1 || ql ? "disabled" : ""}>↓</button>
                <button class="btn sm" data-iact="edit" data-id="${it.id}">Edit</button>
                <button class="btn sm danger" data-iact="del" data-id="${it.id}">Delete</button>
              </div></div>`; }).join("") : `<div class="empty">No dishes yet — click “+ Dish”.</div>`}</div></div>`;
      }).join("") : `<div class="empty">Start by adding a category, e.g. “Starters”.</div>`}</div>`;

    $("#pm").onchange = async (e) => {
      try {
        const fresh = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
        await q(sb.from("settings").upsert({ site: SITE, data: { ...(fresh?.data || {}), menu_photos: e.target.value }, updated_at: new Date().toISOString() }));
        toast("Saved — the website is updated");
      } catch (err) { toast(nice(err), true); }
    };
    const ms = $("#ms"); ms.oninput = () => { menuSearch = ms.value; clearTimeout(ms._t); ms._t = setTimeout(() => { route(); setTimeout(() => { const n = $("#ms"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 30); }, 250); };
    const addItem = (catId) => openForm({ title: "Add a dish", fields: itemFields(), values: { category_id: catId ?? cats[0]?.id, available: true },
      onSave: async (d) => { d.sort = items.filter((i) => i.category_id === d.category_id).reduce((m, i) => Math.max(m, i.sort), 0) + 1; await q(sb.from("menu_items").insert({ ...d, site: SITE })); toast("Dish added"); route(); } });
    $("#addItem").onclick = () => addItem();
    $("#addCat").onclick = () => openForm({ title: "New category", fields: catFields, values: { active: true },
      onSave: async (d) => { d.sort = cats.reduce((m, c) => Math.max(m, c.sort), 0) + 1; await q(sb.from("menu_categories").insert({ ...d, site: SITE })); toast("Category added"); route(); } });

    $("#cats").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      try {
        if (b.dataset.cact) {
          const ci = +b.dataset.ci, c = cats[ci], a = b.dataset.cact;
          if (a === "add") addItem(c.id);
          if (a === "up" || a === "down") { await move("menu_categories", cats, ci, a === "up" ? -1 : 1); route(); }
          if (a === "edit") openForm({ title: "Edit category", fields: catFields, values: c, onSave: async (d) => { await q(sb.from("menu_categories").update(d).eq("id", c.id)); toast("Saved"); route(); } });
          if (a === "del") {
            const n = items.filter((i) => i.category_id === c.id).length;
            if (!(await confirmBox(n ? `Delete “${c.name}” and its ${n} dishes? This cannot be undone.` : `Delete “${c.name}”?`))) return;
            await q(sb.from("menu_categories").delete().eq("id", c.id)); toast("Category deleted"); route();
          }
        }
        if (b.dataset.iact) {
          const it = items.find((i) => i.id === +b.dataset.id), a = b.dataset.iact;
          const list = items.filter((i) => i.category_id === it.category_id);
          if (a === "avail") { await q(sb.from("menu_items").update({ available: !it.available }).eq("id", it.id)); toast(it.available ? "Marked sold out" : "Available again"); route(); }
          if (a === "up" || a === "down") { await move("menu_items", list, list.indexOf(it), a === "up" ? -1 : 1); route(); }
          if (a === "edit") openForm({ title: "Edit dish", fields: itemFields(), values: it, onSave: async (d) => { await q(sb.from("menu_items").update(d).eq("id", it.id)); toast("Saved"); route(); } });
          if (a === "del") { if (!(await confirmBox(`Delete “${it.name}”?`))) return; await q(sb.from("menu_items").delete().eq("id", it.id)); toast("Dish deleted"); route(); }
        }
      } catch (err) { toast(nice(err), true); }
    };
  };

  /* ---------- Generic sortable list (slides, gallery) ---------- */
  function simpleList({ table, title, sub, addLabel, fields, rowHTML, sortable = true, order = [["sort", true], ["id", true]], newDefaults = {} }) {
    return async (v) => {
      let qy = sel(table, "*"); order.forEach(([c, asc]) => (qy = qy.order(c, { ascending: asc, nullsFirst: false })));
      const rows = await q(qy);
      v.innerHTML = top(title, sub, `<button class="btn primary" id="add">${addLabel}</button>`) +
        `<div class="list" id="lst">${rows.length ? rows.map((r, i) => `<div class="row-item ${r.active === false ? "off" : ""}">${rowHTML(r)}<div class="row-acts">${sortable ? rowActs(i, rows.length) : `<button class="btn sm" data-act="edit" data-i="${i}">Edit</button><button class="btn sm danger" data-act="del" data-i="${i}">Delete</button>`}</div></div>`).join("") : `<div class="empty">Nothing here yet.</div>`}</div>`;
      $("#add").onclick = () => openForm({ title: addLabel.replace("+ ", ""), fields, values: { ...newDefaults },
        onSave: async (d) => { if (sortable) d.sort = rows.reduce((m, r) => Math.max(m, r.sort || 0), 0) + 1; await q(sb.from(table).insert({ ...d, site: SITE })); toast("Added"); route(); } });
      $("#lst").onclick = async (e) => {
        const b = e.target.closest("button[data-act]"); if (!b) return;
        const i = +b.dataset.i, r = rows[i], a = b.dataset.act;
        try {
          if (a === "up" || a === "down") { await move(table, rows, i, a === "up" ? -1 : 1); route(); }
          if (a === "edit") openForm({ title: "Edit", fields, values: r, onSave: async (d) => { await q(sb.from(table).update(d).eq("id", r.id)); toast("Saved"); route(); } });
          if (a === "del") { if (!(await confirmBox("Delete this item?"))) return; await q(sb.from(table).delete().eq("id", r.id)); toast("Deleted"); route(); }
        } catch (err) { toast(nice(err), true); }
      };
    };
  }

  VIEWS.slides = simpleList({
    table: "slides", title: "Home slides", sub: "The big rotating photos at the top of the home page. Use wide, bright photos (landscape).", addLabel: "+ Add slide",
    newDefaults: { active: true, cta_label: "Reserve a table", cta_link: "#reserve", cta2_label: "See the menu", cta2_link: "#menu" },
    fields: [
      { k: "image_url", label: "Photo", type: "image", hint: "Wide landscape photo, at least 1600px wide looks best." },
      { k: "title", label: "Headline", required: true, placeholder: "e.g. Delicious Food. Great Wine." },
      { k: "subtitle", label: "Text under the headline", type: "textarea", rows: 2 },
      { k: "cta_label", label: "Button 1 text", placeholder: "Reserve a table", hint: "Empty text removes the button." },
      { k: "cta_link", label: "Button 1 goes to", type: "link" },
      { k: "cta2_label", label: "Button 2 text", placeholder: "See the menu", hint: "Optional second button. Empty text removes it." },
      { k: "cta2_link", label: "Button 2 goes to", type: "link" },
      { k: "active", label: "Show this slide", type: "checkbox", def: true },
    ],
    rowHTML: (r) => `<img class="thumb" style="width:96px" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.title)} ${r.active ? "" : '<span class="pill hidden">hidden</span>'}</div><div class="row-sub">${esc(r.subtitle)}</div></div>`,
  });

  VIEWS.gallery = simpleList({
    table: "gallery", title: "Gallery", sub: "Photos shown in the “A look inside” section. The first photo is shown large.", addLabel: "+ Add photo",
    fields: [{ k: "image_url", label: "Photo", type: "image", required: true }, { k: "caption", label: "Caption (optional)" }],
    rowHTML: (r) => `<img class="thumb" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.caption) || "<i>No caption</i>"}</div></div>`,
  });

  VIEWS.events = simpleList({
    table: "events", title: "Events", sub: "Events with a past date are hidden from the website automatically. Leave the date empty for ongoing things (e.g. “Live music every Friday”).",
    addLabel: "+ Add event", sortable: false, order: [["event_date", true], ["id", true]], newDefaults: { active: true, show_calendar: true },
    fields: [
      { k: "title", label: "Event name", required: true, placeholder: "e.g. Wine tasting night" },
      { k: "event_date", label: "Date (optional)", type: "date", half: true },
      { k: "event_time", label: "Time / when", half: true, placeholder: "e.g. 7 PM, or Every Friday" },
      { k: "description", label: "Description", type: "textarea", rows: 3 },
      { k: "image_url", label: "Photo", type: "image" },
      { k: "show_calendar", label: "Show the “Add to calendar” button on this event (Hinoki website)", type: "checkbox", def: true },
      { k: "active", label: "Show on website", type: "checkbox", def: true },
    ],
    rowHTML: (r) => `<img class="thumb" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.title)} ${r.active ? "" : '<span class="pill hidden">hidden</span>'} ${r.event_date && r.event_date < todayISO() ? '<span class="pill done">past</span>' : ""}</div><div class="row-sub">${[r.event_date ? fmtDate(r.event_date) : "Ongoing", r.event_time].filter(Boolean).map(esc).join(" · ")}</div></div>`,
  });

  /* ---------- Chef & team (shown on the About us page) ---------- */
  VIEWS.crew = simpleList({
    table: "team_members", title: "Chef & team photos", sub: "The people shown on the About us page. Use a portrait photo (taller than wide).", addLabel: "+ Add person",
    newDefaults: { active: true },
    fields: [
      { k: "name", label: "Name", required: true, placeholder: "e.g. Marisol Vega", half: true },
      { k: "role", label: "Role", half: true, placeholder: "e.g. Executive Chef" },
      { k: "bio", label: "Short bio", type: "textarea", rows: 4, hint: "One or two sentences." },
      { k: "image_url", label: "Photo", type: "image", hint: "Portrait photo. Without a photo, the person's initials are shown." },
      { k: "active", label: "Show on website", type: "checkbox", def: true },
    ],
    rowHTML: (r) => `<img class="thumb" style="width:64px;height:64px;border-radius:50%" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.name)} ${r.active ? "" : '<span class="pill hidden">hidden</span>'}</div><div class="row-sub">${esc(r.role)}</div></div>`,
  });

  /* ---------- Guest reviews: approve before they appear ---------- */
  VIEWS.reviews = async (v) => {
    const rows = await q(sel("reviews", "*").order("approved", { ascending: true }).order("created_at", { ascending: false }));
    const wait = rows.filter((r) => !r.approved).length;
    const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
    v.innerHTML = top("Guest reviews", wait ? `${wait} waiting for your approval. Only approved reviews are shown on the website.` : "Guests can write reviews on the website. Approve the ones you want to show.", `<button class="btn primary" id="add">+ Add a review</button>`) +
      `<div class="list" id="lst">${rows.length ? rows.map((r, i) => `<div class="row-item ${r.approved ? "" : "wait"}"><div class="row-main">
        <div class="row-title">${esc(r.name)} <span style="color:#c8993f">${stars(r.rating)}</span> ${r.approved ? '<span class="pill confirmed">shown</span>' : '<span class="pill new">waiting</span>'}</div>
        <div class="row-sub" style="white-space:normal">${esc(r.body)}</div><div class="row-sub">${new Date(r.created_at).toLocaleDateString()}</div></div>
        <div class="row-acts">${r.approved ? `<button class="btn sm" data-act="hide" data-i="${i}">Hide</button>` : `<button class="btn sm primary" data-act="ok" data-i="${i}">Approve</button>`}
        <button class="btn sm" data-act="edit" data-i="${i}">Edit</button>${isManager() ? `<button class="btn sm danger" data-act="del" data-i="${i}">Delete</button>` : ""}</div></div>`).join("") : `<div class="empty">No reviews yet.</div>`}</div>`;
    const fields = [
      { k: "name", label: "Guest name", required: true, half: true },
      { k: "rating", label: "Stars", type: "select", numeric: true, half: true, options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: n + " stars" })) },
      { k: "body", label: "Review", type: "textarea", rows: 4, required: true },
      { k: "approved", label: "Show on website", type: "checkbox", def: true },
    ];
    $("#add").onclick = () => openForm({ title: "Add a review", fields, values: { approved: true, rating: 5 }, onSave: async (d) => { await q(sb.from("reviews").insert({ ...d, site: SITE })); toast("Added"); route(); refreshBadge(); } });
    $("#lst").onclick = async (e) => {
      const b = e.target.closest("button[data-act]"); if (!b) return; const r = rows[+b.dataset.i], a = b.dataset.act;
      try {
        if (a === "ok" || a === "hide") { await q(sb.from("reviews").update({ approved: a === "ok" }).eq("id", r.id)); toast(a === "ok" ? "Approved. It is now on the website." : "Hidden"); route(); refreshBadge(); }
        if (a === "edit") openForm({ title: "Edit review", fields, values: r, onSave: async (d) => { await q(sb.from("reviews").update(d).eq("id", r.id)); toast("Saved"); route(); refreshBadge(); } });
        if (a === "del") { if (!(await confirmBox(`Delete the review from ${r.name}?`))) return; await q(sb.from("reviews").delete().eq("id", r.id)); toast("Deleted"); route(); refreshBadge(); }
      } catch (err) { toast(nice(err), true); }
    };
  };

  /* ---------- Private dining & gift card requests ---------- */
  VIEWS.requests = async (v) => {
    const rows = await q(sel("inquiries", "*").order("created_at", { ascending: false }));
    const fresh = rows.filter((r) => r.status === "new").length;
    let filter = "all";
    const draw = () => {
      const list = rows.filter((r) => filter === "all" || r.kind === filter);
      v.innerHTML = top("Party & gift requests", fresh ? `${fresh} new. Call or email the guest, then mark it contacted.` : "Private dining enquiries and gift card requests from the website.") +
        `<div class="tabs2">${[["all", "All"], ["private", "Private dining"], ["gift", "Gift cards"]].map(([k, l]) => `<button class="btn sm ${filter === k ? "primary" : ""}" data-f="${k}">${l}</button>`).join("")}</div>` +
        `<div class="list" id="lst">${list.length ? list.map((r) => `<div class="row-item ${r.status === "new" ? "wait" : ""}"><div class="row-main">
          <div class="row-title">${esc(r.name)} <span class="pill ${r.status === "new" ? "new" : r.status === "done" ? "done" : "confirmed"}">${r.status}</span> <span class="pill hidden">${r.kind === "gift" ? "Gift card" + (r.amount ? " $" + Number(r.amount) : "") : "Private dining"}</span></div>
          <div class="row-sub">${[r.email && `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`, r.phone && esc(r.phone)].filter(Boolean).join(" · ")}</div>
          <div class="row-sub">${[r.event_date && fmtDate(r.event_date), r.guests && r.guests + " guests", r.recipient && "For " + esc(r.recipient)].filter(Boolean).join(" · ")}</div>
          ${r.message ? `<div class="row-sub" style="white-space:pre-line">${esc(r.message)}</div>` : ""}<div class="row-sub">Received ${new Date(r.created_at).toLocaleString()}</div></div>
          <div class="row-acts">${r.status === "new" ? `<button class="btn sm primary" data-id="${r.id}" data-s="contacted">Mark contacted</button>` : ""}${r.status !== "done" ? `<button class="btn sm" data-id="${r.id}" data-s="done">Mark done</button>` : `<button class="btn sm" data-id="${r.id}" data-s="new">Reopen</button>`}${isManager() ? `<button class="btn sm danger" data-id="${r.id}" data-del="1">Delete</button>` : ""}</div></div>`).join("") : `<div class="empty">No requests yet.</div>`}</div>`;
    };
    draw();
    v.onclick = async (e) => {
      const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; draw(); return; }
      const b = e.target.closest("button[data-id]"); if (!b) return; const id = +b.dataset.id;
      try {
        if (b.dataset.del) { if (!(await confirmBox("Delete this request?"))) return; await q(sb.from("inquiries").delete().eq("id", id)); toast("Deleted"); }
        else { await q(sb.from("inquiries").update({ status: b.dataset.s }).eq("id", id)); toast("Updated"); }
        route(); refreshBadge();
      } catch (err) { toast(nice(err), true); }
    };
  };

  /* ---------- Page layout & looks: choose the blocks (widgets) of each page ---------- */
  VIEWS.layout = async (v) => {
    const META = layoutMeta();
    if (!META) { v.innerHTML = top("Page layout & looks", "Layout file missing.") + '<div class="empty">The layout file did not load.</div>'; return; }
    const row = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
    const saved = (row?.data?.layout && typeof row.data.layout === "object") ? row.data.layout : {};
    const layout = JSON.parse(JSON.stringify(saved));
    let page = (v._layoutPage && META.pages[v._layoutPage]) ? v._layoutPage : "home", dirty = false;
    const one = Object.keys(META.pages).length === 1;
    const std = (p) => JSON.parse(JSON.stringify(META.pages[p].def));
    const list = () => (layout[page] = layout[page] || std(page));
    const MULTI = META.multi || ["textblock", "cta", "marquee", "gallerystrip"];
    const siteUrl = () => (curSite().url || "").replace(/\/?$/, "/");
    function draw() {
      const items = list();
      const free = Object.keys(META.widgets).filter((k) => MULTI.includes(k) || !items.some((o) => o.w === k));
      v.innerHTML = top("Page layout & looks", one ? "Choose which sections the page has, in what order, and how they look. Press Save to publish. Sections you remove are also removed from the header menu." : "Choose which blocks each page has, in what order, and how they look. Press Save to publish.",
        `${curSite().url ? `<a class="btn" target="_blank" rel="noopener" href="${esc(siteUrl() + META.pages[page].url)}">View this page ↗</a>` : ""}<button class="btn" id="lReset">Reset page to standard</button><button class="btn primary" id="lSave" ${dirty ? "" : "disabled"}>Save</button>`) +
        (one ? "" : `<div class="tabs2">${Object.entries(META.pages).map(([k, p]) => `<button class="btn sm ${k === page ? "primary" : ""}" data-pg="${k}">${esc(p.label)}</button>`).join("")}</div>`) + `
        <div class="list lay" id="lst">${items.map((o, i) => { const m = META.widgets[o.w]; if (!m) return "";
          const flds = Object.entries(m.fields || {});
          return `<div class="row-item lay-item ${o.off ? "off" : ""}" data-i="${i}">
            <div class="row-main"><div class="row-title">${esc(m.label)}${WIDGET_HELP[o.w] || m.desc ? tip(WIDGET_HELP[o.w] || m.desc) : ""} ${o.off ? '<span class="pill hidden">hidden</span>' : ""}</div><div class="row-sub">${esc(m.desc)}</div>
              <div class="lay-ctl">
                <label class="check"><input type="checkbox" data-f="show" ${o.off ? "" : "checked"}> Show</label>
                ${m.variants ? `<label class="lay-var">${classic() ? "Background" : "Look"} <select data-f="v">${m.variants.map(([k, l]) => `<option value="${k}" ${(o.v || m.variants[0][0]) === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : ""}
                ${o.w === "hero" ? '<a class="btn sm" href="#/slides">Edit photos & buttons</a>' : ""}${o.w === "team" ? '<a class="btn sm" href="#/crew">Edit people</a>' : ""}${o.w === "reviews" && !classic() ? '<a class="btn sm" href="#/reviews">Approve reviews</a>' : ""}${classic() && o.w === "menu" ? '<a class="btn sm" href="#/menu">Edit dishes</a>' : ""}${classic() && o.w === "events" ? '<a class="btn sm" href="#/events">Edit events</a>' : ""}${classic() && o.w === "gallery" ? '<a class="btn sm" href="#/gallery">Edit photos</a>' : ""}
              </div>
              ${flds.length ? `<details class="lay-fields"><summary>Change text &amp; buttons</summary>${flds.map(([k, f]) => { const cur = o[k] !== undefined ? o[k] : f.def;
                return f.link ? `<div class="field"><span>${esc(f.label)}</span>${linkPick(k, cur)}</div>`
                  : `<label class="field"><span>${esc(f.label)}</span>${f.long ? `<textarea data-k="${k}" rows="3">${esc(cur)}</textarea>` : `<input data-k="${k}" value="${esc(cur)}" />`}</label>`; }).join("")}</details>` : ""}
            </div>
            <div class="row-acts"><button class="btn sm" data-act="up" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Move up">↑</button><button class="btn sm" data-act="down" data-i="${i}" ${i === items.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button><button class="btn sm danger" data-act="rm" data-i="${i}" title="Remove this block">Remove</button></div></div>`; }).join("")}</div>
        <div class="lay-add"><select id="addW"><option value="">+ Add a block to this page…</option>${free.map((k) => `<option value="${k}">${esc(META.widgets[k].label)}</option>`).join("")}</select></div>`;
      wireLinks(v);
    }
    const mark = () => { dirty = true; const b = $("#lSave"); if (b) b.disabled = false; };
    draw();
    const tok = (v._layoutTok = {}), live = () => v._layoutTok === tok && !!v.querySelector("#addW");
    v.onclick = async (e) => {
      if (!live()) return;
      const pg = e.target.closest("[data-pg]");
      if (pg) { if (dirty && !(await confirmBox("You have unsaved changes on this page list. Switch anyway? (They are kept until you leave this screen.)"))) return; page = pg.dataset.pg; v._layoutPage = page; draw(); return; }
      const b = e.target.closest("button[data-act]");
      if (b) {
        const i = +b.dataset.i, items = list(), a = b.dataset.act;
        if (a === "up" && i > 0) [items[i - 1], items[i]] = [items[i], items[i - 1]];
        if (a === "down" && i < items.length - 1) [items[i + 1], items[i]] = [items[i], items[i + 1]];
        if (a === "rm") items.splice(i, 1);
        mark(); draw(); return;
      }
      if (e.target.id === "lReset") { if (!(await confirmBox("Put this page back to the standard layout?"))) return; delete layout[page]; mark(); draw(); }
      if (e.target.id === "lSave") {
        try {
          const fresh = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
          await q(sb.from("settings").upsert({ site: SITE, data: { ...(fresh?.data || {}), layout }, updated_at: new Date().toISOString() }));
          dirty = false; await refreshHidden(); toast("Saved. The website shows the new layout now."); draw();
        } catch (err) { toast(nice(err), true); }
      }
    };
    const upd = (el) => {
      const box = el.closest("[data-i]"); if (!box) return; const o = list()[+box.dataset.i]; if (!o) return;
      if (el.dataset.f === "show") { o.off = !el.checked; if (!o.off) delete o.off; box.classList.toggle("off", o.off === true); }
      else if (el.dataset.f === "v") o.v = el.value;
      else if (el.dataset.k) o[el.dataset.k] = el.value;
      else if (el.dataset.lpi !== undefined) o[el.name] = el.value;
      else return;
      mark();
    };
    v.onchange = (e) => {
      if (!live()) return;
      if (e.target.id === "addW") { if (!e.target.value) return; list().push({ w: e.target.value }); mark(); draw(); return; }
      if (e.target.matches("[data-lps]")) return; upd(e.target);
    };
    v.oninput = (e) => { if (live() && e.target.matches("[data-k],[data-lpi]")) upd(e.target); };
  };


  /* ---------- Header menu ---------- */
  VIEWS.nav = async (v) => {
    const META = window.SW_LAYOUT;
    const row = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
    const defItems = classic() ? [["Menu", "#menu"], ["Our Story", "#about"], ["Events", "#events"], ["Gallery", "#gallery"], ["Visit", "#visit"]] : [["Menu", "#menu"], ["About us", "#about"], ["Events", "#events"], ["Gallery", "#gallery"], ["Private & gifts", "#private"]];
    const std = () => ({ items: defItems.map(([label, link]) => ({ label, link })), cta: { show: true, label: classic() ? "Reserve" : "Reserve a table", link: "#reserve" } });
    const saved = row?.data?.nav;
    const nav = saved && Array.isArray(saved.items) ? JSON.parse(JSON.stringify(saved)) : std();
    nav.cta = { ...std().cta, ...(nav.cta || {}) };
    // "a block on a page" choices (Saltwater-style websites): every block of every page
    if (!classic() && META) {
      const lay = row?.data?.layout || {};
      LINK_EXTRA = Object.entries(META.pages).map(([pk, pg]) => ({ label: "On the " + pg.label + " page", items: (Array.isArray(lay[pk]) ? lay[pk] : pg.def).filter((o) => META.widgets[o.w]).map((o) => ["#" + pk + "/" + o.w, pg.label + " › " + META.widgets[o.w].label]) })).filter((g) => g.items.length);
    } else LINK_EXTRA = [];
    let dirty = false;
    const tok = (v._navTok = {}), live = () => v._navTok === tok && !!v.querySelector("#nSave");
    function draw() {
      v.innerHTML = top("Header menu", `The top menu of ${esc(curSite().name)}. Press Save to publish.`,
        `<button class="btn" id="nReset">Reset to standard menu</button><button class="btn primary" id="nSave" ${dirty ? "" : "disabled"}>Save</button>`) + `
        <div class="card navprev"><span class="muted">Preview</span><div class="np">${nav.items.filter((i) => i.label.trim()).map((i) => `<span>${esc(i.label)}</span>`).join("") || "<i>no items</i>"}${nav.cta.show && nav.cta.label ? `<b>${esc(nav.cta.label)}</b>` : ""}</div></div>
        <div class="list" id="nl">${nav.items.map((it, i) => `<div class="row-item nav-item" data-i="${i}">
          <div class="row-main"><div class="nav-grid"><label class="field"><span>Text in the menu${i === 0 ? tip("The words visitors see. An item with empty text is not shown.") : ""}</span><input data-k="label" value="${esc(it.label)}" maxlength="40" /></label>
          <div class="field"><span>Opens${i === 0 ? tip("A page, a block on a page (the website scrolls to it), or any web address. If the visitor is already on that page, it just scrolls.") : ""}</span>${linkPick("link", it.link)}</div></div></div>
          <div class="row-acts"><button class="btn sm" data-act="up" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Move up">↑</button><button class="btn sm" data-act="down" data-i="${i}" ${i === nav.items.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button><button class="btn sm danger" data-act="rm" data-i="${i}">Remove</button></div></div>`).join("") || '<div class="empty">The menu is empty. Add an item below.</div>'}</div>
        <div class="lay-add"><button class="btn" id="nAdd">+ Add menu item</button></div>
        <div class="card"><h2>Menu button${tip("The coloured button at the right end of the header. Use it for “Reserve a table” or an offer. Untick to remove it.")}</h2>
          <label class="check"><input type="checkbox" id="cShow" ${nav.cta.show ? "checked" : ""}> Show the button</label>
          <div class="nav-grid" style="margin-top:12px"><label class="field"><span>Button text</span><input id="cLabel" value="${esc(nav.cta.label)}" maxlength="30" /></label>
          <div class="field"><span>Button opens</span>${linkPick("ctaLink", nav.cta.link)}</div></div></div>`;
      wireLinks(v);
    }
    const mark = () => { dirty = true; const b = $("#nSave"); if (b) b.disabled = false; const pv = $(".np", v); if (pv) pv.innerHTML = nav.items.filter((i) => i.label.trim()).map((i) => `<span>${esc(i.label)}</span>`).join("") + (nav.cta.show && nav.cta.label ? `<b>${esc(nav.cta.label)}</b>` : ""); };
    draw();
    v.onclick = async (e) => {
      if (!live()) return;
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.act) {
        const i = +b.dataset.i, a = b.dataset.act, it = nav.items;
        if (a === "up" && i > 0) [it[i - 1], it[i]] = [it[i], it[i - 1]];
        if (a === "down" && i < it.length - 1) [it[i + 1], it[i]] = [it[i], it[i + 1]];
        if (a === "rm") it.splice(i, 1);
        mark(); draw(); return;
      }
      if (b.id === "nAdd") { nav.items.push({ label: "New item", link: "#menu" }); mark(); draw(); return; }
      if (b.id === "nReset") { if (!(await confirmBox("Put the standard menu back?", "Reset"))) return; const d = std(); nav.items = d.items; nav.cta = d.cta; mark(); draw(); return; }
      if (b.id === "nSave") {
        try {
          const fresh = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
          await q(sb.from("settings").upsert({ site: SITE, data: { ...(fresh?.data || {}), nav }, updated_at: new Date().toISOString() }));
          dirty = false; toast("Saved. The website shows the new menu now."); draw();
        } catch (err) { toast(nice(err), true); }
      }
    };
    const upd = (el) => {
      if (el.id === "cShow") nav.cta.show = el.checked;
      else if (el.id === "cLabel") nav.cta.label = el.value;
      else if (el.name === "ctaLink") nav.cta.link = el.value;
      else { const box = el.closest("[data-i]"); if (!box) return; const it = nav.items[+box.dataset.i]; if (!it) return; if (el.dataset.k === "label") it.label = el.value; else if (el.name === "link") it.link = el.value; else return; }
      mark();
    };
    v.onchange = (e) => { if (live() && !e.target.matches("[data-lps]")) upd(e.target); };
    v.oninput = (e) => { if (live() && e.target.matches("[data-k],[data-lpi],#cLabel")) upd(e.target); };
  };

  /* ---------- Activity & rollback ---------- */
  const AUD_NAME = { settings: "website info", slides: "home slide", menu_categories: "menu section", menu_items: "menu dish", events: "event", gallery: "gallery photo", team_members: "team member", reviews: "guest review" };
  const AUD_AREA = { all: "Everything", info: "Restaurant info, layout & menu bar", menu: "Menu", slides: "Home slides", events: "Events", gallery: "Gallery", people: "Team & reviews" };
  const areaOf = (t) => (t === "settings" ? "info" : t === "menu_categories" || t === "menu_items" ? "menu" : t === "slides" ? "slides" : t === "events" ? "events" : t === "gallery" ? "gallery" : "people");
  const SET_LABEL = { layout: "page layout", nav: "header menu" };
  const shorten = (x, n = 70) => { const t = typeof x === "object" && x !== null ? JSON.stringify(x) : String(x ?? ""); return t.length > n ? t.slice(0, n) + "…" : t; };
  const diffOf = (e) => {
    const a = e.table_name === "settings" ? (e.old_data?.data || {}) : (e.old_data || {}), b = e.table_name === "settings" ? (e.new_data?.data || {}) : (e.new_data || {});
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !["created_at", "updated_at", "id", "site"].includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => [k, a[k], b[k]]);
  };
  const nameOfRow = (e) => { const d = e.new_data || e.old_data || {}; return e.label || d.title || d.name || d.caption || (d.image_url ? "photo" : ""); };
  function describeGroup(g) {
    const e = g[0], n = g.length, what = AUD_NAME[e.table_name] || e.table_name;
    const verb = { insert: "Added", update: "Changed", delete: "Deleted" }[e.action];
    if (e.table_name === "settings") {
      const keys = [...new Set(g.flatMap((x) => diffOf(x).map((d) => d[0])))];
      if (e.action === "insert") return { title: "Created the website settings", sub: "" };
      const kinds = [...new Set(keys.map((k) => SET_LABEL[k] || "restaurant info"))];
      return { title: "Changed the " + kinds.join(" and "), sub: keys.filter((k) => !SET_LABEL[k]).slice(0, 8).join(", ") };
    }
    if (n === 1) return { title: `${verb} ${what}${nameOfRow(e) ? " “" + shorten(nameOfRow(e), 50) + "”" : ""}`, sub: e.action === "update" ? diffOf(e).map((d) => d[0]).join(", ") : "" };
    return { title: `${verb} ${n} ${/(sh|s)$/.test(what) ? what + "es" : what + "s"}`, sub: [...new Set(g.map((x) => nameOfRow(x)).filter(Boolean))].slice(0, 4).map((x) => shorten(x, 30)).join(", ") };
  }
  VIEWS.history = async (v) => {
    let rows;
    try { rows = await q(sel("audit_log", "*").order("id", { ascending: false }).limit(400)); }
    catch (err) { v.innerHTML = top("Activity & rollback") + `<div class="card"><b>The history is not set up yet.</b><p class="msg err">${esc(nice(err))}</p><p>Open the Supabase SQL Editor and run the file <code>supabase/saltwater-upgrade.sql</code> once. Then reload this page.</p></div>`; return; }
    const area = v._histArea || "all";
    // lines made one after the other by the same person on the same kind of item are shown as one step
    const groups = []; rows.filter((r) => area === "all" || areaOf(r.table_name) === area).forEach((r) => {
      const g = groups[groups.length - 1], last = g && g[g.length - 1];
      if (g && last.actor_email === r.actor_email && last.table_name === r.table_name && last.action === r.action && !r.note && !last.note && Math.abs(new Date(last.created_at) - new Date(r.created_at)) < 20000) g.push(r); else groups.push([r]);
    });
    const when = (iso) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    v.innerHTML = top("Activity & rollback", `Changes saved on <b>${esc(curSite().name)}</b> only. Quick edits of the same item are shown as one step. Steps are kept for 60 days.`,
      `<select id="hArea" aria-label="Show">${Object.entries(AUD_AREA).map(([k, l]) => `<option value="${k}" ${k === area ? "selected" : ""}>${l}</option>`).join("")}</select>`) +
      `<div class="list" id="hl">${groups.length ? groups.map((g, gi) => {
        const d = describeGroup(g), e = g[0], undone = g.every((x) => x.rolled_back_at), diffs = g.length === 1 && e.action === "update" ? diffOf(e) : [];
        return `<div class="row-item hist ${undone ? "undone" : ""}" data-hg="${gi}" title="Click to open where this change was made" style="cursor:pointer">
          <div class="row-main"><div class="row-title">${esc(d.title)} ${undone ? '<span class="pill hidden">undone</span>' : ""}${e.note ? `<span class="pill">${esc(e.note)}</span>` : ""}</div>
            <div class="row-sub">${esc(when(e.created_at))} · ${esc(e.actor_email || "system")}${d.sub ? " · " + esc(d.sub) : ""}</div>
            ${diffs.length ? `<details class="lay-fields"><summary>See what changed</summary>${diffs.slice(0, 12).map(([k, a, b]) => `<div class="diff"><b>${esc(k)}</b><span class="was">${esc(shorten(a, 90)) || "<i>empty</i>"}</span><span class="now">${esc(shorten(b, 90)) || "<i>empty</i>"}</span></div>`).join("")}</details>` : ""}</div>
          <div class="row-acts">${undone ? "" : `<button class="btn sm" data-undo="${gi}" title="Cancel just this change and keep everything after it">Undo this change</button><button class="btn sm danger" data-restore="${gi}" title="Cancel this change and every change made after it">Restore to before this</button>`}</div></div>`; }).join("") : '<div class="empty">No changes recorded yet. Every time you or your team press Save on this website, it appears here.</div>'}</div>`;
    $("#hArea").onchange = (e) => { v._histArea = e.target.value; route(); };
    $("#hl").onclick = async (e) => {
      const u = e.target.closest("[data-undo]"), r = e.target.closest("[data-restore]");
      if (!u && !r) {                                        // a click on the change itself: open the page and the pop-up where it was made
        if (e.target.closest("details, summary, button, a")) return;
        const row = e.target.closest("[data-hg]"); if (!row) return;
        const g = groups[+row.dataset.hg], t = g[0].table_name, ex = g[0];
        let page = { menu_items: "menu", menu_categories: "menu", slides: "slides", events: "events", gallery: "gallery", team_members: "crew", reviews: "reviews" }[t], group = null, focus = "";
        if (t === "settings") {
          const keys = [...new Set(g.flatMap((x) => diffOf(x).map((d) => d[0])))];
          if (keys.length && keys.every((k) => k === "layout")) page = "layout";
          else if (keys.length && keys.every((k) => k === "nav")) page = "nav";
          else if (keys.length && keys.every((k) => k === "menu_photos")) { page = "menu"; focus = "#pm"; }
          else { page = "settings"; const gi = SETTINGS.findIndex(([, fs]) => fs.some((f) => keys.includes(f.k))); group = gi >= 0 ? gi : null; }
        }
        if (!page) return;
        PENDING = { page, group, focus, sel: t === "menu_items" ? "dish" : t === "menu_categories" ? "cat" : "", label: t === "settings" || ex.action === "delete" ? "" : nameOfRow(ex) };
        if (location.hash === "#/" + page) route(); else location.hash = "#/" + page;
        return;
      }
      const g = groups[+(u || r).dataset[u ? "undo" : "restore"]];
      let ids, text;
      if (u) { ids = g.filter((x) => !x.rolled_back_at).map((x) => x.id); text = "Undo this change? Everything made after it stays as it is."; }
      else { const from = Math.min(...g.map((x) => x.id)); ids = rows.filter((x) => x.id >= from && !x.rolled_back_at).map((x) => x.id); text = `Restore ${esc(curSite().name)} to how it was before this? This cancels ${ids.length} saved change${ids.length === 1 ? "" : "s"} made from then until now. (You can undo it again from this list.)`; }
      if (!(await confirmBox(text.replace(/&amp;/g, "&"), u ? "Undo" : "Restore"))) return;
      try {
        const n = await q(sb.rpc("rollback_audit", { p_site: SITE, p_ids: ids }));
        toast(n >= ids.length ? `Done. ${n} change${n === 1 ? "" : "s"} undone.` : `${n} of ${ids.length} changes undone. The others depended on each other and were already cancelled.`);
        route();
      } catch (err) { toast(nice(err), true); }
    };
  };

  /* ---------- Settings ---------- */
  const SETTINGS = [
    ["Basics", [
      { k: "name", label: "Restaurant name", required: true },
      { k: "tagline", label: "Tagline" },
      { k: "intro", label: "Short introduction", type: "textarea", rows: 3 },
    ]],
    ["Announcement bar (top of the website)", [
      { k: "announcement", label: "Announcement text", placeholder: "e.g. Closed Thanksgiving Day — happy holidays!" },
      { k: "announcement_active", label: "Show the announcement bar", type: "checkbox" },
    ]],
    ["Our story", [
      { k: "about_title", label: "Title" },
      { k: "about_text", label: "Text", type: "textarea", rows: 7, hint: "Leave an empty line between paragraphs." },
      { k: "features", label: "Highlights (one per line)", type: "textarea", rows: 4 },
    ]],
    ["Contact & hours", [
      { k: "phone", label: "Phone", half: true }, { k: "email", label: "Email", half: true },
      { k: "address", label: "Address" },
      { k: "maps_link", label: "Google Maps link" },
      { k: "hours", label: "Opening hours (one line per row)", type: "textarea", rows: 3 },
      { k: "price_range", label: "Price range" },
    ]],
    ["Reviews & links", [
      { k: "google_rating", label: "Google rating", half: true }, { k: "google_reviews", label: "Number of Google reviews", half: true },
      { k: "facebook_rating", label: "Facebook rating", half: true }, { k: "facebook_reviews", label: "Facebook votes", half: true },
      { k: "award", label: "Award / badge text" },
      { k: "facebook_url", label: "Facebook page link" }, { k: "tripadvisor_url", label: "TripAdvisor link" }, { k: "instagram_url", label: "Instagram link" },
    ]],
    ["Questions & answers", [
      { k: "faq", label: "Questions and answers", type: "textarea", rows: 7, hint: "One per line, like this: Do you take walk-ins? | Yes, we seat walk-ins when tables are free. (Used by the “Questions & answers” block. Empty = standard questions.)" },
    ]],
    ["Menu page intro", [
      { k: "menu_intro", label: "Sentence under “The menu” title", type: "textarea", rows: 2 },
    ]],
    ["About page numbers", [
      { k: "stat1_number", label: "Number 1", half: true, placeholder: "e.g. 12" }, { k: "stat1_label", label: "Label 1", half: true, placeholder: "e.g. Years on the pier" },
      { k: "stat2_number", label: "Number 2", half: true }, { k: "stat2_label", label: "Label 2", half: true },
      { k: "stat3_number", label: "Number 3", half: true }, { k: "stat3_label", label: "Label 3", half: true },
    ]],
    ["Private dining & gift cards", [
      { k: "private_title", label: "Private dining headline" },
      { k: "private_text", label: "Private dining text", type: "textarea", rows: 4 },
      { k: "private_capacity", label: "Capacity note", placeholder: "e.g. Seats 40 · Cocktails for 60" },
      { k: "gift_text", label: "Gift card text", type: "textarea", rows: 3 },
      { k: "gift_amounts", label: "Gift card amounts (separate with commas)", placeholder: "50, 100, 150, 250" },
    ]],
    ["Menu & reservations", [
      { k: "menu_notes", label: "Notes under the menu (one per line)", type: "textarea", rows: 3 },
      { k: "reservation_note", label: "Text next to the booking form", type: "textarea", rows: 2 },
      { k: "reservation_url", label: "Outside booking system (optional): resmio, Cal.com, OpenTable…", placeholder: "Paste the iframe code or its address (https://…)", hint: "<b>resmio:</b> in resmio go to Settings → Integrations → Widgets &amp; newsletter → Booking widget, set up colours and opening hours there, then paste the <b>iframe</b> code (or only its <code>src</code> address) here. The booking form then appears on the Reserve page and the website's own form is hidden. Leave empty to use the built-in form." },
      { k: "reservation_embed", label: "Show the outside booking system right on the website, not in a new tab (always on for resmio and pasted iframe code)", type: "checkbox" },
      { k: "reservation_height", label: "Height of the booking window in pixels (optional)", type: "number", placeholder: "760", hint: "Make it taller if the booking window shows a scrollbar inside." },
    ]],
  ];
  VIEWS.settings = async (v) => {
    const row = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
    const data = { ...(window.SOLA_DEFAULT_SETTINGS || {}), ...(row?.data || {}) };
    v.innerHTML = top("Restaurant info", "Text, contact details and hours shown on the website.") +
      SETTINGS.map(([g, fs], gi) => `<div class="card"><h2>${g}${GROUP_HELP[g] ? tip(GROUP_HELP[g]) : ""}</h2><button class="btn" data-g="${gi}">Edit ${g.split(" (")[0].toLowerCase()}</button>
        <div style="margin-top:12px;color:var(--muted);font-size:.9rem">${fs.map((f) => `<div><b style="color:var(--ink)">${f.label}:</b> ${f.type === "checkbox" ? (data[f.k] ? "Yes" : "No") : esc(String(data[f.k] ?? "").slice(0, 140)) || "<i>empty</i>"}</div>`).join("")}</div></div>`).join("");
    v.onclick = (e) => {
      const b = e.target.closest("[data-g]"); if (!b) return;
      const [g, fs] = SETTINGS[+b.dataset.g];
      openForm({ title: g, fields: fs, values: data, onSave: async (d) => {
        if (typeof d.reservation_url === "string" && d.reservation_url) {                 // pasted <iframe …> code → keep just the address and show it on the page
          const m = d.reservation_url.match(/<iframe[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i);
          if (m) { d.reservation_url = m[1].replace(/&amp;/g, "&"); d.reservation_embed = true; }
          if (d.reservation_url.startsWith("//")) d.reservation_url = "https:" + d.reservation_url;
          if (/<script/i.test(d.reservation_url)) throw new Error("That is the script version of the widget. Please copy the iframe version instead (or just its address).");
          if (!/^https:\/\//i.test(d.reservation_url)) throw new Error("The booking address must start with https://");
        }
        if (d.reservation_height === null || d.reservation_height === undefined) d.reservation_height = "";
        const fresh = await q(sb.from("settings").select("data").eq("site", SITE).maybeSingle());
        await q(sb.from("settings").upsert({ site: SITE, data: { ...(fresh?.data || {}), ...d }, updated_at: new Date().toISOString() }));
        toast("Saved — the website is updated"); route();
      } });
    };
  };

  /* ---------- Subscribers & messages ---------- */
  const EMB_SLUG = { "#glance": "at-a-glance/", "#wine": "the-bar/", "#reserve": "reserve/", "#menu": "menu/", "#about": "about-us/", "#experience": "experience/", "#signatures": "signature-dishes/", "#events": "events/", "#gallery": "gallery/", "#reviews": "reviews/", "#faq": "questions/", "#visit": "visit/", "#home": "" };
  const LAG_SLUG = { "#reserve": "reserve/", "#menu": "menu/", "#about": "about-us/", "#events": "events/", "#gallery": "gallery/", "#private": "private-dining/", "#gift": "gift-cards/", "#visit": "reserve/#visit", "#home": "" };
  /* a link chosen in the picker → a full web address that works inside an email */
  const absLink = (v) => {
    v = String(v || "").trim(); if (/^https?:/i.test(v) || !v) return v;
    const base = (curSite().url || "").replace(/\/?$/, "/"), map = classic() ? EMB_SLUG : LAG_SLUG, m = v.match(/^#(\w+)\/(\w+)$/);
    if (m) return base + (LAG_SLUG["#" + m[1]] ?? "") + "#w-" + m[2];
    return base ? base + (map[v] ?? "") : "";
  };
  async function sendFn(body) {
    let error, data;
    try { ({ data, error } = await sb.functions.invoke("send-campaign", { body })); } catch (e) { error = e; }
    if (!error && !(data && data.error)) return data;
    let why = (data && data.error) || error.message || "unknown error";
    try { const j = await error.context.json(); if (j && j.error) why = j.error; } catch {}
    if (/Failed to send a request|Failed to fetch|NetworkError/i.test(why)) why = "the sending function can't be reached. Deploy send-campaign in Supabase (Edge Functions) first.";
    if (/not found|404/i.test(why) && !/Message/.test(why)) why = "the sending function was not found. Deploy send-campaign in Supabase (Edge Functions).";
    throw new Error(why);
  }
  VIEWS.subscribers = async (v) => {
    const rows = await q(sel("subscribers", "*").order("created_at", { ascending: false }));
    let camps = [], campErr = false, guests = 0;
    try { camps = await q(sel("campaigns", "*").order("id", { ascending: false }).limit(30)); } catch (e) { campErr = true; }
    try { const g = await q(sel("reservations", "email").neq("email", "")); guests = new Set(g.map((x) => x.email.toLowerCase())).size; } catch (e) {}
    const mails = rows.map((r) => r.email);
    v.innerHTML = top("Mailing list & messages", `${rows.length} ${rows.length === 1 ? "person" : "people"} joined from the website footer.`,
      `<button class="btn primary" id="send" ${campErr ? "disabled" : ""}>✉ Send a message</button><button class="btn" id="copy" ${rows.length ? "" : "disabled"}>Copy all emails</button><button class="btn" id="csv" ${rows.length ? "" : "disabled"}>⬇ Export CSV</button>`) +
      (campErr ? `<div class="card"><b>Sending messages is not set up yet.</b><p class="msg err" style="margin:6px 0 0">Run <code>supabase/saltwater-upgrade.sql</code> once in the Supabase SQL Editor, then reload this page.</p></div>` : "") +
      `<div class="card"><h2>Sent messages${tip("Every message you send to the list is kept here with how many people it reached.")}</h2>${camps.length ? `<div class="list">${camps.map((c) => `<div class="row-item"><div class="row-main"><div class="row-title">${esc(c.subject)} <span class="pill ${c.status === "sent" ? "confirmed" : c.status === "failed" ? "declined" : "new"}">${esc(c.status)}</span></div>
        <div class="row-sub">${new Date(c.sent_at || c.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · ${esc(c.created_by)} · ${c.sent} delivered to the email service${c.failed ? `, ${c.failed} failed` : ""}${c.error ? " · " + esc(c.error.slice(0, 120)) : ""}</div></div></div>`).join("")}</div>` : `<div class="empty">No messages sent yet. Press “Send a message” to tell your guests about an event or an offer.</div>`}</div>` +
      `<div class="card table-wrap"><h2 style="padding:16px 16px 0">Subscribers</h2>${rows.length ? `<table><thead><tr><th>Email</th><th>Joined</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${esc(r.email)}</td><td>${new Date(r.created_at).toLocaleDateString()}</td><td style="text-align:right"><button class="btn sm danger" data-i="${i}">Remove</button></td></tr>`).join("")}</tbody></table>` : `<div class="empty">No subscribers yet. Guests can join with the form in the website footer.</div>`}</div>`;
    $("#csv").onclick = () => {
      const csv = "email,joined\n" + rows.map((r) => `${r.email},${r.created_at.slice(0, 10)}`).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = SITE + "-mailing-list.csv"; a.click();
    };
    $("#copy").onclick = async () => { try { await navigator.clipboard.writeText(mails.join(", ")); toast("Copied " + mails.length + " emails. Paste them into the BCC field of your email app."); } catch (e) { toast("Could not copy. Use Export CSV instead.", true); } };
    $("#send").onclick = () => openForm({
      title: "Send a message to your mailing list",
      saveLabel: "Send",
      values: { audience: "subscribers", format: "text", test_me: true },
      fields: [
        { k: "audience", label: "Who gets it", type: "select", options: [{ value: "subscribers", label: `Mailing list subscribers (${rows.length})` }, { value: "all", label: `Subscribers + guests who booked a table and left an email (up to ${guests} more)` }] },
        { k: "subject", label: "Subject", required: true, placeholder: "e.g. Live jazz this Friday at Saltwater", hint: "In “Plain text” mode this is also the headline of the email." },
        { k: "format", label: "How do you want to write it?", type: "select", options: [{ value: "text", label: "Plain text (simple, we make it look nice)" }, { value: "html", label: "HTML code (I write my own design)" }] },
        { k: "body", label: "Message", type: "textarea", rows: 8, required: true, hint: "Plain text: leave an empty line between paragraphs. HTML: paste your code, e.g. &lt;h2&gt;Live jazz&lt;/h2&gt; &lt;p&gt;Friday 8pm&lt;/p&gt;. Scripts, forms and event handlers are removed for safety. Use full https:// addresses for images and links. Every email gets your name, address and an Unsubscribe link automatically — test it first!" },
        { k: "button_label", label: "Button text (optional)", placeholder: "e.g. Reserve a table", half: true },
        { k: "button_link", label: "Button opens", type: "link", half: true },
        { k: "test_me", label: `Only send a test to me (${me.email}) — nothing goes to guests`, type: "checkbox", def: true },
      ],
      onSave: async (d) => {
        const link = absLink(d.button_link);
        if (d.button_label && !link) throw new Error("Please choose where the button opens (and add the website address in “Edit” next to the website name if it is missing).");
        if (d.test_me) {
          await sendFn({ test_to: me.email, site: SITE, subject: d.subject, body: d.body, button_label: d.button_label, button_link: link, is_html: d.format === "html" });
          toast(`Test sent to ${me.email}. Check your inbox (and spam).`); return;
        }
        const n = d.audience === "all" ? "everyone on the list and past guests" : `${rows.length} subscriber${rows.length === 1 ? "" : "s"}`;
        if (!(await confirmBox(`Send “${d.subject}” to ${n}? This cannot be taken back.`, "Send now"))) throw new Error("Cancelled. Nothing was sent.");
        const c = await q(sb.from("campaigns").insert({ site: SITE, subject: d.subject, body: d.body, button_label: d.button_label, button_link: link, audience: d.audience, is_html: d.format === "html", created_by: me.email, status: "sending" }).select().single());
        try { const r = await sendFn({ id: c.id }); toast(`Sent to ${r.sent} ${r.sent === 1 ? "person" : "people"}${r.failed ? `, ${r.failed} failed` : ""} ✓`); }
        catch (err) { await sb.from("campaigns").update({ status: "failed", error: String(err.message).slice(0, 300) }).eq("id", c.id); route(); throw err; }
        route();
      },
    });
    v.querySelector("tbody")?.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return; const r = rows[b.dataset.i];
      if (!(await confirmBox(`Remove ${r.email} from the mailing list?`, "Remove"))) return;
      try { await q(sb.from("subscribers").delete().eq("id", r.id)); toast("Removed"); route(); } catch (err) { toast(nice(err), true); }
    });
  };

  /* ---------- Team & invites ---------- */
  const ROLE_INFO = {
    owner: "Everything, including team members and roles",
    manager: "Content, reservations, restaurant info, mailing list; can invite editors",
    editor: "Menu, slides, events, gallery, team, reviews, requests and reservations",
  };
  VIEWS.team = async (v) => {
    const [staff, invites] = await Promise.all([
      q(sb.from("staff").select("*").order("created_at")),
      q(sb.from("invites").select("*").is("used_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })),
    ]);
    const roles = isOwner() ? ["editor", "manager", "owner"] : ["editor"];
    const link = (t) => pageUrl("join.html?invite=" + t);
    v.innerHTML = top("Team & invites", "Invite people with a link. They open it, create their own password, and get access.") + `
      <div class="card"><h2>Invite someone</h2>
        <form id="invF"><div class="grid2">
          <label class="field"><span>Role</span><select name="role">${roles.map((r) => `<option value="${r}">${r[0].toUpperCase() + r.slice(1)}</option>`).join("")}</select><small id="roleInfo">${ROLE_INFO[roles[0]]}</small></label>
          <label class="field"><span>Link valid for</span><select name="days"><option value="1">1 day</option><option value="3">3 days</option><option value="7" selected>7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
        </div>
        <label class="field"><span>Their email (optional)</span><input name="email" type="email" placeholder="If set, only this email can use the link" /></label>
        <label class="field"><span>Note (optional)</span><input name="note" placeholder="e.g. New host — Maria" /></label>
        <button class="btn primary" id="invB">Create invite link</button></form>
        <div id="invOut"></div>
      </div>
      <div class="card"><h2>Team members (${staff.length})</h2><div class="list" id="staffL">${staff.map((s, i) => `
        <div class="row-item"><div class="row-main"><div class="row-title">${esc(s.full_name || s.email)} ${s.user_id === me.user_id ? '<span class="pill">you</span>' : ""}</div><div class="row-sub">${esc(s.email)} · joined ${new Date(s.created_at).toLocaleDateString()}</div></div>
          <div class="row-acts">${isOwner() && s.user_id !== me.user_id
            ? `<select data-role="${i}" style="width:auto">${["owner", "manager", "editor"].map((r) => `<option ${r === s.role ? "selected" : ""}>${r}</option>`).join("")}</select><button class="btn sm danger" data-rm="${i}">Remove</button>`
            : `<span class="role ${s.role}">${s.role}</span>`}</div></div>`).join("")}</div></div>
      <div class="card"><h2>Pending invite links (${invites.length})</h2><div class="list" id="invL">${invites.length ? invites.map((iv, i) => `
        <div class="row-item"><div class="row-main"><div class="row-title"><span class="role ${iv.role}">${iv.role}</span> ${esc(iv.note || iv.email || "Invite link")}</div><div class="row-sub">${iv.email ? "For " + esc(iv.email) + " · " : ""}expires ${new Date(iv.expires_at).toLocaleString()}</div></div>
          <div class="row-acts"><button class="btn sm" data-cp="${i}">Copy link</button><button class="btn sm danger" data-rv="${i}">Revoke</button></div></div>`).join("") : `<div class="empty">No open invites.</div>`}</div></div>`;

    $("#invF").role.onchange = (e) => ($("#roleInfo").textContent = ROLE_INFO[e.target.value]);
    $("#invF").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target; $("#invB").disabled = true;
      try {
        const token = await q(sb.rpc("create_invite", { p_role: f.role.value, p_email: f.email.value.trim(), p_days: +f.days.value, p_note: f.note.value.trim() }));
        const url = link(token);
        const subject = encodeURIComponent("Your invite to the Ember & Olive admin panel");
        const body = encodeURIComponent(`Hi!\n\nYou've been invited to help manage the Ember & Olive Kitchen & Bar website as ${f.role.value}.\n\nOpen this link to create your password:\n${url}\n\nThe link expires in ${f.days.value} day(s).`);
        $("#invOut").innerHTML = `<div class="invite-box"><b>Invite link created ✓</b> Send it to the person — they'll create their own password.
          <div class="copyrow"><input readonly value="${esc(url)}" id="invUrl" /><button class="btn" id="cpy">Copy</button></div>
          <div class="toolbar" style="margin:10px 0 0"><a class="btn sm" href="mailto:${esc(f.email.value.trim())}?subject=${subject}&body=${body}">Send by email</a>
          <a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${body}">Send via WhatsApp</a></div></div>`;
        $("#cpy").onclick = () => copy(url);
        toast("Invite link created"); f.reset(); $("#roleInfo").textContent = ROLE_INFO[roles[0]];
      } catch (err) { toast(nice(err), true); }
      finally { $("#invB").disabled = false; }
    };
    $("#invL").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.cp) copy(link(invites[b.dataset.cp].token));
      if (b.dataset.rv) { if (!(await confirmBox("Revoke this invite link? It will stop working.", "Revoke"))) return; try { await q(sb.from("invites").delete().eq("id", invites[b.dataset.rv].id)); toast("Invite revoked"); route(); } catch (err) { toast(nice(err), true); } }
    };
    $("#staffL").onchange = async (e) => {
      const s = e.target.closest("select[data-role]"); if (!s) return; const p = staff[s.dataset.role];
      try { await q(sb.from("staff").update({ role: s.value }).eq("user_id", p.user_id)); toast(`${p.full_name || p.email} is now ${s.value}`); } catch (err) { toast(nice(err), true); route(); }
    };
    $("#staffL").onclick = async (e) => {
      const b = e.target.closest("button[data-rm]"); if (!b) return; const p = staff[b.dataset.rm];
      if (!(await confirmBox(`Remove ${p.full_name || p.email} from the team? They will lose access to the admin panel.`, "Remove"))) return;
      try { await q(sb.from("staff").delete().eq("user_id", p.user_id)); toast("Removed from team"); route(); } catch (err) { toast(nice(err), true); }
    };
  };

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("Link copied"); }
    catch { const i = document.createElement("input"); i.value = text; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); toast("Link copied"); }
  }

  /* ---------- My account ---------- */
  VIEWS.account = async (v) => {
    v.innerHTML = top("My account", `${esc(me.email)} · <span class="role ${me.role}">${me.role}</span>`) + `
      <div class="card"><h2>Your name</h2><form id="nameF" style="max-width:420px"><label class="field"><span>Name shown to the team</span><input name="n" value="${esc(me.full_name)}" /></label><button class="btn primary">Save name</button></form></div>
      <div class="card"><h2>Change password</h2><form id="pwF" style="max-width:420px">
        <label class="field"><span>New password</span><input name="p1" type="password" minlength="8" required autocomplete="new-password" /></label>
        <label class="field"><span>Repeat new password</span><input name="p2" type="password" minlength="8" required autocomplete="new-password" /></label>
        <button class="btn primary">Update password</button><p class="msg" id="pwM"></p></form></div>
      <div class="card" id="mfaCard"><h2>Two-step login (2FA)${tip("After your password, you also type a 6-digit code from an app on your phone. Even if someone learns your password, they cannot log in without your phone.")}</h2><div class="spinner" style="margin:10px 0"></div></div>`;
    mfaCard();
    $("#nameF").onsubmit = async (e) => {
      e.preventDefault(); const n = e.target.n.value.trim();
      try { await q(sb.from("staff").update({ full_name: n }).eq("user_id", me.user_id)); me.full_name = n; toast("Name saved"); renderShell(); route(); } catch (err) { toast(nice(err), true); }
    };
    $("#pwF").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, m = $("#pwM");
      if (f.p1.value.length < 8) { m.className = "msg err"; m.textContent = "Use at least 8 characters."; return; }
      if (f.p1.value !== f.p2.value) { m.className = "msg err"; m.textContent = "The two passwords don't match."; return; }
      const { error } = await sb.auth.updateUser({ password: f.p1.value });
      m.className = "msg " + (error ? "err" : "ok"); m.textContent = error ? nice(error) : "Password updated ✓"; if (!error) f.reset();
    };
  };

  async function mfaCard() {
    const box = $("#mfaCard"); if (!box) return;
    const draw = (html) => { const c = $("#mfaCard"); if (c) c.innerHTML = `<h2>Two-step login (2FA)${tip("After your password, you also type a 6-digit code from an app on your phone. Even if someone learns your password, they cannot log in without your phone.")}</h2>` + html; };
    let fs;
    try { fs = await sb.auth.mfa.listFactors(); if (fs.error) throw fs.error; } catch (err) { draw(`<p class="msg err">${esc(nice(err))}</p><p class="hint">Two-step login may be switched off in your Supabase project (Authentication → Sign In / Providers → Multi-Factor).</p>`); return; }
    const on = (fs.data.totp || [])[0];
    if (on) {
      draw(`<p style="margin:0 0 12px"><span class="pill confirmed">On</span> Your account asks for a code from your authenticator app every time you log in.</p><button class="btn danger" id="mfaOff">Turn off two-step login</button><p class="msg" id="mfaM"></p>`);
      $("#mfaOff").onclick = async () => {
        if (!(await confirmBox("Turn off two-step login? Your account will be protected by the password only.", "Turn off"))) return;
        const { error } = await sb.auth.mfa.unenroll({ factorId: on.id });
        if (error) { $("#mfaM").className = "msg err"; $("#mfaM").textContent = nice(error); return; }
        toast("Two-step login is off"); mfaCard();
      };
      return;
    }
    draw(`<p style="margin:0 0 12px">Not turned on. Protect this account with a code from your phone.</p><button class="btn primary" id="mfaOn">Turn on two-step login</button><p class="msg" id="mfaM"></p>`);
    $("#mfaOn").onclick = async () => {
      // remove half-finished attempts first
      for (const f of (fs.data.all || []).filter((x) => x.status !== "verified")) { try { await sb.auth.mfa.unenroll({ factorId: f.id }); } catch (e) {} }
      const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator " + new Date().toISOString().slice(0, 10) });
      if (error) { $("#mfaM").className = "msg err"; $("#mfaM").textContent = nice(error); return; }
      draw(`<ol class="setup-steps"><li>Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or Authy).</li>
        <li>In the app choose <b>Add account</b> and scan this picture:<div style="margin:12px 0"><img id="mfaQr" alt="QR code for your authenticator app" src="${esc(data.totp.qr_code)}" style="width:190px;height:190px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:8px" /></div>
          <small>Cannot scan? Type this key into the app instead:<br><code id="mfaSecret" style="user-select:all;word-break:break-all">${esc(data.totp.secret)}</code></small></li>
        <li>Type the 6-digit code that the app shows now:</li></ol>
        <form id="mfaV" style="max-width:300px"><label class="field"><span>6-digit code</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required /></label>
        <div style="display:flex;gap:8px"><button class="btn primary">Turn on</button><button class="btn" type="button" id="mfaCancel">Cancel</button></div><p class="msg" id="mfaM"></p></form>`);
      $("#mfaCancel").onclick = async () => { try { await sb.auth.mfa.unenroll({ factorId: data.id }); } catch (e) {} mfaCard(); };
      $("#mfaV").onsubmit = async (e) => {
        e.preventDefault(); const m = $("#mfaM");
        try {
          const ch = await sb.auth.mfa.challenge({ factorId: data.id }); if (ch.error) throw ch.error;
          const vr = await sb.auth.mfa.verify({ factorId: data.id, challengeId: ch.data.id, code: e.target.code.value.replace(/\s/g, "") }); if (vr.error) throw vr.error;
          toast("Two-step login is on ✓ From now on you will be asked for a code when you log in."); mfaCard();
        } catch (err) { m.className = "msg err"; m.textContent = /invalid|expired/i.test(err.message || "") ? "That code is not right or has expired. Wait for the next code and try again." : nice(err); }
      };
    };
  }

  /* ============================ BOOT ============================ */
  async function boot() {
    if (!configured || !sb) { root.innerHTML = notConfiguredHTML(); return; }
    const { data } = await sb.auth.getSession();
    session = data.session;
    try { if (session) localStorage.setItem("sola_staff", "1"); } catch (e) {}   // the public websites do not count visits made by logged-in staff
    if (!session) return renderLogin();
    // left the computer for too long (even with the browser closed)? log out
    const last = readLast();
    if (last && Date.now() - last >= IDLE_MS) { try { await sb.auth.signOut(); } catch (e) {} session = null; try { localStorage.removeItem(IDLE_KEY); } catch (e) {} return renderLogin("You were logged out because there was no activity for " + Math.round(IDLE_MS / 60000) + " minutes."); }
    // two-step login: password is right, but the code from the authenticator app is still needed
    // if this check fails we do NOT let the person in (the database also refuses everything without the code)
    let aal = null;
    try { aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); } catch (e) { aal = { error: e }; }
    if (!aal || aal.error || !aal.data) {
      authShell(`<h1>Connection problem</h1><p class="msg err">We could not check your two-step login. Please try again.</p><button class="btn primary block" id="retry">Try again</button> <button class="btn block" id="out">Log out</button>`);
      $("#retry").onclick = () => location.reload();
      $("#out").onclick = async () => { try { await sb.auth.signOut(); } catch (e) {} location.reload(); };
      return;
    }
    if (aal.data.nextLevel === "aal2" && aal.data.currentLevel !== "aal2") return renderMfa();
    const { data: row, error } = await sb.from("staff").select("*").eq("user_id", session.user.id).maybeSingle();
    if (error) { authShell(`<h1>Connection problem</h1><p class="msg err">${esc(nice(error))}</p><p class="hint">Did you run <code>supabase/setup.sql</code>?</p><button class="btn block" id="out">Log out</button>`); $("#out").onclick = logout; return; }
    if (!row) return renderNoAccess();
    me = row;
    startIdle();
    await loadSites();
    await refreshHidden();
    renderShell();
    route();
  }

  window.addEventListener("hashchange", route);
  if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT" && me) { stopIdle(); me = null; renderLogin(); } });
  boot();
})();
