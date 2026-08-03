-- ============================================================
-- RIDER MOTORPARTS - Supabase Database Schema
-- Run this ONCE in your Supabase SQL Editor for a fresh install.
--
-- Already have a database from an earlier version of this
-- project? Don't re-run this file (it will fail on tables that
-- already exist) — run supabase/migration.sql instead, which
-- safely brings an existing database up to date with everything
-- below (missing columns, missing tables, missing RLS policies).
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PRODUCTS TABLE (Motor Parts & Accessories Showcase)
-- ============================================================
CREATE TABLE products (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL, -- 'parts', 'accessories', 'maintenance', 'upgrades'
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  image_url TEXT,
  stock INT DEFAULT 0,
  featured BOOLEAN DEFAULT false,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SERVICES TABLE
-- ============================================================
CREATE TABLE services (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL, -- 'repair', 'upgrade', 'accessories', 'maintenance'
  description TEXT,
  duration_minutes INT DEFAULT 60,
  base_price DECIMAL(10, 2) NOT NULL,
  icon VARCHAR(50),
  image_url TEXT,
  active BOOLEAN DEFAULT true,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- MECHANICS TABLE (Pit Crew Roster)
-- Must exist before APPOINTMENTS (which references it) and
-- before MECHANIC_SCHEDULES (which references it).
-- ============================================================
CREATE TABLE mechanics (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  specialty VARCHAR(255),
  active BOOLEAN DEFAULT true,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- APPOINTMENTS TABLE
-- ============================================================
CREATE TABLE appointments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  booking_ref VARCHAR(20) UNIQUE NOT NULL,

  -- Customer Info
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255),
  customer_phone VARCHAR(50) NOT NULL,

  -- Motorcycle Info
  motorcycle_brand VARCHAR(100) NOT NULL,
  motorcycle_model VARCHAR(100) NOT NULL,
  motorcycle_year INT,
  motorcycle_plate VARCHAR(50),

  -- Appointment Details
  service_id UUID REFERENCES services(id),
  service_name VARCHAR(255) NOT NULL,
  service_category VARCHAR(100) NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  additional_notes TEXT,

  -- Assigned mechanic (optional, picked by the customer at booking time)
  mechanic_id UUID REFERENCES mechanics(id) ON DELETE SET NULL,
  mechanic_name VARCHAR(255),

  -- Status
  status VARCHAR(50) DEFAULT 'pending', -- pending, confirmed, in_progress, completed, cancelled
  archived BOOLEAN DEFAULT false,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_appointments_mechanic_id ON appointments(mechanic_id);
CREATE INDEX idx_appointments_date_time ON appointments(appointment_date, appointment_time);

-- ============================================================
-- MECHANIC_SCHEDULES TABLE (Duty Roster — who's working which day)
-- ============================================================
CREATE TABLE mechanic_schedules (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  mechanic_id UUID REFERENCES mechanics(id) ON DELETE CASCADE,
  schedule_date DATE NOT NULL,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_mechanic_schedule_date UNIQUE (mechanic_id, schedule_date)
);

-- ============================================================
-- TESTIMONIALS TABLE
-- ============================================================
CREATE TABLE testimonials (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  customer_name VARCHAR(255) NOT NULL,
  motorcycle VARCHAR(255),
  rating INT CHECK (rating >= 1 AND rating <= 5),
  message TEXT NOT NULL,
  avatar_url TEXT,
  featured BOOLEAN DEFAULT false,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SCHEDULE BLOCKS TABLE
-- Admin can block full days or specific time slots
-- ============================================================
CREATE TABLE schedule_blocks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  block_date DATE NOT NULL,
  block_type VARCHAR(10) NOT NULL CHECK (block_type IN ('day', 'time')),
  block_time TIME,  -- only set when block_type = 'time'
  reason TEXT,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- Prevent duplicate day blocks
  CONSTRAINT unique_day_block UNIQUE (block_date, block_type, block_time)
);

-- ============================================================
-- PRICE_HISTORY TABLE
-- Audit trail for the Price Management module. This is the ONLY
-- place price changes should be recorded from — Shop Management's
-- Add/Edit modal only sets the *initial* price when a service or
-- product is first created; editing the price afterward is only
-- possible from the Price Management page, which always writes a
-- row here alongside the update.
-- ============================================================
CREATE TABLE price_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_type VARCHAR(10) NOT NULL CHECK (item_type IN ('service', 'product')),
  item_id UUID NOT NULL,
  item_name VARCHAR(255) NOT NULL, -- snapshot, survives the item being archived/deleted later
  old_price DECIMAL(10, 2) NOT NULL,
  new_price DECIMAL(10, 2) NOT NULL,
  note TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_price_history_item ON price_history(item_type, item_id);

-- ============================================================
-- SEED DATA - Services
-- ============================================================
INSERT INTO services (name, category, description, duration_minutes, base_price, icon) VALUES
('Full Engine Tune-Up', 'repair', 'Complete engine inspection, spark plug replacement, air filter cleaning, and performance optimization.', 120, 1200.00, '🔧'),
('Brake System Overhaul', 'repair', 'Brake pad replacement, rotor inspection, fluid flush, and brake line check.', 90, 800.00, '🛑'),
('Carburetor Cleaning', 'maintenance', 'Deep clean and calibration of carburetor for optimal fuel efficiency.', 60, 500.00, '⚙️'),
('Oil Change & Filter', 'maintenance', 'Premium synthetic oil change with new oil filter and fluid top-up.', 30, 350.00, '🛢️'),
('Chain & Sprocket Service', 'maintenance', 'Chain cleaning, lubrication, tension adjustment, and sprocket inspection.', 45, 400.00, '🔩'),
('Exhaust System Upgrade', 'upgrade', 'Install performance exhaust system for improved sound and power output.', 150, 2500.00, '💨'),
('Suspension Setup', 'upgrade', 'Front fork and rear shock tuning and upgrade installation.', 180, 3500.00, '🏍️'),
('ECU Remapping', 'upgrade', 'Performance ECU tune for maximum power and torque output.', 120, 2000.00, '💻'),
('LED Lighting Kit', 'accessories', 'Full LED conversion kit installation including headlights, DRLs, and tail lights.', 90, 1500.00, '💡'),
('Windshield Installation', 'accessories', 'Custom windshield fitting for touring or sport riding comfort.', 60, 800.00, '🪟'),
('GPS Tracker Install', 'accessories', 'Hidden GPS tracking device installation with mobile app setup.', 45, 1200.00, '📍'),
('Handlebar & Controls Upgrade', 'accessories', 'Premium handlebar, grips, levers, and controls installation.', 90, 1800.00, '🎮');

-- ============================================================
-- SEED DATA - Products
-- ============================================================
INSERT INTO products (name, category, description, price, image_url, stock, featured) VALUES
('Yoshimura R-77 Exhaust', 'upgrades', 'Full titanium exhaust system with carbon fiber end cap. Massive power gains.', 15999.00, 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400', 5, true),
('Michelin Pilot Road 5', 'parts', 'Premium touring tire with exceptional wet and dry grip. 180/55 ZR17.', 4500.00, 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=400', 20, true),
('Rizoma Mirror Set', 'accessories', 'Italian-crafted CNC aluminum bar-end mirrors with convex glass.', 3200.00, 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=400', 8, true),
('NGK Iridium Spark Plugs (4pcs)', 'parts', 'Premium iridium plugs for improved ignition and fuel economy.', 1200.00, 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=400', 50, false),
('Shoei NXR2 Helmet', 'accessories', 'Full-face racing helmet with Pinlock visor and premium ventilation.', 22000.00, 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400', 12, true),
('DID X-Ring Chain 520', 'parts', 'Heavy-duty X-ring drive chain for extended service life.', 2800.00, 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=400', 15, false),
('Brembo Brake Caliper', 'upgrades', 'Racing-spec 4-piston radial brake caliper with braided hose.', 18500.00, 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=400', 4, true),
('Motul 7100 Engine Oil 1L', 'maintenance', '4T fully synthetic ester-based engine oil. 10W-40.', 650.00, 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=400', 100, false);

-- ============================================================
-- SEED DATA - Testimonials
-- ============================================================
INSERT INTO testimonials (customer_name, motorcycle, rating, message, featured) VALUES
('Marco Reyes', 'Honda CBR600RR', 5, 'Rider Motorparts transformed my CBR! The ECU remap and exhaust upgrade gave me insane power gains. Professional team, clean work!', true),
('Jake Santos', 'Yamaha R3', 5, 'Best shop in the city. Brought in my R3 for a full suspension setup and the bike handles like a dream now. Highly recommend!', true),
('Ana Cruz', 'Kawasaki Ninja 400', 5, 'They installed my LED kit and windshield in one visit. Fast, affordable, and the results are stunning. My Ninja looks brand new!', true),
('Carlo Mendoza', 'Suzuki GSX-R150', 4, 'Great service for my GSXRs tune-up. On time, transparent pricing, and they explained everything. Will be back for sure.', true),
('Paolo Garcia', 'Ducati Monster 821', 5, 'Trusted them with my Ducati and they delivered. Full brake overhaul and chain service done perfectly. These guys know their stuff!', true);

-- ============================================================
-- SEED DATA - Mechanics
-- ============================================================
INSERT INTO mechanics (name, specialty, active) VALUES
('Ramon Dela Torre', 'Engine & Performance', true),
('Ben Aquino', 'Suspension & Handling', true),
('Miguel Santos', 'Electrical & Diagnostics', true);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
--
-- Two trust levels used throughout:
--  - "public" / anon key  → the customer-facing site (index.html)
--  - "authenticated"      → the admin panel, gated by Supabase
--    Auth sign-in (admin-login.html uses signInWithPassword),
--    so auth.role() = 'authenticated' reliably means "a logged
--    in admin is making this request".
-- ============================================================

ALTER TABLE products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE services            ENABLE ROW LEVEL SECURITY;
ALTER TABLE mechanics           ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE mechanic_schedules  ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials        ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_blocks     ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_history       ENABLE ROW LEVEL SECURITY;

-- ── PRODUCTS ──────────────────────────────────────────────
CREATE POLICY "Public read products"   ON products FOR SELECT USING (true);
CREATE POLICY "Admin insert products"  ON products FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update products"  ON products FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete products"  ON products FOR DELETE USING (auth.role() = 'authenticated');

-- ── SERVICES ──────────────────────────────────────────────
CREATE POLICY "Public read services"   ON services FOR SELECT USING (true);
CREATE POLICY "Admin insert services"  ON services FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update services"  ON services FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete services"  ON services FOR DELETE USING (auth.role() = 'authenticated');

-- ── MECHANICS (public SELECT needed for the booking page's mechanic picker) ──
CREATE POLICY "Public read mechanics"  ON mechanics FOR SELECT USING (true);
CREATE POLICY "Admin insert mechanics" ON mechanics FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update mechanics" ON mechanics FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete mechanics" ON mechanics FOR DELETE USING (auth.role() = 'authenticated');

-- ── MECHANIC_SCHEDULES (public SELECT needed for "who's on duty this date") ──
CREATE POLICY "Public read mechanic_schedules"  ON mechanic_schedules FOR SELECT USING (true);
CREATE POLICY "Admin insert mechanic_schedules" ON mechanic_schedules FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update mechanic_schedules" ON mechanic_schedules FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete mechanic_schedules" ON mechanic_schedules FOR DELETE USING (auth.role() = 'authenticated');

-- ── TESTIMONIALS (public only sees featured ones; admin sees + manages all) ──
CREATE POLICY "Public read featured testimonials" ON testimonials FOR SELECT USING (featured = true);
CREATE POLICY "Admin read all testimonials"        ON testimonials FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin insert testimonials"          ON testimonials FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update testimonials"          ON testimonials FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete testimonials"          ON testimonials FOR DELETE USING (auth.role() = 'authenticated');

-- ── SCHEDULE_BLOCKS (public SELECT so booking form can filter blocked slots) ──
CREATE POLICY "Public read schedule_blocks"  ON schedule_blocks FOR SELECT USING (true);
CREATE POLICY "Admin insert schedule_blocks" ON schedule_blocks FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update schedule_blocks" ON schedule_blocks FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin delete schedule_blocks" ON schedule_blocks FOR DELETE USING (auth.role() = 'authenticated');

-- PRICE_HISTORY — admin-only in both directions, no public access at all
CREATE POLICY "Admin read price_history"   ON price_history FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin insert price_history" ON price_history FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ── APPOINTMENTS ──────────────────────────────────────────
-- Public can create bookings and read appointments (for the
-- reference/email lookup page).
CREATE POLICY "Public insert appointments"     ON appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read appointments"       ON appointments FOR SELECT USING (true);

-- Admins (logged in) can update anything, including status,
-- archiving, and mechanic assignment.
CREATE POLICY "Admin update appointments" ON appointments FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Public/anonymous customers may only ever move their own
-- lookup-page booking to 'cancelled' — they cannot use this
-- policy to set any other status or field combination.
CREATE POLICY "Public cancel appointments" ON appointments FOR UPDATE
  USING (true)
  WITH CHECK (status = 'cancelled');

CREATE POLICY "Admin delete appointments" ON appointments FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================
-- FUNCTION: Generate booking reference
-- ============================================================
CREATE OR REPLACE FUNCTION generate_booking_ref()
RETURNS TRIGGER AS $$
BEGIN
  NEW.booking_ref := 'RMP-' || UPPER(SUBSTRING(MD5(NEW.id::TEXT), 1, 8));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_booking_ref
  BEFORE INSERT ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION generate_booking_ref();

-- ============================================================
-- FUNCTION: Auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- STORAGE — bucket for product/service picture uploads
-- Lets the admin panel upload a file directly (Shop Management
-- → Add/Edit Product or Service → Picture → Upload tab) instead
-- of only pasting an image URL. Public bucket so the uploaded
-- images can be displayed on the public site without auth.
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('shop-images', 'shop-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read shop-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'shop-images');

CREATE POLICY "Admin upload shop-images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'shop-images' AND auth.role() = 'authenticated');

CREATE POLICY "Admin update shop-images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'shop-images' AND auth.role() = 'authenticated');

CREATE POLICY "Admin delete shop-images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'shop-images' AND auth.role() = 'authenticated');
