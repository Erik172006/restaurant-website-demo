/* Default content for the DEMO restaurant "Ember & Olive Kitchen & Bar".
   Everything here is fictional sample content (555 phone, .example email, invented address).
   The website shows this content when Supabase is not connected yet.
   After you connect Supabase, all content is edited from the Admin panel
   (this same content is loaded into the database by supabase/setup.sql). */

const U = (id, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

window.SOLA_DEFAULT = {
  settings: {
    name: "Ember & Olive Kitchen & Bar",
    short_name: "Ember & Olive",
    tagline: "Fire-roasted. Olive-oiled. Made to share.",
    intro:
      "A Mediterranean kitchen and bar on the harbor — mezze for the table, wood-fired meats and fish, handmade pasta, and cocktails built around citrus and herbs.",
    about_title: "A little taste of the Mediterranean on Harbor Street",
    about_text:
      "Ember & Olive is a neighborhood kitchen where Greek, Lebanese, Turkish and Italian cooking meet an easy harbor-town pace. We bake our bread daily, roast over open flame, and pour wines and cocktails chosen to make every plate better.\n\nSettle in on the patio, catch live music on Fridays, and share a table of mezze with the people you love.",
    phone: "+1 555-010-0142",
    email: "hello@emberandolive.example",
    address: "250 Harbor Street, Bayview, FL 33000",
    maps_link: "",
    hours: "Tuesday – Sunday: 5:00 PM – 10:00 PM\nMonday: Closed",
    price_range: "$30–70 per person",
    features: "Patio seating\nLive music Fridays\nFull bar\nHigh chairs & children's menu",
    announcement: "Demo restaurant · Open Tuesday – Sunday, 5–10 PM · Reservations 555-010-0142",
    announcement_active: true,
    google_rating: "",
    google_reviews: "",
    facebook_rating: "",
    facebook_reviews: "",
    facebook_url: "",
    tripadvisor_url: "",
    instagram_url: "",
    award: "",
    menu_notes:
      "An 18% gratuity may be added to parties of 6 or more.\nChildren's menu available.\nPlease tell us about any allergies.",
    reservation_url: "",
    reservation_embed: false,
    reservation_note:
      "Reservations are confirmed by email or phone. For parties larger than 8, please call us.",
  },

  slides: [
    {
      title: "Fire-roasted. Olive-oiled.",
      subtitle: "A Mediterranean kitchen and bar made for sharing — on Harbor Street.",
      image_url: U("photo-1414235077428-338989a2e8c0"),
      cta_label: "Reserve a table",
      cta_link: "#reserve",
      sort: 1,
      active: true,
    },
    {
      title: "Citrus, herbs & good cocktails",
      subtitle: "Spritzes, small-batch spirits and a short, well-chosen wine list.",
      image_url: U("photo-1510812431401-41d2bd2722f3"),
      cta_label: "See the menu",
      cta_link: "#menu",
      sort: 2,
      active: true,
    },
    {
      title: "Baked daily, grilled to order",
      subtitle: "Fresh flatbread, wood-fired meats and the catch of the day.",
      image_url: U("photo-1544025162-d76694265947"),
      cta_label: "Explore the menu",
      cta_link: "#menu",
      sort: 3,
      active: true,
    },
    {
      title: "Patio nights & live music",
      subtitle: "Outdoor tables, good company and live music every Friday.",
      image_url: U("photo-1517248135467-4c7edcad34c4"),
      cta_label: "Plan your visit",
      cta_link: "#visit",
      sort: 4,
      active: true,
    },
  ],

  categories: [
    { key: "mezze", name: "Mezze", description: "Made for sharing.", sort: 1 },
    { key: "salads", name: "Salads & Soup", description: "", sort: 2 },
    { key: "fire", name: "From the Fire", description: "Grilled over open flame.", sort: 3 },
    { key: "pasta", name: "Pasta & Rice", description: "", sort: 4 },
    { key: "sides", name: "Sides", description: "", sort: 5 },
    { key: "desserts", name: "Desserts", description: "", sort: 6 },
  ],

  items: [
    { cat: "mezze", name: "Hummus & Warm Pita", description: "Chickpea, tahini, lemon, smoked paprika, olive oil.", price: 11, tags: ["vegan", "house-made"] },
    { cat: "mezze", name: "Baba Ghanoush", description: "Fire-roasted eggplant, garlic, tahini, pomegranate.", price: 12, tags: ["vegan"] },
    { cat: "mezze", name: "Whipped Feta", description: "Honey, chili flakes, toasted pistachio, grilled flatbread.", price: 13, tags: ["vegetarian"] },
    { cat: "mezze", name: "Grilled Halloumi", description: "Charred lemon, mint, honey-thyme drizzle.", price: 14, tags: ["vegetarian"] },
    { cat: "mezze", name: "Crispy Calamari", description: "Lemon aioli, pickled peppers, parsley.", price: 16 },
    { cat: "mezze", name: "Lamb Meatballs", description: "Spiced lamb, tomato-cumin sauce, yogurt, herbs.", price: 16 },
    { cat: "mezze", name: "Mezze Board", description: "Hummus, baba ghanoush, olives, dolmas, feta, flatbread.", price: 24, tags: ["signature"] },

    { cat: "salads", name: "Soup of the Day", description: "Ask your server for today's soup.", price: 8 },
    { cat: "salads", name: "Greek Salad", image_url: U("photo-1540189549336-e6e99c3679fe", 400), description: "Tomato, cucumber, red onion, olives, feta, oregano, olive oil.", price: 12, tags: ["vegetarian"] },
    { cat: "salads", name: "Fattoush", image_url: U("photo-1540189549336-e6e99c3679fe", 400), description: "Romaine, radish, mint, sumac, crisp pita, pomegranate dressing.", price: 12, tags: ["vegan"] },
    { cat: "salads", name: "Roasted Beet & Citrus", description: "Orange, goat cheese, pistachio, arugula, honey vinaigrette.", price: 13, tags: ["vegetarian"] },

    { cat: "fire", name: "Chicken Souvlaki", description: "Marinated chicken skewers, tzatziki, lemon potatoes.", price: 24 },
    { cat: "fire", name: "Lamb Kofta", description: "Spiced ground lamb, grilled onions, herb salad, garlic yogurt.", price: 27 },
    { cat: "fire", name: "Ember Rib Eye", description: "14 oz. rib eye, rosemary butter, charred broccolini.", price: 46, tags: ["signature"] },
    { cat: "fire", name: "Whole Branzino", description: "Wood-grilled, lemon, capers, olive oil, fennel salad.", price: 38 },
    { cat: "fire", name: "Catch of the Day", description: "Ask your server — grilled, with charred lemon and herbs.", price: 36 },
    { cat: "fire", name: "Grilled Vegetable Platter", description: "Seasonal vegetables, romesco, almonds, herb oil.", price: 22, tags: ["vegan"] },

    { cat: "pasta", name: "Handmade Pappardelle", image_url: U("photo-1473093295043-cdd812d0e601", 400), description: "Slow-braised lamb ragù, mint, Pecorino.", price: 26 },
    { cat: "pasta", name: "Lemon Orzo with Shrimp", description: "Garlic, white wine, lemon, dill, feta.", price: 27 },
    { cat: "pasta", name: "Saffron Seafood Rice", description: "Shrimp, mussels, calamari, saffron, peppers.", price: 32 },
    { cat: "pasta", name: "Mushroom Spanakorizo", description: "Spinach rice, wild mushrooms, dill, lemon.", price: 21, tags: ["vegan"] },

    { cat: "sides", name: "Lemon Potatoes", description: "", price: 8 },
    { cat: "sides", name: "Charred Broccolini", description: "", price: 9 },
    { cat: "sides", name: "Herbed Rice", description: "", price: 7 },
    { cat: "sides", name: "Warm Pita", description: "", price: 5 },
    { cat: "sides", name: "Marinated Olives", description: "", price: 7 },

    { cat: "desserts", name: "Baklava", description: "Pistachio, honey, orange blossom.", price: 10 },
    { cat: "desserts", name: "Greek Yogurt Panna Cotta", description: "Thyme honey, berries.", price: 10 },
    { cat: "desserts", name: "Olive Oil Cake", description: "Citrus glaze, whipped mascarpone.", price: 10 },
  ],

  events: [
    {
      title: "Live Music Fridays",
      event_date: null,
      event_time: "Fridays, evening",
      description: "Live music on the patio every Friday night. Call us for this week's lineup.",
      image_url: U("photo-1470337458703-46ad1756a187", 900),
      active: true,
    },
    {
      title: "Private Parties & Groups",
      event_date: null,
      event_time: "Tue – Sun",
      description: "Celebrating something? We host birthdays, rehearsal dinners and group dinners. Call us to plan your menu.",
      image_url: U("photo-1559339352-11d035aa65de", 900),
      active: true,
    },
  ],

  gallery: [
    { image_url: U("photo-1414235077428-338989a2e8c0", 900), caption: "Dinner at Ember & Olive" },
    { image_url: U("photo-1510812431401-41d2bd2722f3", 900), caption: "The bar" },
    { image_url: U("photo-1544025162-d76694265947", 900), caption: "From the fire" },
    { image_url: U("photo-1517248135467-4c7edcad34c4", 900), caption: "The dining room" },
    { image_url: U("photo-1473093295043-cdd812d0e601", 900), caption: "Fresh pasta" },
    { image_url: U("photo-1540189549336-e6e99c3679fe", 900), caption: "Garden-fresh salads" },
  ],
};
