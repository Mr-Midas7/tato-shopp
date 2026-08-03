-- ============================================================
-- RIDER MOTORPARTS — Catch-up migration for EXISTING databases
-- Run this ONCE in your Supabase SQL Editor.
-- Safe to re-run any number of times (fully idempotent).
--
-- If you're setting up a brand new project, don't use this file
-- — run supabase/schema.sql instead, which already includes
-- everything below.
--
-- This brings an existing database up to date with three
-- separate fixes that accumulated across recent changes:
--
-- 1. ARCHIVE FEATURE — every "delete" button in the admin panel
--    now soft-deletes (archives) instead of hard-deleting, so
--    every table needs an `archived` column, and the Archive
--    Inventory panel needs it to filter/restore/permanently
--    delete records.
--
-- 2. MISSING MECHANIC COLUMNS — the booking form lets a customer
--    pick a mechanic, and the admin panel displays that mechanic
--    throughout, but `appointments.mechanic_id` /
--    `appointments.mechanic_name` were never added to the table.
--    Every booking made with a mechanic selected was failing.
--
-- 3. MISSING RLS POLICIES — most tables only ever had a public
--    SELECT policy. There were no INSERT/UPDATE/DELETE policies
--    for services, products, testimonials, mechanics, or
--    mechanic_schedules, and no UPDATE policy at all for
--    appointments or schedule_blocks. Under Row Level Security
--    that silently blocks admin actions (editing, archiving,
--    status changes) and the customer's own "cancel my booking"
--    action. This adds the missing policies.
-- ============================================================

-- ── 1. Make sure mechanics / mechanic_schedules exist ─────────
-- (older installs may not have these tables at all yet)
CREATE TABLE IF NOT EXISTS mechanics (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  specialty VARCHAR(255),
  active BOOLEAN DEFAULT true,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mechanic_schedules (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  mechanic_id UUID REFERENCES mechanics(id) ON DELETE CASCADE,
  schedule_date DATE NOT NULL,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_mechanic_schedule_date UNIQUE (mechanic_id, schedule_date)
);

-- ── 2. Add `archived` to every table ───────────────────────────
ALTER TABLE appointments        ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;
ALTER TABLE services            ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;
ALTER TABLE products             ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;
ALTER TABLE testimonials         ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;
ALTER TABLE schedule_blocks      ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;
ALTER TABLE mechanics            ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;
ALTER TABLE mechanic_schedules   ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_appointments_archived       ON appointments(archived);
CREATE INDEX IF NOT EXISTS idx_services_archived           ON services(archived);
CREATE INDEX IF NOT EXISTS idx_products_archived           ON products(archived);
CREATE INDEX IF NOT EXISTS idx_testimonials_archived       ON testimonials(archived);
CREATE INDEX IF NOT EXISTS idx_schedule_blocks_archived    ON schedule_blocks(archived);
CREATE INDEX IF NOT EXISTS idx_mechanics_archived          ON mechanics(archived);
CREATE INDEX IF NOT EXISTS idx_mechanic_schedules_archived ON mechanic_schedules(archived);

-- ── 3. Add missing mechanic columns to appointments ────────────
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS mechanic_id UUID REFERENCES mechanics(id) ON DELETE SET NULL;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS mechanic_name VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_appointments_mechanic_id ON appointments(mechanic_id);

-- ── 4. Enable RLS everywhere (no-op if already enabled) ────────
ALTER TABLE products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE services            ENABLE ROW LEVEL SECURITY;
ALTER TABLE mechanics           ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE mechanic_schedules  ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials        ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_blocks     ENABLE ROW LEVEL SECURITY;

-- ── 5. (Re)create every policy the app needs ────────────────────
-- Postgres has no "CREATE POLICY IF NOT EXISTS", so each policy is
-- dropped first — this makes the whole file safe to re-run and
-- keeps policies in sync if this file changes in the future.

-- PRODUCTS
DROP POLICY IF EXISTS "Public read products"  ON products;
DROP POLICY IF EXISTS "Admin insert products" ON products;
DROP POLICY IF EXISTS "Admin update products" ON products;
DROP POLICY IF EXISTS "Admin delete products" ON products;
CREATE POLICY "Public read products"  ON products FOR SELECT USING (true);
CREATE POLICY "Admin insert products" ON products FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update products" ON products FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete products" ON products FOR DELETE USING (auth.role() = 'authenticated');

-- SERVICES
DROP POLICY IF EXISTS "Public read services"  ON services;
DROP POLICY IF EXISTS "Admin insert services" ON services;
DROP POLICY IF EXISTS "Admin update services" ON services;
DROP POLICY IF EXISTS "Admin delete services" ON services;
CREATE POLICY "Public read services"  ON services FOR SELECT USING (true);
CREATE POLICY "Admin insert services" ON services FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update services" ON services FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete services" ON services FOR DELETE USING (auth.role() = 'authenticated');

-- MECHANICS
DROP POLICY IF EXISTS "Public read mechanics"  ON mechanics;
DROP POLICY IF EXISTS "Admin insert mechanics" ON mechanics;
DROP POLICY IF EXISTS "Admin update mechanics" ON mechanics;
DROP POLICY IF EXISTS "Admin delete mechanics" ON mechanics;
CREATE POLICY "Public read mechanics"  ON mechanics FOR SELECT USING (true);
CREATE POLICY "Admin insert mechanics" ON mechanics FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update mechanics" ON mechanics FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete mechanics" ON mechanics FOR DELETE USING (auth.role() = 'authenticated');

-- MECHANIC_SCHEDULES
DROP POLICY IF EXISTS "Public read mechanic_schedules"  ON mechanic_schedules;
DROP POLICY IF EXISTS "Admin insert mechanic_schedules" ON mechanic_schedules;
DROP POLICY IF EXISTS "Admin update mechanic_schedules" ON mechanic_schedules;
DROP POLICY IF EXISTS "Admin delete mechanic_schedules" ON mechanic_schedules;
CREATE POLICY "Public read mechanic_schedules"  ON mechanic_schedules FOR SELECT USING (true);
CREATE POLICY "Admin insert mechanic_schedules" ON mechanic_schedules FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update mechanic_schedules" ON mechanic_schedules FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete mechanic_schedules" ON mechanic_schedules FOR DELETE USING (auth.role() = 'authenticated');

-- TESTIMONIALS
DROP POLICY IF EXISTS "Public read testimonials" ON testimonials; -- old name from the original schema
DROP POLICY IF EXISTS "Public read featured testimonials" ON testimonials;
DROP POLICY IF EXISTS "Admin read all testimonials" ON testimonials;
DROP POLICY IF EXISTS "Admin insert testimonials" ON testimonials;
DROP POLICY IF EXISTS "Admin update testimonials" ON testimonials;
DROP POLICY IF EXISTS "Admin delete testimonials" ON testimonials;
CREATE POLICY "Public read featured testimonials" ON testimonials FOR SELECT USING (featured = true);
CREATE POLICY "Admin read all testimonials"        ON testimonials FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin insert testimonials"          ON testimonials FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update testimonials"          ON testimonials FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete testimonials"          ON testimonials FOR DELETE USING (auth.role() = 'authenticated');

-- SCHEDULE_BLOCKS
DROP POLICY IF EXISTS "Public read schedule_blocks"  ON schedule_blocks;
DROP POLICY IF EXISTS "Admin insert schedule_blocks" ON schedule_blocks;
DROP POLICY IF EXISTS "Admin update schedule_blocks" ON schedule_blocks;
DROP POLICY IF EXISTS "Admin delete schedule_blocks" ON schedule_blocks;
CREATE POLICY "Public read schedule_blocks"  ON schedule_blocks FOR SELECT USING (true);
CREATE POLICY "Admin insert schedule_blocks" ON schedule_blocks FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update schedule_blocks" ON schedule_blocks FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete schedule_blocks" ON schedule_blocks FOR DELETE USING (auth.role() = 'authenticated');

-- APPOINTMENTS
DROP POLICY IF EXISTS "Public insert appointments"   ON appointments;
DROP POLICY IF EXISTS "Public read own appointment"  ON appointments; -- old name from the original schema
DROP POLICY IF EXISTS "Public read appointments"     ON appointments;
DROP POLICY IF EXISTS "Admin update appointments"    ON appointments;
DROP POLICY IF EXISTS "Public cancel appointments"   ON appointments;
DROP POLICY IF EXISTS "Admin delete appointments"    ON appointments;
CREATE POLICY "Public insert appointments" ON appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read appointments"   ON appointments FOR SELECT USING (true);
CREATE POLICY "Admin update appointments"  ON appointments FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Public cancel appointments" ON appointments FOR UPDATE
  USING (true)
  WITH CHECK (status = 'cancelled');
CREATE POLICY "Admin delete appointments" ON appointments FOR DELETE USING (auth.role() = 'authenticated');

-- ── 6. Add image_url to services (products already had this) ───
ALTER TABLE services ADD COLUMN IF NOT EXISTS image_url TEXT;

-- ── 7. Storage bucket for product/service picture uploads ──────
-- Lets the admin panel upload a file directly instead of only
-- pasting an image URL. Public bucket so uploaded images can be
-- displayed on the public site without auth.
INSERT INTO storage.buckets (id, name, public)
VALUES ('shop-images', 'shop-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read shop-images"  ON storage.objects;
DROP POLICY IF EXISTS "Admin upload shop-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin update shop-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete shop-images" ON storage.objects;
CREATE POLICY "Public read shop-images"  ON storage.objects FOR SELECT USING (bucket_id = 'shop-images');
CREATE POLICY "Admin upload shop-images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'shop-images' AND auth.role() = 'authenticated');
CREATE POLICY "Admin update shop-images" ON storage.objects FOR UPDATE USING (bucket_id = 'shop-images' AND auth.role() = 'authenticated');
CREATE POLICY "Admin delete shop-images" ON storage.objects FOR DELETE USING (bucket_id = 'shop-images' AND auth.role() = 'authenticated');

-- ── 8. Price Management module — audit trail table ──────────────
-- Every price change made from the Price Management page writes a
-- row here. Admin-only, no public access at all.
CREATE TABLE IF NOT EXISTS price_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_type VARCHAR(10) NOT NULL CHECK (item_type IN ('service', 'product')),
  item_id UUID NOT NULL,
  item_name VARCHAR(255) NOT NULL,
  old_price DECIMAL(10, 2) NOT NULL,
  new_price DECIMAL(10, 2) NOT NULL,
  note TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_price_history_item ON price_history(item_type, item_id);

ALTER TABLE price_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin read price_history"   ON price_history;
DROP POLICY IF EXISTS "Admin insert price_history" ON price_history;
CREATE POLICY "Admin read price_history"   ON price_history FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin insert price_history" ON price_history FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================================
-- Done. Everything below is unaffected by this migration and
-- already exists on any database created from an earlier
-- version of schema.sql: the booking_ref trigger and the
-- updated_at trigger.
-- ============================================================
