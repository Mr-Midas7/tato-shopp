# 🏍️ Rider Motorparts — Appointment Scheduling System

A professional, modern web-based motorcycle appointment scheduling system with a parts & accessories showcase, built with vanilla HTML/CSS/JS and Supabase as the backend database. Fully static — deployable anywhere (Vercel, GitHub Pages, any static host).

---

## ✨ Features

- **4-Step Booking Form** — Customer info → Motorcycle → Service → Schedule
- **Service Showcase** — Filter by Repair, Upgrade, Accessories, Maintenance
- **Parts & Products Catalog** — Showcases motorparts with pricing and stock
- **Booking Lookup** — Track appointment status by reference or email
- **Testimonials** — Customer reviews from Supabase
- **Yellow Industrial Theme** — Bold, high-contrast dark design
- **Fully Responsive** — Mobile-first design
- **Supabase Backend** — Real-time data, RLS policies, auto booking refs, direct client-side reads/writes
- **Deploy-Ready** — Static site, works on Vercel or any static host out of the box

---

## ⚠️ Known limitations

- **Testimonials management & Customer Feedback admin pages are built but not linked in the sidebar.** All the JS logic (`renderTestimonials`, `renderFeedback`, add/edit/archive, etc.) is fully implemented in `js/admin.js`, but there's no `<div class="page" id="page-testimonials">` / `id="page-feedback">` markup or sidebar nav item wired up in `admin.html` yet, so these pages can't currently be reached by clicking around the admin panel. The code is defensive (it no-ops instead of crashing if you trigger it, e.g. via Archive Inventory restoring an archived testimonial), but if you want a working Testimonials/Feedback UI, that markup + nav item still needs to be built — happy to do that on request.
- The **Pit Crew Roster** (mechanics/duty schedule) page had the same problem — it was fully built but missing from the sidebar — and has been fixed as part of this audit.

---

## 🚀 Quick Start

### 1. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a **New Project**
3. Once created, go to **SQL Editor**
4. **Brand new project?** Paste and run the entire contents of `supabase/schema.sql` (creates every table, RLS policy, and seed data in one go).
   **Upgrading an existing database from an earlier version of this project?** Run `supabase/migration.sql` instead — it's idempotent and only adds what's missing (columns, tables, RLS policies), without touching your existing data.
5. Go to **Project Settings → API**
6. Copy your **Project URL** and **anon/public** key

### 2. Configure the App

Open `js/config.js` and replace the placeholder values:

```js
const SUPABASE_URL = 'https://your-project-id.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-public-key-here';
```

### 3. Run Locally

```bash
npm install
npm run dev
# Opens at http://localhost:3000
```

---

## 🌐 Deploy to Vercel

1. Push your project to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Under **Environment Variables**, add:
   - `SUPABASE_URL` = your Supabase project URL
   - `SUPABASE_ANON_KEY` = your anon key
5. Click **Deploy**

> **Note:** The `vercel.json` is already configured for static site deployment. Any other static host (GitHub Pages, Cloudflare Pages, S3, etc.) works the same way — there's no server-side code to deploy.

---

## 📁 Project Structure

```
rider-motorparts/
├── index.html                          # Main HTML
├── admin.html                          # Admin dashboard
├── admin-login.html                    # Admin login
├── css/
│   ├── site/                           # Public site styles (split from the old style.css)
│   │   ├── base.css                    # Variables, reset, scrollbar, loader
│   │   ├── nav.css                     # Top navigation bar
│   │   ├── hero.css                    # Hero banner + marquee
│   │   ├── layout.css                  # Shared containers/sections + base buttons
│   │   ├── shop.css                    # Services/Parts tabs, filters, grids
│   │   ├── about.css                   # "Visit Us" + "Why Us"
│   │   ├── booking.css                 # Multi-step booking form
│   │   ├── lookup.css                  # Booking lookup + cancel button
│   │   ├── footer.css
│   │   └── misc.css                    # Toast, spinner, animations, responsive
│   └── admin/                          # Admin panel styles (split from the old admin.css)
│       ├── base.css                    # Variables, reset
│       ├── layout.css                  # Sidebar, topbar, content area
│       ├── components.css              # Stat cards, table, badges, buttons, filters
│       ├── modal.css                   # Add/edit modal + image picker
│       ├── notifications.css           # 🔔 bell panel
│       ├── archive-inventory.css       # 📦 archive panel
│       ├── reports.css                 # Export dropdown, KPIs, charts, date picker
│       ├── misc.css                    # Toast, utilities, responsive
│       ├── schedule.css                # Operation Management tabs, time slots, calendar
│       ├── mechanics.css               # Pit Crew Roster extras
│       ├── customers.css               # Customer bookings drawer
│       └── pricing.css                 # Price Management page + locked-price display
├── js/
│   ├── config.js                       # Supabase config (shared)
│   ├── site/                           # Public site logic (split from the old app.js)
│   │   ├── core.js                     # State, formatting utils, navbar, scroll-reveal
│   │   ├── availability.js             # Schedule blocks + live time-slot refresh
│   │   ├── mechanics.js                # On-duty mechanic picker
│   │   ├── services.js                 # Services showcase + booking-form selector
│   │   ├── products.js                 # Parts & accessories showcase
│   │   ├── motorcycle-data.js          # Brand → model cascade
│   │   ├── booking-form.js             # Multi-step navigation, validation, summary
│   │   ├── booking-submit.js           # Inserts appointment into Supabase directly
│   │   ├── booking-lookup.js           # Reference lookup + cancel booking
│   │   └── init.js                     # Bootstraps initial data loads — load LAST
│   └── admin/                          # Admin dashboard logic (split from the old admin.js)
│       ├── core.js                     # Auth guard, state (S), utils, nav, modal, init
│       ├── notifications.js            # 🔔 new-appointment alerts (Realtime)
│       ├── archive-inventory.js        # 📦 restore / permanently delete
│       ├── dashboard.js                # KPI cards + charts
│       ├── appointments.js             # List, status, detail modal, archive
│       ├── shop.js                     # Services & Products (+ image picker)
│       ├── pricing.js                  # Price Management — the only place prices change
│       ├── customers.js                # Derived customer list + drawer
│       ├── testimonials.js             # Not yet linked in sidebar — see Known limitations
│       ├── schedule.js                 # Schedule Blocks tab + mini calendar
│       ├── reports.js                  # Period filters, KPIs, charts, CSV/PDF export
│       ├── feedback.js                 # Not yet linked in sidebar — see Known limitations
│       └── mechanics.js                # Pit Crew Roster tab + duty schedule
├── supabase/
│   ├── schema.sql                      # Full DB schema, RLS policies + seed data (fresh installs)
│   └── migration.sql                   # Catch-up migration for existing databases (idempotent)
├── vercel.json                         # Vercel deployment config
├── package.json
└── .env.example                        # Environment variable template
```

Both `css/` and `js/` used to be single monolithic files (`style.css`, `admin.css`, `app.js`, `admin.js`) — they're now split by feature so it's easier to find and edit any one piece without scrolling through thousands of lines. Nothing else changed: no build step, no bundler, still plain `<link>`/`<script>` tags, everything still runs directly in the browser. Two rules if you add new files:
- **CSS load order matters** for the few places where two files style the same selector — keep new `<link>` tags in roughly the position they'd have occupied in the old single file.
- **JS load order barely matters** — functions are only ever called later (inside event handlers or after `initApp()`/`init()` runs), not at parse time — with one exception: `js/site/init.js` and `js/admin/core.js` (which contains `initApp()`) should stay first/last as shown above, since they kick off the initial data loads and need every other file's functions already defined.

---

## 🔔 Notifications

Supabase is used purely as the data store here — there's no email-sending backend. The only notifications in the app are **admin-facing, in the browser**: the 🔔 bell in the admin panel topbar listens for new appointments in real time (via a Supabase Realtime subscription on the `appointments` table) and alerts whoever's logged into the admin panel. Customers aren't emailed at any point — they get their booking reference on the confirmation screen and can look it up any time on the public site.

---

## 🗄️ Database Tables

| Table | Description |
|-------|-------------|
| `appointments` | Booking records with auto-generated reference codes |
| `services` | Available services (repair, upgrade, accessories, maintenance) |
| `products` | Parts and accessories showcase |
| `testimonials` | Customer reviews |
| `mechanics` | Pit crew roster |
| `mechanic_schedules` | Which mechanic is on duty which day |
| `schedule_blocks` | Blocked days/times customers can't book |
| `price_history` | Audit log for every price change — see Price Management below |

**Storage:** `schema.sql` / `migration.sql` also create a public Storage bucket named `shop-images`. In Shop Management, adding or editing a product or service lets the admin either paste an image URL or upload a file directly — uploads go to this bucket and the resulting public URL is saved to that record's `image_url` column.

---

## 💲 Price Management

Prices only change from one place: the **Price Management** page (sidebar, right under Shop). It lists every service and product with its current price, search/filter by name or type, and an "Edit Price" action that opens a small modal — enter the new amount, optionally note why, save. Every change writes a row to `price_history` (old price, new price, note, timestamp), shown in a "Recent Price Changes" table right on the same page.

Shop Management's Add/Edit modal still sets a **starting** price when a service or product is first created — that's not really an edit, there has to be *some* price on a new record. But once that record exists, the price field in Shop Management is replaced with a read-only display and a "Change in Price Management" link — there's no way to alter an existing price from anywhere else in the admin panel.

---

## 🎨 Design System

| Token | Value |
|-------|-------|
| Primary | `#FFD000` (Yellow) |
| Background | `#0A0A0A` (Deep Black) |
| Surface | `#181818` |
| Text | `#F0F0F0` |
| Font Display | Bebas Neue |
| Font Body | Barlow |
| Font Condensed | Barlow Condensed |

---

## 📞 Contact Info (Placeholder)

Update in `index.html` footer:
- Address: 123 Riders Ave., Quezon City, Metro Manila
- Phone: (02) 8888-RIDE
- Email: hello@ridermotorparts.ph
- Hours: Mon–Sat: 8AM–6PM | Sun: 9AM–3PM

---

## 📄 License

MIT — Built for Rider Motorparts 🏍️
