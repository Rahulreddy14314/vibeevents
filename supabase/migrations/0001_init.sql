-- CrewPass Database Schema, RLS, Storage, and Triggers
-- Migration: 0001_init.sql

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- ENUMS
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('volunteer', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.event_type AS ENUM ('concert', 'comic_con', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.event_status AS ENUM ('draft', 'open', 'closed', 'completed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM ('pending', 'accepted', 'waitlisted', 'rejected', 'withdrawn');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.application_day_status AS ENUM ('available', 'confirmed', 'declined');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- TABLES
-- ============================================================================

-- Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  role public.user_role NOT NULL DEFAULT 'volunteer',
  avatar_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Events
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  type public.event_type NOT NULL DEFAULT 'concert',
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  venue_map_url TEXT DEFAULT '',
  perks TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  poster_url TEXT DEFAULT '',
  banner_url TEXT DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#FF2E93',
  registration_deadline TIMESTAMPTZ NOT NULL,
  status public.event_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Event Days
CREATE TABLE IF NOT EXISTS public.event_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  day_date DATE NOT NULL,
  label TEXT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  call_time TIME NOT NULL
);

-- Event Roles
CREATE TABLE IF NOT EXISTS public.event_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  slots_total INTEGER NOT NULL DEFAULT 10 CHECK (slots_total >= 0)
);

-- Applications
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.application_status NOT NULL DEFAULT 'pending',
  assigned_role_id UUID REFERENCES public.event_roles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  dob DATE NOT NULL,
  gender TEXT NOT NULL,
  college TEXT NOT NULL,
  course TEXT NOT NULL,
  year_of_study TEXT NOT NULL,
  roll_no TEXT NOT NULL,
  city TEXT NOT NULL,
  emergency_name TEXT NOT NULL,
  emergency_phone TEXT NOT NULL,
  emergency_relation TEXT NOT NULL,
  tshirt_size TEXT NOT NULL,
  dietary TEXT NOT NULL DEFAULT 'None',
  medical_notes TEXT DEFAULT '',
  prior_experience TEXT DEFAULT '',
  why_volunteer TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  preferred_role_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  govt_id_url TEXT NOT NULL,
  college_id_url TEXT NOT NULL,
  terms_accepted BOOLEAN NOT NULL DEFAULT false,
  acknowledgement_accepted BOOLEAN NOT NULL DEFAULT false,
  e_signature TEXT NOT NULL DEFAULT '',
  accepted_at TIMESTAMPTZ,
  ip_address TEXT DEFAULT '',
  admin_notes TEXT DEFAULT '',
  admin_message TEXT DEFAULT '',
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT applications_unique_event_user UNIQUE (event_id, user_id),
  CONSTRAINT applications_terms_check CHECK (terms_accepted = true AND acknowledgement_accepted = true)
);

-- Application Days
CREATE TABLE IF NOT EXISTS public.application_days (
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  event_day_id UUID NOT NULL REFERENCES public.event_days(id) ON DELETE CASCADE,
  status public.application_day_status NOT NULL DEFAULT 'available',
  PRIMARY KEY (application_id, event_day_id)
);

-- Attendance
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  event_day_id UUID NOT NULL REFERENCES public.event_days(id) ON DELETE CASCADE,
  checked_in_at TIMESTAMPTZ,
  checked_out_at TIMESTAMPTZ,
  CONSTRAINT attendance_unique_app_day UNIQUE (application_id, event_day_id)
);

-- Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT DEFAULT '/dashboard',
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit Log
CREATE TABLE IF NOT EXISTS public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events(slug);
CREATE INDEX IF NOT EXISTS idx_event_days_event_id ON public.event_days(event_id);
CREATE INDEX IF NOT EXISTS idx_event_roles_event_id ON public.event_roles(event_id);
CREATE INDEX IF NOT EXISTS idx_applications_event_id ON public.applications(event_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Prevent non-admins from escalating their own role via profile updates
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin() AND auth.role() <> 'service_role' THEN
      RAISE EXCEPTION 'Only administrators can change user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();

-- Create profile row automatically when an auth user is inserted
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role := 'volunteer';
  v_name TEXT;
BEGIN
  IF (NEW.raw_app_meta_data ->> 'role') = 'admin' THEN
    v_role := 'admin';
  END IF;

  v_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );

  INSERT INTO public.profiles (id, full_name, email, phone, role, avatar_url)
  VALUES (
    NEW.id,
    v_name,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    v_role,
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = CASE WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Maintain timestamps on application updates
CREATE OR REPLACE FUNCTION public.handle_application_before_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status = 'accepted' AND OLD.status IS DISTINCT FROM 'accepted' THEN
    NEW.accepted_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_application_before_update ON public.applications;
CREATE TRIGGER trg_application_before_update
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_application_before_update();

-- Notification + Audit log trigger on application creation or status change
CREATE OR REPLACE FUNCTION public.handle_application_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_title TEXT;
  v_notif_title TEXT;
  v_notif_body TEXT;
  v_actor UUID;
BEGIN
  SELECT title INTO v_event_title FROM public.events WHERE id = NEW.event_id;
  v_actor := COALESCE(auth.uid(), NEW.reviewed_by, NEW.user_id);

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (
      NEW.user_id,
      'Application Received: ' || COALESCE(v_event_title, 'Event'),
      'Your volunteer application has been submitted and is pending review.',
      '/dashboard/applications/' || NEW.id::text
    );

    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, meta)
    VALUES (
      v_actor,
      'application.submitted',
      'application',
      NEW.id,
      jsonb_build_object('event_id', NEW.event_id, 'status', NEW.status)
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'accepted' THEN
        v_notif_title := 'You''re In! ' || COALESCE(v_event_title, 'Event');
        v_notif_body := 'Congrats! Your CrewPass application was accepted. Open your pass to view your role, call time, and QR check-in code.';
      WHEN 'waitlisted' THEN
        v_notif_title := 'Waitlisted: ' || COALESCE(v_event_title, 'Event');
        v_notif_body := 'You have been placed on the priority waitlist. We will notify you as soon as a crew slot opens.';
      WHEN 'rejected' THEN
        v_notif_title := 'Application Update: ' || COALESCE(v_event_title, 'Event');
        v_notif_body := 'Thank you for applying. All crew spots for this edition are filled, and we hope to see you at the next event.';
      WHEN 'withdrawn' THEN
        v_notif_title := 'Application Withdrawn';
        v_notif_body := 'Your volunteer application for ' || COALESCE(v_event_title, 'this event') || ' has been withdrawn.';
      ELSE
        v_notif_title := 'Application Status Updated';
        v_notif_body := 'Your application status is now ' || NEW.status::text || '.';
    END CASE;

    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (
      NEW.user_id,
      v_notif_title,
      v_notif_body,
      '/dashboard/applications/' || NEW.id::text
    );

    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, meta)
    VALUES (
      v_actor,
      'application.status_changed',
      'application',
      NEW.id,
      jsonb_build_object(
        'event_id', NEW.event_id,
        'from_status', OLD.status,
        'to_status', NEW.status,
        'assigned_role_id', NEW.assigned_role_id
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_application_status_change ON public.applications;
CREATE TRIGGER trg_application_status_change
  AFTER INSERT OR UPDATE OF status ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_application_status_change();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (public.is_admin() OR auth.uid() = id);

-- Events policies (public/volunteers can read non-draft events)
CREATE POLICY "Anyone can view non-draft events"
  ON public.events FOR SELECT
  USING (status IN ('open', 'closed', 'completed') OR public.is_admin());

CREATE POLICY "Admins can manage events"
  ON public.events FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Event days policies
CREATE POLICY "Anyone can view days for non-draft events"
  ON public.event_days FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_days.event_id
        AND (e.status IN ('open', 'closed', 'completed') OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage event days"
  ON public.event_days FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Event roles policies
CREATE POLICY "Anyone can view roles for non-draft events"
  ON public.event_roles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_roles.event_id
        AND (e.status IN ('open', 'closed', 'completed') OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage event roles"
  ON public.event_roles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Applications policies
CREATE POLICY "Volunteers view own applications"
  ON public.applications FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Volunteers insert own applications for open events"
  ON public.applications FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'pending'
    AND assigned_role_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id
        AND e.status = 'open'
        AND e.registration_deadline >= now()
    )
  );

CREATE POLICY "Volunteers update own pending applications"
  ON public.applications FOR UPDATE
  USING (user_id = auth.uid() AND status = 'pending')
  WITH CHECK (
    user_id = auth.uid()
    AND status IN ('pending', 'withdrawn')
    AND assigned_role_id IS NULL
    AND (
      status = 'withdrawn'
      OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id
          AND e.status = 'open'
          AND e.registration_deadline >= now()
      )
    )
  );

CREATE POLICY "Admins full access to applications"
  ON public.applications FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Application days policies
CREATE POLICY "Volunteers view own application days"
  ON public.application_days FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_days.application_id
        AND (a.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Volunteers manage own pending application days"
  ON public.application_days FOR INSERT
  WITH CHECK (
    status = 'available'
    AND EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_days.application_id
        AND a.user_id = auth.uid()
        AND a.status = 'pending'
    )
  );

CREATE POLICY "Volunteers delete own pending application days"
  ON public.application_days FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_days.application_id
        AND a.user_id = auth.uid()
        AND a.status = 'pending'
    )
  );

CREATE POLICY "Admins full access to application days"
  ON public.application_days FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Attendance policies
CREATE POLICY "Volunteers view own attendance"
  ON public.attendance FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = attendance.application_id
        AND (a.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Admins full access to attendance"
  ON public.attendance FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Notifications policies
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin());

-- Audit log policies
CREATE POLICY "Admins view audit log"
  ON public.audit_log FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins insert audit log"
  ON public.audit_log FOR INSERT
  WITH CHECK (public.is_admin());

-- ============================================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'posters',
    'posters',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
  ),
  (
    'ids',
    'ids',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Posters bucket policies (public read, admin write)
CREATE POLICY "Public read posters"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'posters');

CREATE POLICY "Admins insert posters"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'posters' AND public.is_admin());

CREATE POLICY "Admins update posters"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'posters' AND public.is_admin());

CREATE POLICY "Admins delete posters"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'posters' AND public.is_admin());

-- IDs bucket policies (private: owner folder + admin read/write)
CREATE POLICY "Owner or admin read ids"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'ids'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE POLICY "Owner or admin upload ids"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'ids'
    AND auth.uid() IS NOT NULL
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE POLICY "Owner or admin update ids"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'ids'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE POLICY "Owner or admin delete ids"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'ids'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
