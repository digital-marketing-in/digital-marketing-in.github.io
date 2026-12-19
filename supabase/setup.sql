-- ============================================================================
-- DIGITAL MARKETING — COMPLETE SUPABASE BACKEND & SECURITY SETUP
-- Run this entire script ONCE in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. OWNER REGISTRY TABLE (Only 1 Owner Account Allowed)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Owner can verify their own admin status; nobody can insert/update/delete via API
DROP POLICY IF EXISTS "Owner can view own admin record" ON public.admin_users;
CREATE POLICY "Owner can view own admin record"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Server-side Owner Check Function (Used by all RLS policies)
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- Helper function to check if logged-in user is owner (callable from Admin UI)
CREATE OR REPLACE FUNCTION public.verify_is_owner()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.is_owner();
$$;

-- 2. SITE SETTINGS (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'Digital Marketing',
  tagline TEXT NOT NULL DEFAULT 'Wedding Invitation, Shop Website and Excel Service — all in one place',
  logo_url TEXT DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT 'gopalsolanki769897@gmail.com',
  hero_title TEXT NOT NULL DEFAULT 'Modern Digital Solutions for Your Wedding, Shop & Business',
  hero_subtitle TEXT NOT NULL DEFAULT 'Wedding Invitation, Shop Website and Excel Service — all in one place. Clean, mobile-friendly designs delivered fast on Email.',
  hero_image_url TEXT DEFAULT '',
  hero_cta_text TEXT NOT NULL DEFAULT 'Order Now',
  offer_enabled BOOLEAN NOT NULL DEFAULT false,
  offer_text TEXT NOT NULL DEFAULT 'Special Festive Offer: Get instant Email support on all Wedding & Shop websites!',
  excel_title TEXT NOT NULL DEFAULT 'Professional Excel Service',
  excel_subtitle TEXT NOT NULL DEFAULT 'Accurate, clean and ready-to-use Excel files for your shop, office or business.',
  excel_price_text TEXT NOT NULL DEFAULT 'Email your details for a price quote',
  excel_note TEXT NOT NULL DEFAULT 'Note: VBA Macros work is not included.',
  excel_features JSONB NOT NULL DEFAULT '["Excel Dashboard", "Data Cleaning", "Data Entry", "Formulas & Functions", "Pivot Table", "Charts & Graphs", "Sales Report"]'::jsonb,
  footer_text TEXT NOT NULL DEFAULT '© 2026 Digital Marketing. All rights reserved.',
  color_bg TEXT NOT NULL DEFAULT '#FFFFFF',
  color_navy TEXT NOT NULL DEFAULT '#0F2143',
  color_gold TEXT NOT NULL DEFAULT '#D4AF37',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Owner can update site settings" ON public.site_settings;
CREATE POLICY "Owner can update site settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner can insert site settings" ON public.site_settings;
CREATE POLICY "Owner can insert site settings"
  ON public.site_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

-- 3. SERVICES TABLE
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  short_desc TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'sparkles',
  starting_price TEXT NOT NULL DEFAULT '',
  is_visible BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible services" ON public.services;
CREATE POLICY "Public can read visible services"
  ON public.services FOR SELECT
  TO anon, authenticated
  USING (is_visible = true OR public.is_owner());

DROP POLICY IF EXISTS "Owner can manage services" ON public.services;
CREATE POLICY "Owner can manage services"
  ON public.services FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 4. PLANS TABLE (Wedding Plans, Shop Plans, or any new service plans)
CREATE TABLE IF NOT EXISTS public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  price TEXT NOT NULL,
  badge TEXT DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible plans" ON public.plans;
CREATE POLICY "Public can read visible plans"
  ON public.plans FOR SELECT
  TO anon, authenticated
  USING (is_visible = true OR public.is_owner());

DROP POLICY IF EXISTS "Owner can manage plans" ON public.plans;
CREATE POLICY "Owner can manage plans"
  ON public.plans FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 5. DEMOS TABLE
CREATE TABLE IF NOT EXISTS public.demos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Wedding Invitation',
  image_url TEXT DEFAULT '',
  demo_url TEXT DEFAULT '',
  is_visible BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.demos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible demos" ON public.demos;
CREATE POLICY "Public can read visible demos"
  ON public.demos FOR SELECT
  TO anon, authenticated
  USING (is_visible = true OR public.is_owner());

DROP POLICY IF EXISTS "Owner can manage demos" ON public.demos;
CREATE POLICY "Owner can manage demos"
  ON public.demos FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 6. FAQS TABLE
CREATE TABLE IF NOT EXISTS public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible faqs" ON public.faqs;
CREATE POLICY "Public can read visible faqs"
  ON public.faqs FOR SELECT
  TO anon, authenticated
  USING (is_visible = true OR public.is_owner());

DROP POLICY IF EXISTS "Owner can manage faqs" ON public.faqs;
CREATE POLICY "Owner can manage faqs"
  ON public.faqs FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 7. ORDERS TABLE (Private — Only Owner Can Read/Update/Delete)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  service_name TEXT NOT NULL,
  package_name TEXT DEFAULT '',
  message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Naya' CHECK (status IN ('Naya', 'Baat ho gayi', 'Kaam ho gaya')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner can view and manage orders" ON public.orders;
CREATE POLICY "Owner can view and manage orders"
  ON public.orders FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- Spam-Protected Public Order Submission RPC (Rate-Limited + Honeypot + Validation)
CREATE OR REPLACE FUNCTION public.submit_order(
  p_name TEXT,
  p_mobile TEXT,
  p_service TEXT,
  p_package TEXT DEFAULT '',
  p_message TEXT DEFAULT '',
  p_email TEXT DEFAULT '',
  p_honeypot TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_mobile TEXT;
  v_recent_same_mobile INT;
  v_recent_global INT;
  v_order_id UUID;
BEGIN
  -- 1. Bot honeypot trap
  IF COALESCE(TRIM(p_honeypot), '') <> '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Spam detected.');
  END IF;

  -- 2. Input validation
  IF length(TRIM(COALESCE(p_name, ''))) < 2 OR length(TRIM(COALESCE(p_name, ''))) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter a valid name.');
  END IF;

  v_clean_mobile := regexp_replace(COALESCE(p_mobile, ''), '[^0-9]', '', 'g');
  IF length(v_clean_mobile) < 10 OR length(v_clean_mobile) > 13 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter a valid 10-digit mobile number.');
  END IF;

  IF length(TRIM(COALESCE(p_service, ''))) < 2 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please select a service.');
  END IF;

  -- 3. Rate limiting: max 3 orders per mobile number in 30 minutes
  SELECT COUNT(*) INTO v_recent_same_mobile
  FROM public.orders
  WHERE mobile = v_clean_mobile
    AND created_at > now() - interval '30 minutes';

  IF v_recent_same_mobile >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Too many requests from this number. Please try again after 30 minutes or email us directly.');
  END IF;

  -- 4. Global burst limit: max 25 orders in 10 minutes
  SELECT COUNT(*) INTO v_recent_global
  FROM public.orders
  WHERE created_at > now() - interval '10 minutes';

  IF v_recent_global >= 25 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Server is busy right now. Please email us directly.');
  END IF;

  -- 5. Save order
  INSERT INTO public.orders (customer_name, mobile, customer_email, service_name, package_name, message, status)
  VALUES (
    LEFT(TRIM(p_name), 100),
    v_clean_mobile,
    LEFT(TRIM(COALESCE(p_email, '')), 120),
    LEFT(TRIM(p_service), 120),
    LEFT(TRIM(COALESCE(p_package, '')), 120),
    LEFT(TRIM(COALESCE(p_message, '')), 1000),
    'Naya'
  )
  RETURNING id INTO v_order_id;

  RETURN jsonb_build_object('ok', true, 'order_id', v_order_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- 8. BACKUPS TABLE (Owner Only)
CREATE TABLE IF NOT EXISTS public.site_backups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.site_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner can manage backups" ON public.site_backups;
CREATE POLICY "Owner can manage backups"
  ON public.site_backups FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 9. BRUTE-FORCE LOGIN LOCKOUT TABLE & RPCs
CREATE TABLE IF NOT EXISTS public.login_attempts (
  email TEXT PRIMARY KEY,
  failed_count INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_attempt TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
-- No direct table policies; strictly managed via SECURITY DEFINER functions

CREATE OR REPLACE FUNCTION public.check_login_lockout(p_email TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.login_attempts%ROWTYPE;
  v_rem INT;
BEGIN
  SELECT * INTO v_row FROM public.login_attempts WHERE email = lower(TRIM(p_email));
  IF NOT FOUND THEN
    RETURN jsonb_build_object('locked', false, 'remaining_seconds', 0, 'failed_count', 0);
  END IF;

  IF v_row.locked_until IS NOT NULL AND v_row.locked_until > now() THEN
    v_rem := EXTRACT(EPOCH FROM (v_row.locked_until - now()))::INT;
    RETURN jsonb_build_object('locked', true, 'remaining_seconds', v_rem, 'failed_count', v_row.failed_count);
  END IF;

  RETURN jsonb_build_object('locked', false, 'remaining_seconds', 0, 'failed_count', v_row.failed_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.record_login_failure(p_email TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(TRIM(p_email));
  v_count INT;
  v_lock TIMESTAMPTZ := NULL;
BEGIN
  INSERT INTO public.login_attempts (email, failed_count, locked_until, last_attempt)
  VALUES (v_email, 1, NULL, now())
  ON CONFLICT (email) DO UPDATE
  SET failed_count = CASE
        WHEN public.login_attempts.last_attempt < now() - interval '30 minutes' THEN 1
        ELSE public.login_attempts.failed_count + 1
      END,
      last_attempt = now()
  RETURNING failed_count INTO v_count;

  IF v_count >= 5 THEN
    v_lock := now() + interval '15 minutes';
    UPDATE public.login_attempts SET locked_until = v_lock WHERE email = v_email;
    RETURN jsonb_build_object('locked', true, 'remaining_seconds', 900, 'failed_count', v_count);
  END IF;

  RETURN jsonb_build_object('locked', false, 'remaining_seconds', 0, 'failed_count', v_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_login_attempts(p_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_owner() THEN
    DELETE FROM public.login_attempts WHERE email = lower(TRIM(p_email));
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_login_lockout(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_login_failure(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_login_attempts(TEXT) TO authenticated;

-- 10. STORAGE BUCKET FOR ADMIN-ONLY IMAGE UPLOADS (Max 2MB, JPG/PNG/WEBP only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'studio-media',
  'studio-media',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 2097152,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public can view studio media" ON storage.objects;
CREATE POLICY "Public can view studio media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'studio-media');

DROP POLICY IF EXISTS "Owner can upload studio media" ON storage.objects;
CREATE POLICY "Owner can upload studio media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'studio-media' AND public.is_owner());

DROP POLICY IF EXISTS "Owner can update studio media" ON storage.objects;
CREATE POLICY "Owner can update studio media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'studio-media' AND public.is_owner());

DROP POLICY IF EXISTS "Owner can delete studio media" ON storage.objects;
CREATE POLICY "Owner can delete studio media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'studio-media' AND public.is_owner());

-- 11. INITIAL SEED DATA FOR DIGITAL MARKETING
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (slug, title, short_desc, icon, starting_price, sort_order) VALUES
  ('wedding', 'Wedding Invitation Website', 'Beautiful digital wedding invitation websites with photos, venue map, countdown, music and WhatsApp RSVP.', 'heart', 'Starts at ₹400', 1),
  ('shop', 'Shop Website', 'Clean, mobile-friendly website for your local shop or business with product list, timing, map and WhatsApp order button.', 'store', 'Starts at ₹999', 2),
  ('excel', 'Excel Service', 'Custom Excel dashboards, data cleaning, formulas, Pivot Tables, charts and sales reports for smooth business tracking.', 'table', 'Custom Price on Email', 3)
ON CONFLICT (slug) DO NOTHING;

-- Seed plans only if table is empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.plans LIMIT 1) THEN
    INSERT INTO public.plans (service_slug, name, price, badge, features, is_popular, sort_order) VALUES
      ('wedding', 'Basic', '₹400', '', '["1-page wedding invitation", "Couple name & photo", "Wedding date & venue details", "Google Map location link", "Live wedding countdown timer"]'::jsonb, false, 1),
      ('wedding', 'Standard', '₹800', 'Most Popular', '["Everything in Basic plan", "All wedding events schedule", "Couple photo gallery", "Background wedding music", "Direct WhatsApp RSVP button"]'::jsonb, true, 2),
      ('wedding', 'Premium', '₹1,999', 'Best Value', '["Everything in Standard plan", "Premium design & smooth animations", "Couple love story section", "Family members names section", "Save-the-date Calendar button"]'::jsonb, false, 3),
      ('shop', 'Basic', '₹999', '', '["1-page professional shop website", "Shop photos & intro", "Opening hours & timing", "Google Map shop location", "Direct Call & WhatsApp buttons"]'::jsonb, false, 4),
      ('shop', 'Standard', '₹1,999', 'Most Popular', '["Everything in Basic plan", "Products & services list", "Shop photo gallery", "Clear price list section"]'::jsonb, true, 5),
      ('shop', 'Premium', '₹2,999', 'Complete Shop', '["Everything in Standard plan", "Full categorized product catalog", "Direct WhatsApp order form", "Priority mobile optimization"]'::jsonb, false, 6);
  END IF;
END $$;

-- Seed demos only if table is empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.demos LIMIT 1) THEN
    INSERT INTO public.demos (title, category, image_url, demo_url, sort_order) VALUES
      ('Royal Wedding Invitation Demo', 'Wedding Invitation', '', '#order', 1),
      ('Local Retail Shop Website Demo', 'Shop Website', '', '#order', 2),
      ('Monthly Sales Excel Dashboard Demo', 'Excel Service', '', '#order', 3);
  END IF;
END $$;

-- Seed FAQs only if table is empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.faqs LIMIT 1) THEN
    INSERT INTO public.faqs (question, answer, sort_order) VALUES
      ('How long does it take to build a Wedding Invitation or Shop Website?', 'Usually 1 to 3 days after you share your text, photos and details on Email.', 1),
      ('Will my website work properly on mobile phones?', 'Yes, every website is designed mobile-first so guests and customers can view it easily on any smartphone.', 2),
      ('How do I share my wedding or shop details?', 'Simply fill out the order form below or tap the Email button. We will guide you step-by-step on Email.', 3),
      ('How is Excel Service pricing decided?', 'Excel work depends on your file size and requirements. Send your details on Email for a quick price quote. Note: VBA Macros work is not included.', 4),
      ('Can I see a preview before final delivery?', 'Yes, we share a live preview link so you can check everything and request small text or photo edits before final delivery.', 5);
  END IF;
END $$;


-- API PERMISSIONS (RLS policies above decide who can actually read/write)
GRANT SELECT ON public.site_settings, public.services, public.plans, public.demos, public.faqs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings, public.services, public.plans, public.demos, public.faqs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders, public.site_backups TO authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_is_owner() TO authenticated;

-- ============================================================================
-- FINAL STEP (RUN AFTER CREATING YOUR OWNER USER IN AUTHENTICATION -> USERS):
-- Replace 'YOUR_OWNER_EMAIL@gmail.com' below with your real email and run:
--
-- INSERT INTO public.admin_users (user_id, email)
-- SELECT id, email FROM auth.users WHERE email = 'YOUR_OWNER_EMAIL@gmail.com';
-- ============================================================================
