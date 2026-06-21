-- AI Exam Conductor - Row Level Security Policies
-- Run this AFTER 001_initial_schema.sql

-- ============================================================
-- HELPER FUNCTION: get current user's role from profiles
-- ============================================================
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT get_current_user_role() = 'admin';
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics             ENABLE ROW LEVEL SECURITY;
ALTER TABLE subtopics          ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_options   ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempt_answers    ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_scores       ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions      ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PROFILES POLICIES
-- ============================================================
-- Users can read their own profile
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (user_id = auth.uid());

-- Users can update their own profile (name only - not role)
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND role = (SELECT role FROM profiles WHERE user_id = auth.uid()));

-- Admins can read all profiles
CREATE POLICY "profiles_select_admin" ON profiles
  FOR SELECT USING (is_admin());

-- Admins can update all profiles
CREATE POLICY "profiles_update_admin" ON profiles
  FOR UPDATE USING (is_admin());

-- Service role can insert profiles (triggered by signup)
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- ============================================================
-- TOPICS POLICIES
-- ============================================================
-- Authenticated users can read active topics
CREATE POLICY "topics_select_active" ON topics
  FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = TRUE);

-- Admins can read all topics (including inactive)
CREATE POLICY "topics_select_admin" ON topics
  FOR SELECT USING (is_admin());

-- Admins can insert topics
CREATE POLICY "topics_insert_admin" ON topics
  FOR INSERT WITH CHECK (is_admin());

-- Admins can update topics
CREATE POLICY "topics_update_admin" ON topics
  FOR UPDATE USING (is_admin());

-- Admins can delete topics (only if no exam history)
CREATE POLICY "topics_delete_admin" ON topics
  FOR DELETE USING (is_admin());

-- ============================================================
-- SUBTOPICS POLICIES
-- ============================================================
CREATE POLICY "subtopics_select_authenticated" ON subtopics
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "subtopics_insert_admin" ON subtopics
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "subtopics_update_admin" ON subtopics
  FOR UPDATE USING (is_admin());

CREATE POLICY "subtopics_delete_admin" ON subtopics
  FOR DELETE USING (is_admin());

-- ============================================================
-- QUESTIONS POLICIES
-- ============================================================
-- Authenticated users can read active questions for exam
CREATE POLICY "questions_select_active" ON questions
  FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = TRUE);

-- Admins can read all questions
CREATE POLICY "questions_select_admin" ON questions
  FOR SELECT USING (is_admin());

-- Admins can insert questions
CREATE POLICY "questions_insert_admin" ON questions
  FOR INSERT WITH CHECK (is_admin());

-- Admins can update questions
CREATE POLICY "questions_update_admin" ON questions
  FOR UPDATE USING (is_admin());

-- Admins can delete questions (that have no attempt history)
CREATE POLICY "questions_delete_admin" ON questions
  FOR DELETE USING (is_admin());

-- ============================================================
-- QUESTION OPTIONS POLICIES
-- ============================================================
CREATE POLICY "question_options_select_authenticated" ON question_options
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "question_options_insert_admin" ON question_options
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "question_options_update_admin" ON question_options
  FOR UPDATE USING (is_admin());

CREATE POLICY "question_options_delete_admin" ON question_options
  FOR DELETE USING (is_admin());

-- ============================================================
-- LEARNING RESOURCES POLICIES
-- ============================================================
CREATE POLICY "learning_resources_select_authenticated" ON learning_resources
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "learning_resources_insert_admin" ON learning_resources
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "learning_resources_update_admin" ON learning_resources
  FOR UPDATE USING (is_admin());

CREATE POLICY "learning_resources_delete_admin" ON learning_resources
  FOR DELETE USING (is_admin());

-- ============================================================
-- EXAM ATTEMPTS POLICIES
-- ============================================================
-- Users see only their own attempts
CREATE POLICY "exam_attempts_select_own" ON exam_attempts
  FOR SELECT USING (user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- Users can insert their own attempts
CREATE POLICY "exam_attempts_insert_own" ON exam_attempts
  FOR INSERT WITH CHECK (user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- Users can update their own in-progress attempts
CREATE POLICY "exam_attempts_update_own" ON exam_attempts
  FOR UPDATE USING (user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- Admins can read all attempts
CREATE POLICY "exam_attempts_select_admin" ON exam_attempts
  FOR SELECT USING (is_admin());

-- ============================================================
-- ATTEMPT ANSWERS POLICIES
-- ============================================================
-- Users see answers for their own attempts
CREATE POLICY "attempt_answers_select_own" ON attempt_answers
  FOR SELECT USING (
    attempt_id IN (
      SELECT id FROM exam_attempts
      WHERE user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- Users can insert answers for their own attempts
CREATE POLICY "attempt_answers_insert_own" ON attempt_answers
  FOR INSERT WITH CHECK (
    attempt_id IN (
      SELECT id FROM exam_attempts
      WHERE user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- Admins can read all answers
CREATE POLICY "attempt_answers_select_admin" ON attempt_answers
  FOR SELECT USING (is_admin());

-- ============================================================
-- TOPIC SCORES POLICIES
-- ============================================================
CREATE POLICY "topic_scores_select_own" ON topic_scores
  FOR SELECT USING (
    attempt_id IN (
      SELECT id FROM exam_attempts
      WHERE user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "topic_scores_insert_own" ON topic_scores
  FOR INSERT WITH CHECK (
    attempt_id IN (
      SELECT id FROM exam_attempts
      WHERE user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "topic_scores_select_admin" ON topic_scores
  FOR SELECT USING (is_admin());

-- ============================================================
-- USER SESSIONS POLICIES
-- ============================================================
CREATE POLICY "user_sessions_select_own" ON user_sessions
  FOR SELECT USING (user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "user_sessions_insert_own" ON user_sessions
  FOR INSERT WITH CHECK (user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "user_sessions_update_own" ON user_sessions
  FOR UPDATE USING (user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "user_sessions_select_admin" ON user_sessions
  FOR SELECT USING (is_admin());
