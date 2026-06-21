-- 005_permissions.sql
-- Run this in the Supabase SQL Editor AFTER 004_fixes.sql
--
-- WHY THIS FILE EXISTS
-- ====================
-- PostgreSQL enforces two independent access-control layers:
--
--   1. Table privileges (GRANTs) — does this role have permission to
--      attempt SELECT / INSERT / UPDATE / DELETE on this table at all?
--      Evaluated first. Failure → 42501 "permission denied for table X".
--
--   2. Row Level Security policies — which rows within the table can the
--      role touch? Evaluated second, only if layer 1 passed.
--
-- The Supabase dashboard auto-grants privileges when tables are created
-- through its UI. Tables created via raw SQL migrations receive no
-- automatic grants. Migrations 001–004 enabled RLS and wrote correct
-- policies but omitted the GRANTs entirely, causing every authenticated
-- request to fail at layer 1 before RLS was ever evaluated.
--
-- DESIGN RULES APPLIED HERE
-- ==========================
-- authenticated  — the role used by the Supabase JS client for all
--                  requests made by logged-in users (JWT role claim).
--                  Granted only the operations each table actually needs.
--
-- anon           — the role used by unauthenticated requests.
--                  No grants: every feature in this application requires
--                  authentication. Anonymous callers only hit
--                  /auth/v1/signup and /auth/v1/token (Supabase's own
--                  auth schema); they never touch our public tables.
--
-- service_role   — bypasses RLS by design; no grants needed.
--
-- INSERT on profiles is intentionally NOT granted to authenticated.
-- The handle_new_user() trigger (004_fixes.sql) inserts profiles with
-- SECURITY DEFINER (runs as postgres). Granting INSERT to authenticated
-- would allow a logged-in user to insert an arbitrary second profile row
-- for themselves or for another user's id.

-- ============================================================
-- SCHEMA USAGE (idempotent — Supabase already grants this,
-- but explicit is better than implicit)
-- ============================================================
GRANT USAGE ON SCHEMA public TO authenticated;

-- ============================================================
-- profiles
-- ============================================================
-- SELECT  — fetchProfile(), admin user listings, RLS limits to own row
--           or all rows for admins
-- UPDATE  — profile settings (name / email), RLS limits to own row
--           or all rows for admins
-- INSERT  — intentionally omitted; handled exclusively by the
--           handle_new_user() SECURITY DEFINER trigger
-- DELETE  — intentionally omitted; profiles are not deleted via the app
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

-- ============================================================
-- topics
-- ============================================================
-- SELECT  — exam topic list (authenticated users) and admin management
-- INSERT  — admin creates topics; RLS blocks non-admins
-- UPDATE  — admin edits topics; RLS blocks non-admins
-- DELETE  — admin deletes topics; RLS blocks non-admins
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.topics TO authenticated;

-- ============================================================
-- subtopics
-- ============================================================
-- Same pattern as topics: all users read, only admins write.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subtopics TO authenticated;

-- ============================================================
-- questions
-- ============================================================
-- SELECT  — exam engine (active questions only for users), full list for admins
-- INSERT  — admin question bank management
-- UPDATE  — admin edits questions
-- DELETE  — admin deletes questions; cascade removes question_options via FK
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.questions TO authenticated;

-- ============================================================
-- question_options
-- ============================================================
-- SELECT  — exam engine reads options when presenting questions
-- INSERT  — admin creates options when creating/editing questions
-- UPDATE  — admin edits option text
-- DELETE  — admin removes options when editing questions
--           (also cascade-deleted when parent question is deleted,
--           but that cascade runs as postgres and needs no grant here)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.question_options TO authenticated;

-- ============================================================
-- learning_resources
-- ============================================================
-- All users read; only admins write. RLS enforces the split.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.learning_resources TO authenticated;

-- ============================================================
-- exam_attempts
-- ============================================================
-- SELECT  — users view their own history; admins view all
-- INSERT  — exam engine creates an attempt row at exam start
-- UPDATE  — exam engine writes score / ended_at when exam finishes
-- DELETE  — intentionally omitted; attempt history is permanent
GRANT SELECT, INSERT, UPDATE ON TABLE public.exam_attempts TO authenticated;

-- ============================================================
-- attempt_answers
-- ============================================================
-- SELECT  — users review their answers; admins view all
-- INSERT  — exam engine writes one row per answered question
-- UPDATE  — intentionally omitted; answers are written once
-- DELETE  — intentionally omitted
GRANT SELECT, INSERT ON TABLE public.attempt_answers TO authenticated;

-- ============================================================
-- topic_scores
-- ============================================================
-- SELECT  — analytics / results screen
-- INSERT  — exam engine records per-subtopic performance at exam end
-- UPDATE  — intentionally omitted; scores are written once
-- DELETE  — intentionally omitted
GRANT SELECT, INSERT ON TABLE public.topic_scores TO authenticated;

-- ============================================================
-- user_sessions
-- ============================================================
-- SELECT  — session validation in useSession hook
-- INSERT  — authService creates a session record on sign-in
-- UPDATE  — authService deactivates sessions on sign-out
-- DELETE  — intentionally omitted; sessions are deactivated not deleted
GRANT SELECT, INSERT, UPDATE ON TABLE public.user_sessions TO authenticated;

-- ============================================================
-- VERIFICATION QUERY
-- Run this after applying the migration to confirm grants are present.
-- Expected: one row per (table, privilege) combination listed above.
-- ============================================================
-- SELECT grantee, table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public'
--   AND grantee = 'authenticated'
-- ORDER BY table_name, privilege_type;
