# Ember & Olive Kitchen & Bar — Demo Website + Admin Panel

A modern DEMO website for **Ember & Olive Kitchen & Bar** (a fictional restaurant — 250 Harbor Street, Bayview, FL) with an admin panel where staff can manage the menu, slides, events, photos, reservations and restaurant info.

**Everything runs on free services:**

| Part | Service | Cost |
|---|---|---|
| Website hosting | **GitHub Pages** | Free |
| Database, logins, photo storage | **Supabase** (free plan: 500 MB database, 1 GB photos, 50,000 users) | Free |

---

## What's inside

```
index.html              ← the public website
assets/css/style.css    ← website design
assets/js/config.js     ← ⭐ the ONLY file you edit (your Supabase keys)
assets/js/site.js       ← website logic (slider, menu, booking form…)
assets/js/data.js       ← starter content (used until Supabase is connected)
admin/index.html        ← admin panel  →  yoursite/admin/
admin/join.html         ← invite-link page (new staff create their password here)
admin/reset.html        ← "forgot password" page
supabase/setup.sql      ← ⭐ paste this into Supabase once (creates everything)
```

**Website sections:** full-screen photo slider · Our story · full dinner menu with category tabs + search · Chef's favorites · Wine bar · Events · Photo gallery with lightbox · Ratings & press · Online reservation form · Map, hours & contact · Mailing-list signup.

**Admin panel:** Dashboard · Reservations (confirm / decline / done) · Menu (add/edit dishes, prices, photos, labels, "sold out", reorder) · Home slides · Events · Gallery · Restaurant info (hours, phone, about text, announcement bar) · Mailing list (export CSV) · Team & invite links · My account (change password).

**Roles:**

| Role | Can do |
|---|---|
| **Owner** | Everything, including adding/removing people and changing roles |
| **Manager** | Content, reservations, restaurant info, mailing list; can invite **editors** |
| **Editor** | Menu, slides, events, gallery, and reservations |

---

## Step 1: Put the website on GitHub (about 5 minutes)

1. Go to **github.com**, log in, click **+** (top right) → **New repository**.
2. Name it, e.g. `ember-olive`. Choose **Public**. Click **Create repository**.
3. On the new empty repository page, click **"uploading an existing file"**.
4. Unzip `ember-olive.zip` on your computer. Open the `ember-olive` folder, select **everything inside it** (the `admin`, `assets`, `supabase`, `tools` folders and all the files), and drag it into the GitHub page.
   - ⚠️ Drag the **contents** of the folder, not the folder itself. `index.html` must be at the top level of the repository.
5. Click **Commit changes**.
6. Go to **Settings → Pages** (left menu). Under **Branch** choose `main` and `/ (root)` → **Save**.
7. Wait 1–2 minutes and refresh. GitHub shows your address:
   **`https://YOUR-USERNAME.github.io/ember-olive/`**

✅ The website now works with the built-in menu and info. Next we connect the admin panel.

> Prefer the command line? From inside the unzipped folder:
> ```bash
> git init && git add . && git commit -m "Ember & Olive website"
> git branch -M main
> git remote add origin https://github.com/YOUR-USERNAME/ember-olive.git
> git push -u origin main
> ```

---

## Step 2: Create the free database (Supabase), about 5 minutes

1. Go to **supabase.com** → **Start your project** → sign in with your GitHub account.
2. **New project**. Name: `ember-olive`. Create a strong database password (save it somewhere). Region: **East US** (closest to Florida). Plan: **Free**. Click **Create**, then wait about 2 minutes.
3. In the left menu open **SQL Editor** → **New query**.
4. Open the file `supabase/setup.sql`, copy **all** of it, paste it into the editor, and click **Run**.
   You should see **"Success. No rows returned"**. This creates the tables, the security rules, the photo storage and the full Ember & Olive menu.

---

## Step 3: Connect the website to the database

1. In Supabase click **Connect** (top of the project page), or go to **Project Settings** (gear icon) → **Data API** / **API Keys**.
2. Copy two values:
   - **Project URL**, which looks like `https://abcdefgh.supabase.co`
   - the **anon public** key, a long text starting with `eyJ…`
     (On the **API Keys** page it's under the **"Legacy API keys"** tab. Use this one, not the `sb_publishable_…` key.)
3. On GitHub, open `assets/js/config.js` → click the ✏️ pencil (Edit) and fill them in:
   ```js
   window.SOLA_CONFIG = {
     SUPABASE_URL: "https://abcdefgh.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGciOi....",
   };
   ```
4. Click **Commit changes**. Wait about 1 minute for GitHub Pages to update.

> 🔒 The **anon** key is meant to be public. The database rules protect everything.
> **Never** paste the `service_role` / secret key into any file.

---

## Step 4: Login settings in Supabase (2 minutes)

In Supabase open **Authentication → URL Configuration**:

- **Site URL:** `https://YOUR-USERNAME.github.io/ember-olive/admin/`
- **Redirect URLs** → **Add URL:** `https://YOUR-USERNAME.github.io/ember-olive/**`

Then open **Authentication → Sign In / Providers → Email** (or **Providers → Email**):

- Keep **Email** enabled.
- **Recommended:** turn **OFF "Confirm email"**. Invited staff can then log in right after creating their password.
  (If you leave it on, people must click a confirmation email first. That also works, but Supabase's free email sending is limited to a few emails per hour.)

> Is it safe to leave sign-up open? Yes. Anyone can create an account, but an account **without an invite gets zero access**. Only people who join with an invite link (or the first owner) can see or change anything.

---

## Step 5: Create the owner account (you)

1. Open **`https://YOUR-USERNAME.github.io/ember-olive/admin/`**
2. Click **"New installation? Create the owner account →"** (or open `…/admin/join.html?setup=1`).
3. Enter your name, email and a password. You're now the **Owner**. 🎉

This works **only once**. After the first owner exists, nobody else can use the setup page.

---

## Step 6: Invite your team with a link

1. Admin panel → **Team & invites**.
2. Choose a **role** (Editor / Manager / Owner) and how long the link stays valid. Optionally enter their email so only that person can use it.
3. Click **Create invite link**, then **Copy**, or send it with **Send by email** or **WhatsApp**.
4. The person opens the link → enters their name, email and **creates their own password** → they're in.

- Each link works **once** and expires automatically.
- You can **revoke** unused links, **change roles** or **remove** people at any time.
- Forgot password? On the login page click **Forgot password?** to get a reset email.

---

## Daily use

| I want to… | Go to |
|---|---|
| Add a new dish / change a price | **Menu** → *+ Add dish* or *Edit* |
| Mark a dish as sold out tonight | **Menu** → *Sold out* button on the dish |
| Put a dish in "Chef's favorites" | Edit the dish → Labels: add `signature` |
| Change the big home-page photos | **Home slides** |
| Announce a holiday closing | **Restaurant info** → *Announcement bar* |
| Add live music night / wine tasting | **Events** (past events hide automatically) |
| Upload restaurant photos | **Gallery** → *+ Add photo* → *Upload photo* |
| See booking requests | **Reservations** → *Confirm* / *Decline* |
| Change opening hours or phone | **Restaurant info** → *Contact & hours* |

Uploaded photos are resized automatically. **Tip:** replace the starter stock photos with real photos of Ember & Olive's dishes and dining room. That makes the biggest difference.

---

## Optional: use your own domain

In GitHub: **Settings → Pages → Custom domain**, then add a **CNAME** record at your domain provider, and add the new address to Supabase (**Authentication → URL Configuration**).

---

## Good to know

- **Free Supabase projects pause after 7 days with no activity.** A normal restaurant site with visitors stays active. If it pauses, log in to supabase.com and click **Restore**.
- If Supabase can't be reached, the website shows the built-in menu automatically, so it never goes blank.
- Reservations sent through the form are **requests**. Staff confirm them by phone or email.
- Changing the starter content in `assets/js/data.js`? Run `node tools/make-setup.js` to rebuild `supabase/setup.sql`. Only needed for a brand-new database.

---

## Optional: automatic confirmation emails

When staff press **Confirm** on a reservation, the guest gets an email. Free, using Brevo (300 emails/day) and a Supabase Edge Function.

1. Create a free account at **brevo.com**. Under **Senders, Domains & Dedicated IPs → Senders**, add and verify your sender address (e.g. hello@yourdomain.com or any Gmail address for a demo).
2. In Brevo open **SMTP & API → API Keys → Generate a new API key** and copy it.
3. In Supabase run `supabase/fix-permissions.sql` once (adds the email column and permissions).
4. Supabase → **Edge Functions → Deploy a new function → Via Editor**. Name it `send-confirmation`, paste the code from `supabase/functions/send-confirmation/index.ts`, and **Deploy**.
5. Supabase → **Edge Functions → Secrets** → add `BREVO_API_KEY` (your key) and `SENDER_EMAIL` (the verified address).

---

## Several websites in one admin panel

One Supabase project can hold many websites. Each website has an id (`SITE` in its `assets/js/config.js`), and every menu item, slide, event, photo, reservation and subscriber belongs to one website.

- In the admin panel, use the **website switcher** at the top of the left menu. The owner can **+ Add website** and **Edit** its name and address.
- A new website's public pages are a separate GitHub repository (a copy of this site) whose `config.js` has the same Supabase URL and anon key and its own `SITE` id.
- `supabase/schema.sql` is safe to re-run — it upgrades an existing single-site database.
- To load starter content for another website: `node tools/make-setup.js <site-id> <path-to-its-data.js> "<Website name>" supabase/add-<site-id>.sql`, then run that file in the SQL Editor.

## Newer features (admin panel)

- **Header menu** (Design → Header menu): change, add, remove and reorder the top menu items and the header button. Each item opens a page, a block on a page, or any web address.
- **Activity & rollback**: every saved change is recorded per website. Undo one change, or restore the website to how it was before a moment. Needs `supabase/saltwater-upgrade.sql` (or `setup.sql` on a new database).
- **Mailing list & messages**: write and send news, event invitations and promotions to your subscribers. Needs the `send-campaign` Edge Function (Supabase → Edge Functions → Deploy a new function, paste `supabase/functions/send-campaign/index.ts`) and the same two secrets as `send-confirmation` (BREVO_API_KEY, SENDER_EMAIL).
- **Clean addresses**: Ember & Olive opens at `/about-us/`, `/menu/`, `/events/` … After changing `index.html`, run `python3 tools/build-ember-pages.py` to refresh those folders.
- **Page layout & looks for Ember & Olive**: Design → Page layout & looks lists the sections of the one-page site. Show or hide each one, move it up or down, choose a background (standard / warm tint / dark) and edit its small line, heading and text. Put *stars* around words in a heading to make them gold italic. Sections that are hidden disappear from the header menu too.

## resmio (or any outside booking system)
In resmio: Settings → Integrations → Widgets & newsletter → Booking widget. Design it there, copy the **iframe** code (or only its `src` address). In the admin: Restaurant info → Menu & reservations → paste it into "Outside booking system". The booking window then shows on the Reserve page of the website.
