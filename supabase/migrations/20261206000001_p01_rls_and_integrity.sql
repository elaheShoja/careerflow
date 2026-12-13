-- ==============================================================================
-- CareerFlow V1.0 — RLS Policies, Immutability Guards & Timestamp Triggers
-- ==============================================================================
-- Governing Specs:
--   - CF-ARCH-FREEZE-V1.0 (Section 3: Multi-User Forward Compatibility & G01-G32)
--   - ADR-0002 (Four-Pillar Foundational Architecture)
-- Depends on: 20261126000001_p01_core_schema.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Link System `USR-XXXX` Registry to Supabase Auth (`auth.users`)
-- ------------------------------------------------------------------------------

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_users_auth_user_id ON public.users(auth_user_id);

-- Helper function resolving the authenticated caller's canonical `USR-XXXX` ID
CREATE OR REPLACE FUNCTION public.current_careerflow_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT user_id FROM public.users WHERE auth_user_id = auth.uid() AND status = 'ACTIVE' LIMIT 1; $$;

-- ------------------------------------------------------------------------------
-- 2. Automatic `updated_at` Maintenance Triggers
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_configuration_updated_at ON public.configuration;
CREATE TRIGGER trg_configuration_updated_at
  BEFORE UPDATE ON public.configuration
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_skills_updated_at ON public.skills;
CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_runtime_state_updated_at ON public.runtime_state;
CREATE TRIGGER trg_runtime_state_updated_at
  BEFORE UPDATE ON public.runtime_state
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_timestamp();

-- ------------------------------------------------------------------------------
-- 3. Append-Only Immutability Guard on `public.change_log` (Invariant G22)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prevent_change_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$ BEGIN RAISE EXCEPTION 'public.change_log is append-only (Invariant G22): \% operations are prohibited.', TG_OP; END; $$;

DROP TRIGGER IF EXISTS trg_change_log_append_only ON public.change_log;
CREATE TRIGGER trg_change_log_append_only
  BEFORE UPDATE OR DELETE ON public.change_log
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_change_log_mutation();

-- ------------------------------------------------------------------------------
-- 4. Row-Level Security (RLS) Access Policies
-- ------------------------------------------------------------------------------
-- Policy Architecture:
--   A. `service_role` (n8n workflows, AI gateway workers, server scripts) has full
--      operational access across all tables.
--   B. `authenticated` users can access only rows matching their `USR-XXXX`
--      identity (and non-secret rows in `public.configuration`).
-- ------------------------------------------------------------------------------

-- 4.1 System Tables: `users` and `configuration`
DROP POLICY IF EXISTS service_role_all_users ON public.users;
CREATE POLICY service_role_all_users
  ON public.users FOR ALL TO service_role
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS authenticated_select_own_user ON public.users;
CREATE POLICY authenticated_select_own_user
  ON public.users FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS service_role_all_configuration ON public.configuration;
CREATE POLICY service_role_all_configuration
  ON public.configuration FOR ALL TO service_role
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS authenticated_select_public_configuration ON public.configuration;
CREATE POLICY authenticated_select_public_configuration
  ON public.configuration FOR SELECT TO authenticated
  USING (is_secret = FALSE);

-- 4.2 User-Scoped Operational Tables (`sources`, `claims`, `evidence`, `gaps`,
--     `conflicts`, `career_profile`, `skills`, `representations`, `runtime_state`)
DO $$ DECLARE tbl TEXT; user_scoped_tables TEXT[] := ARRAY[ 'sources', 'claims', 'evidence', 'gaps', 'conflicts', 'career_profile', 'skills', 'representations', 'runtime_state' ]; BEGIN FOREACH tbl IN ARRAY user_scoped_tables LOOP EXECUTE format('DROP POLICY IF EXISTS service_role_all_\%I ON public.\%I;', tbl, tbl); EXECUTE format( 'CREATE POLICY service_role_all_\%I ON public.\%I FOR ALL TO service_role USING (true) WITH CHECK (true);', tbl, tbl );      EXECUTE format('DROP POLICY IF EXISTS authenticated_own_\%I ON public.\%I;', tbl, tbl); EXECUTE format( 'CREATE POLICY authenticated_own_\%I ON public.\%I FOR ALL TO authenticated USING (user_id = public.current_careerflow_user_id()) WITH CHECK (user_id = public.current_careerflow_user_id());', tbl, tbl ); END LOOP; END; $$;

-- 4.3 Append-Only Audit Ledger: `change_log` (SELECT + INSERT only for authenticated)
DROP POLICY IF EXISTS service_role_all_change_log ON public.change_log;
CREATE POLICY service_role_all_change_log
  ON public.change_log FOR ALL TO service_role
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS authenticated_select_own_change_log ON public.change_log;
CREATE POLICY authenticated_select_own_change_log
  ON public.change_log FOR SELECT TO authenticated
  USING (user_id = public.current_careerflow_user_id());

DROP POLICY IF EXISTS authenticated_insert_own_change_log ON public.change_log;
CREATE POLICY authenticated_insert_own_change_log
  ON public.change_log FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_careerflow_user_id());