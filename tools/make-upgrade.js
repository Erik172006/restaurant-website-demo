// Builds supabase/saltwater-upgrade.sql: new tables + new starter content for the Saltwater site.
// node tools/make-upgrade.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const window = {};
new Function("window", fs.readFileSync(path.join(root, "../saltwater/assets/js/data.js"), "utf8"))(window);
const D = window.SOLA_DEFAULT;
const q = (v) => (v === null || v === undefined ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
let s = "-- Saltwater upgrade: new website features (team, reviews, private dining & gift cards).\n-- Run once in the Supabase SQL Editor. Safe to run again.\n\n";
s += fs.readFileSync(path.join(root, "supabase/features.sql"), "utf8");
s += "\n" + fs.readFileSync(path.join(root, "supabase/control.sql"), "utf8");
const newKeys = {}; ["private_title", "private_text", "private_capacity", "gift_text", "gift_amounts", "stat1_number", "stat1_label", "stat2_number", "stat2_label", "stat3_number", "stat3_label"].forEach((k) => (newKeys[k] = D.settings[k]));
s += "\nselect set_config('app.audit_off', '1', false);   -- starter content below is not written to the activity history\n";
s += `\n-- new text settings for the Saltwater site (keeps anything you already changed)\nupdate public.settings set data = ${q(JSON.stringify(newKeys))}::jsonb || data where site = 'saltwater';\n`;
s += `
-- second button on each Saltwater home slide (only where it is still empty)
update public.slides set cta2_label = 'Reserve a table', cta2_link = '#reserve' where site = 'saltwater' and cta2_label = '' and cta_link = '#menu';
update public.slides set cta2_label = 'See the menu', cta2_link = '#menu' where site = 'saltwater' and cta2_label = '' and cta_link <> '#menu';

-- website addresses (used by "View site" in the admin panel); only filled in where empty
update public.sites set url = 'https://erik172006.github.io/saltwater-demo/' where slug = 'saltwater' and coalesce(url, '') = '';
update public.sites set url = 'https://erik172006.github.io/restaurant-website-demo/' where slug = 'ember' and coalesce(url, '') = '';
`;
s += `\ndo $seed$\nbegin\n`;
s += `  if not exists (select 1 from public.team_members where site = 'saltwater') then\n`;
D.team.forEach((m, n) => (s += `    insert into public.team_members(site, name, role, bio, image_url, sort) values ('saltwater', ${q(m.name)}, ${q(m.role)}, ${q(m.bio)}, ${q(m.image_url)}, ${n + 1});\n`));
s += `  end if;\n  if not exists (select 1 from public.reviews where site = 'saltwater') then\n`;
D.reviews.forEach((r) => (s += `    insert into public.reviews(site, name, rating, body, approved) values ('saltwater', ${q(r.name)}, ${r.rating}, ${q(r.body)}, true);\n`));
s += `  end if;\n  if (select count(*) from public.gallery where site = 'saltwater') <= 4 then\n`;
D.gallery.slice(4).forEach((g, n) => (s += `    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', ${q(g.image_url)}, ${q(g.caption)}, ${n + 5});\n`));
s += `  end if;\nend $seed$;\n`;
s += "\nselect set_config('app.audit_off', '', false);\n";
fs.writeFileSync(path.join(root, "supabase/saltwater-upgrade.sql"), s);
console.log("wrote saltwater-upgrade.sql", s.length);
