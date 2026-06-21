-- 004_fixes.sql
-- Run this in the Supabase SQL Editor AFTER 003_seed_data.sql

-- ============================================================
-- FIX 1: Automatic profile creation via database trigger
-- ============================================================
-- Root cause of the 401: the browser client calls
--   supabase.from('profiles').insert(...)
-- immediately after signUp(). When Supabase email confirmation is
-- enabled, signUp() returns session=null, so the client has no JWT.
-- auth.uid() evaluates to null, the RLS policy
--   profiles_insert_own: user_id = auth.uid()
-- fails, and the REST API returns 401.
--
-- The correct pattern is a SECURITY DEFINER trigger on auth.users.
-- It runs with postgres privileges inside the same transaction as
-- the auth user creation, bypassing RLS entirely.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name, email, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
      SPLIT_PART(NEW.email, '@', 1)
    ),
    LOWER(TRIM(NEW.email)),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' IN ('user', 'admin')
      THEN NEW.raw_user_meta_data->>'role'
      ELSE 'user'
    END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- FIX 2: question_options — replace is_correct with option_key
-- ============================================================
-- The application uses option_key (A/B/C/D) to identify each option.
-- The initial migration used is_correct BOOLEAN which does not match
-- the TypeScript types or the application code.

DROP INDEX IF EXISTS idx_question_options_is_correct;
ALTER TABLE question_options DROP COLUMN IF EXISTS is_correct;

-- Add with a temporary default so the NOT NULL constraint is satisfied
-- on any existing rows, then remove the default.
ALTER TABLE question_options
  ADD COLUMN IF NOT EXISTS option_key TEXT NOT NULL DEFAULT 'A';
ALTER TABLE question_options
  ALTER COLUMN option_key DROP DEFAULT;

CREATE INDEX IF NOT EXISTS idx_question_options_option_key
  ON question_options(question_id, option_key);

-- ============================================================
-- FIX 3: questions — add 'short_answer' to question_type CHECK
-- ============================================================
-- The TypeScript QuestionType union includes 'short_answer' but the
-- CHECK constraint in the initial migration does not.

ALTER TABLE questions
  DROP CONSTRAINT IF EXISTS questions_question_type_check;
ALTER TABLE questions
  ADD CONSTRAINT questions_question_type_check
  CHECK (question_type IN (
    'multiple_choice', 'fill_blank', 'true_false', 'multiple_select', 'short_answer'
  ));

-- ============================================================
-- FIX 4: learning_resources — add columns present in TypeScript types
-- ============================================================
-- database.types.ts declares subtopic_id, resource_type, and is_active
-- but the initial migration does not create them.

ALTER TABLE learning_resources
  ADD COLUMN IF NOT EXISTS subtopic_id   UUID      REFERENCES subtopics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resource_type TEXT      NOT NULL DEFAULT 'link',
  ADD COLUMN IF NOT EXISTS is_active     BOOLEAN   NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_learning_resources_subtopic_id
  ON learning_resources(subtopic_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_is_active
  ON learning_resources(is_active);

-- ============================================================
-- FIX 5: subtopics — add created_by column present in TypeScript types
-- ============================================================

ALTER TABLE subtopics
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
