// Builds supabase/setup.sql = schema.sql + starter content from assets/js/data.js
// Run with:  node tools/make-setup.js                      -> supabase/setup.sql (site "ember")
//            node tools/make-setup.js <site> <data.js> "<Site name>" <out.sql>  -> extra website seed
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

const [, , SITE = "ember", DATA = path.join(root, "assets/js/data.js"), SITE_NAME = "", OUT = ""] = process.argv;
const window = {};
new Function("window", fs.readFileSync(DATA, "utf8"))(window);
const D = window.SOLA_DEFAULT;

const q = (v) => (v === null || v === undefined ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
const arr = (a) => "array[" + (a || []).map(q).join(",") + "]::text[]";

let s = `\n-- =====================================================================\n--  Starter content (only added when the tables are empty)\n-- =====================================================================\n`;
s += `insert into public.sites(slug, name) values (${q(SITE)}, ${q(SITE_NAME || D.settings.name)}) on conflict (slug) do nothing;\n`;
s += `insert into public.settings(site, data) values (${q(SITE)}, ${q(JSON.stringify(D.settings))}::jsonb)\n  on conflict (site) do nothing;\n\n`;
s += `do $seed$\ndeclare c bigint;\nbegin\n`;

s += `  if not exists (select 1 from public.slides where site = ${q(SITE)}) then\n`;
D.slides.forEach((x) => {
  s += `    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values (${q(SITE)}, ${q(x.title)}, ${q(x.subtitle)}, ${q(x.image_url)}, ${q(x.cta_label)}, ${q(x.cta_link)}, ${x.sort}, true);\n`;
});
s += `  end if;\n\n`;

s += `  if not exists (select 1 from public.menu_categories where site = ${q(SITE)}) then\n`;
D.categories.forEach((c) => {
  s += `    insert into public.menu_categories(site, name, description, sort) values (${q(SITE)}, ${q(c.name)}, ${q(c.description)}, ${c.sort}) returning id into c;\n`;
  D.items.filter((i) => i.cat === c.key).forEach((i, n) => {
    s += `    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values (${q(SITE)}, c, ${q(i.name)}, ${q(i.description)}, ${i.price ?? "null"}, ${arr(i.tags)}, ${n + 1}, ${q(i.image_url || "")});\n`;
  });
});
s += `  end if;\n\n`;

s += `  if not exists (select 1 from public.events where site = ${q(SITE)}) then\n`;
D.events.forEach((e) => {
  s += `    insert into public.events(site, title, event_date, event_time, description, image_url) values (${q(SITE)}, ${q(e.title)}, ${e.event_date ? q(e.event_date) : "null"}, ${q(e.event_time)}, ${q(e.description)}, ${q(e.image_url)});\n`;
});
s += `  end if;\n\n`;

s += `  if not exists (select 1 from public.gallery where site = ${q(SITE)}) then\n`;
D.gallery.forEach((g, n) => {
  s += `    insert into public.gallery(site, image_url, caption, sort) values (${q(SITE)}, ${q(g.image_url)}, ${q(g.caption)}, ${n + 1});\n`;
});
s += `  end if;\n`;
if (D.team && D.team.length) {
  s += `\n  if not exists (select 1 from public.team_members where site = ${q(SITE)}) then\n`;
  D.team.forEach((m, n) => { s += `    insert into public.team_members(site, name, role, bio, image_url, sort) values (${q(SITE)}, ${q(m.name)}, ${q(m.role)}, ${q(m.bio)}, ${q(m.image_url || "")}, ${n + 1});\n`; });
  s += `  end if;\n`;
}
if (D.reviews && D.reviews.length) {
  s += `\n  if not exists (select 1 from public.reviews where site = ${q(SITE)}) then\n`;
  D.reviews.forEach((r) => { s += `    insert into public.reviews(site, name, rating, body, approved) values (${q(SITE)}, ${q(r.name)}, ${r.rating}, ${q(r.body)}, true);\n`; });
  s += `  end if;\n`;
}
s += `end $seed$;\n`;

s = "\n-- starter content is not written to the activity history\nselect set_config('app.audit_off', '1', false);\n" + s + "\nselect set_config('app.audit_off', '', false);\n";
if (OUT) {
  fs.writeFileSync(OUT, "-- Extra website: " + (SITE_NAME || D.settings.name) + " (site id: " + SITE + ")\n-- Run once in the Supabase SQL Editor AFTER the main setup.\n" + s);
  console.log("Wrote " + OUT);
} else {
  const schema = fs.readFileSync(path.join(root, "supabase/schema.sql"), "utf8");
  fs.writeFileSync(path.join(root, "supabase/setup.sql"), schema + s);
  console.log("Wrote supabase/setup.sql");
}
