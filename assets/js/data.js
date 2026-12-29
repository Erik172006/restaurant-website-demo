/* Default content for the DEMO restaurant "Saltwater Oyster & Grill".
   Everything here is fictional sample content (555 phone, .example email, invented address).
   The website shows this content when Supabase is not connected yet.
   After you connect Supabase, all content is edited from the Admin panel
   (this same content is loaded into the database by supabase/setup.sql). */

const U = (id, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

window.SOLA_DEFAULT = {
  settings: {
    name: "Saltwater Oyster & Grill",
    short_name: "Saltwater",
    tagline: "Fresh from the dock. Simply done.",
    intro:
      "A coastal oyster bar and grill on the pier — raw bar classics, wood-grilled fish and a relaxed dockside evening.",
    about_title: "The catch of the day, straight from the pier",
    about_text:
      "Saltwater is a casual coastal kitchen where the boats come in a few steps from our door. We shuck oysters to order, grill the day's catch over hardwood and keep the menu short and seasonal.\n\nPull up a stool at the raw bar, take a table on the deck, and watch the sun go down over the water.",
    phone: "+1 555-010-0177",
    email: "hello@saltwater.example",
    address: "100 Pier Road, Pelican Bay, FL 33001",
    maps_link: "",
    hours: "Wednesday – Monday: 4:00 PM – 10:00 PM\nTuesday: Closed",
    price_range: "$25–60 per person",
    features: "Waterfront deck seating\nRaw bar\nCraft beer & wine\nHigh chairs & kids' menu",
    announcement: "Demo restaurant · Open Wednesday – Monday, 4–10 PM · Reservations 555-010-0177",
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
      "An 18% gratuity may be added to parties of 6 or more.\nKids' menu available.\nConsuming raw or undercooked seafood may increase your risk of foodborne illness.",
    reservation_url: "",
    reservation_embed: false,
    reservation_note:
      "Reservations are confirmed by email or phone. For parties larger than 8, please call us.",
    private_title: "Your celebration, on the water",
    private_text:
      "Our covered deck seats up to 40 guests and our raw bar can be reserved for cocktail parties of 60. Tell us about your birthday, rehearsal dinner or company dinner and we will build a menu around it.",
    private_capacity: "Seats 40 · Cocktails for 60",
    gift_text:
      "Give someone an evening of oysters, grilled fish and a table by the water. Gift cards never expire and can be used on food and drinks.",
    gift_amounts: "50, 100, 150, 250",
    stat1_number: "12", stat1_label: "Years on the pier",
    stat2_number: "6", stat2_label: "Boats we buy from",
    stat3_number: "40", stat3_label: "Seats on the deck",
  },

  slides: [
    { title: "Fresh from the dock. Simply done.", subtitle: "An oyster bar and grill on the pier at Pelican Bay.", image_url: U("photo-1414235077428-338989a2e8c0"), cta_label: "Reserve a table", cta_link: "#reserve", cta2_label: "See the menu", cta2_link: "#menu", sort: 1, active: true },
    { title: "Shucked to order", subtitle: "Oysters, shrimp and chilled seafood towers from the raw bar.", image_url: U("photo-1544025162-d76694265947"), cta_label: "See the menu", cta_link: "#menu", cta2_label: "Reserve a table", cta2_link: "#reserve", sort: 2, active: true },
    { title: "Cold beer, crisp wine", subtitle: "Local craft beer, easy white wines and sunset cocktails.", image_url: U("photo-1510812431401-41d2bd2722f3"), cta_label: "Explore the menu", cta_link: "#menu", cta2_label: "Reserve a table", cta2_link: "#reserve", sort: 3, active: true },
    { title: "Dinner on the deck", subtitle: "Waterfront tables, a sea breeze and live music on Saturdays.", image_url: U("photo-1517248135467-4c7edcad34c4"), cta_label: "Plan your visit", cta_link: "#visit", cta2_label: "Private dining", cta2_link: "#private", sort: 4, active: true },
  ],

  categories: [
    { key: "raw", name: "Raw Bar", description: "Shucked to order.", sort: 1 },
    { key: "small", name: "Small Plates", description: "", sort: 2 },
    { key: "grill", name: "From the Grill", description: "Wood-grilled over hardwood.", sort: 3 },
    { key: "baskets", name: "Baskets & Sandwiches", description: "", sort: 4 },
    { key: "sides", name: "Sides", description: "", sort: 5 },
    { key: "sweet", name: "Desserts", description: "", sort: 6 },
  ],

  items: [
    { cat: "raw", name: "Oysters on the Half Shell", description: "Half dozen, mignonette, cocktail sauce, lemon.", price: 18, tags: ["gluten-free", "signature"] },
    { cat: "raw", name: "Oysters, Dozen", description: "Chef's selection, mignonette, horseradish.", price: 34, tags: ["gluten-free"] },
    { cat: "raw", name: "Jumbo Shrimp Cocktail", description: "Five poached shrimp, house cocktail sauce.", price: 17, tags: ["gluten-free"] },
    { cat: "raw", name: "Tuna Crudo", description: "Yellowfin tuna, citrus, jalapeño, sea salt, olive oil.", price: 19, tags: ["gluten-free"] },
    { cat: "raw", name: "Seafood Tower", description: "Oysters, shrimp, crab claws, tuna crudo, sauces.", price: 68, tags: ["signature"] },

    { cat: "small", name: "Clam Chowder", description: "Creamy New England style, oyster crackers.", price: 10 },
    { cat: "small", name: "Crispy Calamari", description: "Lemon aioli, pickled peppers, parsley.", price: 15 },
    { cat: "small", name: "Crab Cakes", description: "Lump crab, remoulade, shaved fennel.", price: 18 },
    { cat: "small", name: "Smoked Fish Dip", description: "House-smoked fish, crackers, pickled onion.", price: 13 },
    { cat: "small", name: "Charred Octopus", description: "Fingerling potatoes, chorizo oil, lemon.", price: 19, tags: ["gluten-free"] },

    { cat: "grill", name: "Catch of the Day", description: "Ask your server — grilled with lemon butter and herbs.", price: 34, tags: ["gluten-free"] },
    { cat: "grill", name: "Grilled Salmon", description: "Citrus glaze, summer greens, roasted potatoes.", price: 30 },
    { cat: "grill", name: "Whole Grilled Snapper", description: "Garlic, herbs, lemon, charred scallion.", price: 38, tags: ["gluten-free"] },
    { cat: "grill", name: "Garlic Butter Shrimp", description: "Grilled shrimp, garlic butter, rice pilaf.", price: 28 },
    { cat: "grill", name: "Grilled Chicken", description: "Herb-marinated chicken breast, seasonal vegetables.", price: 24 },
    { cat: "grill", name: "Grilled Vegetable Plate", description: "Seasonal vegetables, romesco, almonds.", price: 21, tags: ["vegan"] },

    { cat: "baskets", name: "Fish & Chips", description: "Beer-battered cod, fries, slaw, tartar sauce.", price: 21 },
    { cat: "baskets", name: "Fried Shrimp Basket", description: "Crispy shrimp, fries, cocktail sauce.", price: 22 },
    { cat: "baskets", name: "Lobster Roll", description: "Butter-poached lobster, toasted brioche, chips.", price: 32, tags: ["signature"] },
    { cat: "baskets", name: "Grouper Sandwich", description: "Grilled or blackened, lettuce, tomato, tartar sauce.", price: 20 },

    { cat: "sides", name: "Fries", description: "", price: 6 },
    { cat: "sides", name: "Coleslaw", description: "", price: 5 },
    { cat: "sides", name: "Grilled Corn", description: "", price: 6, tags: ["vegetarian"] },
    { cat: "sides", name: "Garlic Green Beans", description: "", price: 7, tags: ["vegan"] },

    { cat: "sweet", name: "Key Lime Pie", description: "Graham crust, whipped cream.", price: 9 },
    { cat: "sweet", name: "Chocolate Pot de Crème", description: "Sea salt, whipped cream.", price: 9, tags: ["gluten-free"] },
    { cat: "sweet", name: "Seasonal Sorbet", description: "Ask your server for today's flavors.", price: 7, tags: ["vegan"] },
  ],

  events: [
    { title: "Live Music Saturdays", event_date: null, event_time: "Saturdays, evening", description: "Live music on the deck every Saturday night. Call us for this week's lineup.", image_url: U("photo-1470337458703-46ad1756a187", 900), active: true },
    { title: "Private Parties & Groups", event_date: null, event_time: "Wed – Mon", description: "Celebrating something? We host birthdays, rehearsal dinners and group dinners on the deck. Call us to plan your menu.", image_url: U("photo-1559339352-11d035aa65de", 900), active: true },
  ],

  team: [
    { name: "Marisol Vega", role: "Executive Chef", bio: "Raised on the Gulf coast, Marisol builds the menu around whatever the boats bring in that morning. She keeps every dish short, bright and well seasoned.", image_url: U("photo-1577219491135-ce391730fb2c", 700), sort: 1 },
    { name: "Theo Lindqvist", role: "Raw Bar Master", bio: "Theo has shucked more than a quarter of a million oysters. Ask him which ones are best tonight.", image_url: U("photo-1583394838336-acd977736f90", 700), sort: 2 },
    { name: "Priya Nair", role: "Head of Bar", bio: "Priya writes the cocktail list with citrus, herbs and sea salt, and picks wines that love shellfish.", image_url: U("photo-1580489944761-15a19d654956", 700), sort: 3 },
    { name: "Daniel Okafor", role: "General Manager", bio: "Daniel makes sure every table feels looked after, from the first drink to the last bite of key lime pie.", image_url: U("photo-1560250097-0b93528c311a", 700), sort: 4 },
  ],

  reviews: [
    { name: "Hannah R.", rating: 5, body: "The best oysters we have had on this coast. We sat on the deck as the sun went down and did not want to leave.", approved: true },
    { name: "Marcus T.", rating: 5, body: "Perfectly grilled snapper and a very kind team. We booked a private dinner for twelve and it was effortless.", approved: true },
    { name: "Elena & Paul", rating: 5, body: "Our anniversary dinner. The seafood tower, the key lime pie, the view. Everything was lovely.", approved: true },
    { name: "Josh B.", rating: 4, body: "Great lobster roll and cold beer. Come early on Saturdays, the live music fills the deck.", approved: true },
  ],

  gallery: [
    { image_url: U("photo-1414235077428-338989a2e8c0", 900), caption: "Dinner at Saltwater" },
    { image_url: U("photo-1510812431401-41d2bd2722f3", 900), caption: "The bar" },
    { image_url: U("photo-1544025162-d76694265947", 900), caption: "From the grill" },
    { image_url: U("photo-1517248135467-4c7edcad34c4", 900), caption: "The deck" },
    { image_url: U("photo-1559339352-11d035aa65de", 900), caption: "Inside" },
    { image_url: U("photo-1467003909585-2f8a72700288", 900), caption: "Grilled salmon" },
    { image_url: U("photo-1519708227418-c8fd9a32b7a2", 900), caption: "Catch of the day" },
    { image_url: U("photo-1555396273-367ea4eb4db5", 900), caption: "Evening service" },
  ],
};
