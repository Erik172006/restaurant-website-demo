-- Extra website: Saltwater Oyster & Grill (site id: saltwater)
-- Run once in the Supabase SQL Editor AFTER the main setup.

-- =====================================================================
--  Starter content (only added when the tables are empty)
-- =====================================================================
insert into public.sites(slug, name) values ('saltwater', 'Saltwater Oyster & Grill') on conflict (slug) do nothing;
insert into public.settings(site, data) values ('saltwater', '{"name":"Saltwater Oyster & Grill","short_name":"Saltwater","tagline":"Fresh from the dock. Simply done.","intro":"A coastal oyster bar and grill on the pier — raw bar classics, wood-grilled fish and a relaxed dockside evening.","about_title":"The catch of the day, straight from the pier","about_text":"Saltwater is a casual coastal kitchen where the boats come in a few steps from our door. We shuck oysters to order, grill the day''s catch over hardwood and keep the menu short and seasonal.\n\nPull up a stool at the raw bar, take a table on the deck, and watch the sun go down over the water.","phone":"+1 555-010-0177","email":"hello@saltwater.example","address":"100 Pier Road, Pelican Bay, FL 33001","maps_link":"","hours":"Wednesday – Monday: 4:00 PM – 10:00 PM\nTuesday: Closed","price_range":"$25–60 per person","features":"Waterfront deck seating\nRaw bar\nCraft beer & wine\nHigh chairs & kids'' menu","announcement":"Demo restaurant · Open Wednesday – Monday, 4–10 PM · Reservations 555-010-0177","announcement_active":true,"google_rating":"","google_reviews":"","facebook_rating":"","facebook_reviews":"","facebook_url":"","tripadvisor_url":"","instagram_url":"","award":"","menu_notes":"An 18% gratuity may be added to parties of 6 or more.\nKids'' menu available.\nConsuming raw or undercooked seafood may increase your risk of foodborne illness.","reservation_url":"","reservation_embed":false,"reservation_note":"Reservations are confirmed by email or phone. For parties larger than 8, please call us."}'::jsonb)
  on conflict (site) do nothing;

do $seed$
declare c bigint;
begin
  if not exists (select 1 from public.slides where site = 'saltwater') then
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('saltwater', 'Fresh from the dock. Simply done.', 'An oyster bar and grill on the pier at Pelican Bay.', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=75', 'Reserve a table', '#reserve', 1, true);
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('saltwater', 'Shucked to order', 'Oysters, shrimp and chilled seafood towers from the raw bar.', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1600&q=75', 'See the menu', '#menu', 2, true);
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('saltwater', 'Cold beer, crisp wine', 'Local craft beer, easy white wines and sunset cocktails.', 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1600&q=75', 'Explore the menu', '#menu', 3, true);
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('saltwater', 'Dinner on the deck', 'Waterfront tables, a sea breeze and live music on Saturdays.', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=75', 'Plan your visit', '#visit', 4, true);
  end if;

  if not exists (select 1 from public.menu_categories where site = 'saltwater') then
    insert into public.menu_categories(site, name, description, sort) values ('saltwater', 'Raw Bar', 'Shucked to order.', 1) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Oysters on the Half Shell', 'Half dozen, mignonette, cocktail sauce, lemon.', 18, array['gluten-free','signature']::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Oysters, Dozen', 'Chef''s selection, mignonette, horseradish.', 34, array['gluten-free']::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Jumbo Shrimp Cocktail', 'Five poached shrimp, house cocktail sauce.', 17, array['gluten-free']::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Tuna Crudo', 'Yellowfin tuna, citrus, jalapeño, sea salt, olive oil.', 19, array['gluten-free']::text[], 4, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Seafood Tower', 'Oysters, shrimp, crab claws, tuna crudo, sauces.', 68, array['signature']::text[], 5, '');
    insert into public.menu_categories(site, name, description, sort) values ('saltwater', 'Small Plates', '', 2) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Clam Chowder', 'Creamy New England style, oyster crackers.', 10, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Crispy Calamari', 'Lemon aioli, pickled peppers, parsley.', 15, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Crab Cakes', 'Lump crab, remoulade, shaved fennel.', 18, array[]::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Smoked Fish Dip', 'House-smoked fish, crackers, pickled onion.', 13, array[]::text[], 4, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Charred Octopus', 'Fingerling potatoes, chorizo oil, lemon.', 19, array['gluten-free']::text[], 5, '');
    insert into public.menu_categories(site, name, description, sort) values ('saltwater', 'From the Grill', 'Wood-grilled over hardwood.', 3) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Catch of the Day', 'Ask your server — grilled with lemon butter and herbs.', 34, array['gluten-free']::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Grilled Salmon', 'Citrus glaze, summer greens, roasted potatoes.', 30, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Whole Grilled Snapper', 'Garlic, herbs, lemon, charred scallion.', 38, array['gluten-free']::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Garlic Butter Shrimp', 'Grilled shrimp, garlic butter, rice pilaf.', 28, array[]::text[], 4, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Grilled Chicken', 'Herb-marinated chicken breast, seasonal vegetables.', 24, array[]::text[], 5, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Grilled Vegetable Plate', 'Seasonal vegetables, romesco, almonds.', 21, array['vegan']::text[], 6, '');
    insert into public.menu_categories(site, name, description, sort) values ('saltwater', 'Baskets & Sandwiches', '', 4) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Fish & Chips', 'Beer-battered cod, fries, slaw, tartar sauce.', 21, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Fried Shrimp Basket', 'Crispy shrimp, fries, cocktail sauce.', 22, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Lobster Roll', 'Butter-poached lobster, toasted brioche, chips.', 32, array['signature']::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Grouper Sandwich', 'Grilled or blackened, lettuce, tomato, tartar sauce.', 20, array[]::text[], 4, '');
    insert into public.menu_categories(site, name, description, sort) values ('saltwater', 'Sides', '', 5) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Fries', '', 6, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Coleslaw', '', 5, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Grilled Corn', '', 6, array['vegetarian']::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Garlic Green Beans', '', 7, array['vegan']::text[], 4, '');
    insert into public.menu_categories(site, name, description, sort) values ('saltwater', 'Desserts', '', 6) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Key Lime Pie', 'Graham crust, whipped cream.', 9, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Chocolate Pot de Crème', 'Sea salt, whipped cream.', 9, array['gluten-free']::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('saltwater', c, 'Seasonal Sorbet', 'Ask your server for today''s flavors.', 7, array['vegan']::text[], 3, '');
  end if;

  if not exists (select 1 from public.events where site = 'saltwater') then
    insert into public.events(site, title, event_date, event_time, description, image_url) values ('saltwater', 'Live Music Saturdays', null, 'Saturdays, evening', 'Live music on the deck every Saturday night. Call us for this week''s lineup.', 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=75');
    insert into public.events(site, title, event_date, event_time, description, image_url) values ('saltwater', 'Private Parties & Groups', null, 'Wed – Mon', 'Celebrating something? We host birthdays, rehearsal dinners and group dinners on the deck. Call us to plan your menu.', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=75');
  end if;

  if not exists (select 1 from public.gallery where site = 'saltwater') then
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=75', 'Dinner at Saltwater', 1);
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=900&q=75', 'The bar', 2);
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=75', 'From the grill', 3);
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=75', 'The deck', 4);
  end if;
end $seed$;
