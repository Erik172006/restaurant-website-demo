/* Ember & Olive: the sections of the page, their order and looks.
   One copy lives in the website (assets/js/) and one in the admin panel (admin/layout-meta-classic.js). */
window.EMBER_LAYOUT = {
  multi: ["textblock", "cta", "gallerystrip"],
  pages: {
    home: { label: "The page (all sections)", url: "", def: [{ w: "hero" }, { w: "marquee" }, { w: "glance" }, { w: "about" }, { w: "experience" }, { w: "menu" }, { w: "signatures" }, { w: "wine" }, { w: "events" }, { w: "gallery" }, { w: "reviews" }, { w: "faq" }, { w: "reserve" }, { w: "visit" }] },
  },
  looks: [["std", "Standard"], ["tint", "Warm tint"], ["dark", "Dark"]],
  widgets: {
    hero: { sel: "#top", label: "Photo slider", desc: "The big rotating photos at the top. Photos, headlines and buttons are edited in “Home slides”.", fields: {} },
    marquee: { sel: ".marquee", label: "Scrolling words strip", desc: "A moving line of short phrases under the slider.", fields: {} },
    glance: { sel: "#glance", label: "Quick facts strip", desc: "Hours, address, booking and good-to-know in four boxes.", fields: {} },
    about: { sel: "#about", label: "Our story", desc: "Two photos, your story, highlights and numbers.", looks: 1,
      map: { eyebrow: ".eyebrow" }, fields: { eyebrow: { label: "Small line above the heading", def: "Our story" } } },
    experience: { sel: "#experience", label: "The experience", desc: "Cards that describe an evening with you.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2", text: ".lede" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "The Ember & Olive experience" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "What makes an evening *at Ember & Olive*", long: 1 },
        text: { label: "Text under the heading", def: "A neighborhood kitchen with Mediterranean roots, a bar built around citrus and herbs, and an easy harbor-town pace.", long: 1 } } },
    menu: { sel: "#menu", label: "Menu", desc: "The full menu with tabs and search.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2", text: ".lede" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Dinner menu" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Seasonal plates, *made to share*", long: 1 },
        text: { label: "Text under the heading", def: "Greek, Lebanese, Turkish and Italian classics — cooked over fire and made to share.", long: 1 } } },
    signatures: { sel: "#signatures", label: "Chef's favorites", desc: "Dark strip with the dishes tagged “signature” in Menu.",
      map: { eyebrow: ".eyebrow", title: "h2" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Chef's favorites" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Plates our regulars *come back for*", long: 1 } } },
    wine: { sel: "#wine", label: "Bar banner", desc: "A photo banner about the bar, with one button.",
      map: { eyebrow: ".eyebrow", title: "h2", text: ".band-inner > p:not(.eyebrow)", btn: ".btn", link: ".btn" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "The bar" },
        title: { label: "Heading (put *stars* around words to make them gold italic; a new line starts a new row)", def: "Pull up a stool.\n*We'll pour something wonderful.*", long: 1 },
        text: { label: "Text", def: "Old-world bottles, easy-going reds for the patio, and a glass to match every plate. Ask your server for a pairing.", long: 1 },
        btn: { label: "Button text (empty = no button)", def: "Book your evening" },
        link: { label: "Button goes to", def: "#reserve", link: 1 } } },
    events: { sel: "#events", label: "Events", desc: "Upcoming events from “Events”.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "What's on" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Events & *evenings*", long: 1 } } },
    gallery: { sel: "#gallery", label: "Gallery", desc: "Photos from “Gallery” with a full-screen viewer.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Gallery" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "A look *inside*", long: 1 } } },
    reviews: { sel: "#reviews", label: "Guests & reviews", desc: "Rating cards (Google, Facebook, award) from Restaurant info → Reviews & links.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Guests & reviews" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "What guests *are saying*", long: 1 } } },
    faq: { sel: "#faq", label: "Questions & answers", desc: "Common questions. Edit them in Restaurant info → Questions & answers.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2", text: ".lede" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Good to know" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Before you *visit*", long: 1 },
        text: { label: "Text under the heading", def: "Quick answers to what guests ask us most. Anything else, just call.", long: 1 } } },
    reserve: { sel: "#reserve", label: "Reservation form", desc: "The booking form. Bookings arrive in Reservations.",
      map: { eyebrow: ".eyebrow", title: "h2" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Reservations" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Save your *table*", long: 1 } } },
    visit: { sel: "#visit", label: "Visit us (hours, address, map)", desc: "Opening hours, contact details and a map, from Restaurant info.", looks: 1,
      map: { eyebrow: ".eyebrow", title: "h2" }, fields: {
        eyebrow: { label: "Small line above the heading", def: "Visit us" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "On Harbor Street, *steps from the water*", long: 1 } } },
    textblock: { extra: 1, label: "Text block", desc: "Your own heading and text, with an optional button. Add as many as you like.", looks: 1,
      fields: {
        eyebrow: { label: "Small line above the heading (empty = none)", def: "A note from us" },
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Something *we'd like you to know*", long: 1 },
        text: { label: "Text", def: "Write anything you like here: a seasonal message, a house rule, news about the kitchen.", long: 1 },
        btn: { label: "Button text (empty = no button)", def: "" },
        link: { label: "Button goes to", def: "#reserve", link: 1 } } },
    cta: { extra: 1, label: "Call-to-action banner", desc: "A centred banner with a headline and up to two buttons. Add as many as you like.", looks: 1,
      fields: {
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "Dinner is *better* together", long: 1 },
        text: { label: "Text", def: "Book a table, plan a celebration, or send a gift to someone special.", long: 1 },
        btn: { label: "Button 1 text (empty = no button)", def: "Reserve a table" },
        link: { label: "Button 1 goes to", def: "#reserve", link: 1 },
        btn2: { label: "Button 2 text (empty = no button)", def: "See the menu" },
        link2: { label: "Button 2 goes to", def: "#menu", link: 1 } } },
    gallerystrip: { extra: 1, label: "Photo strip", desc: "A row of photos from “Gallery” with a button. Add as many as you like.", looks: 1,
      fields: {
        title: { label: "Heading (put *stars* around words to make them gold italic)", def: "A *glimpse* of the evening", long: 1 },
        btn: { label: "Button text (empty = no button)", def: "See all photos" },
        link: { label: "Button goes to", def: "#gallery", link: 1 } } },
  },
};
// widgets that have background looks get the "looks" list as their variants
Object.values(window.EMBER_LAYOUT.widgets).forEach((w) => { if (w.looks) w.variants = window.EMBER_LAYOUT.looks; });
