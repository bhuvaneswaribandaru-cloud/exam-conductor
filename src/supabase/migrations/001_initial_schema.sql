-- AI Exam Conductor - Initial Schema Migration
-- Run this in your Supabase SQL Editor

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- UTILITY FUNCTION: auto-update updated_at timestamp
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- TABLE: profiles
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  email        TEXT NOT NULL UNIQUE,
  role         TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email   ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role    ON profiles(role);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLE: topics
-- ============================================================
CREATE TABLE IF NOT EXISTS topics (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                   TEXT NOT NULL UNIQUE,
  description            TEXT,
  display_order          INTEGER NOT NULL DEFAULT 0,
  is_active              BOOLEAN NOT NULL DEFAULT TRUE,
  questions_per_attempt  INTEGER NOT NULL DEFAULT 10 CHECK (questions_per_attempt > 0),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by             UUID REFERENCES profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_topics_is_active     ON topics(is_active);
CREATE INDEX IF NOT EXISTS idx_topics_display_order ON topics(display_order);

CREATE TRIGGER topics_updated_at
  BEFORE UPDATE ON topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLE: subtopics
-- ============================================================
CREATE TABLE IF NOT EXISTS subtopics (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id      UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  description   TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subtopics_topic_id  ON subtopics(topic_id);
CREATE INDEX IF NOT EXISTS idx_subtopics_is_active ON subtopics(is_active);

CREATE TRIGGER subtopics_updated_at
  BEFORE UPDATE ON subtopics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLE: questions
-- ============================================================
CREATE TABLE IF NOT EXISTS questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id        UUID NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  subtopic_id     UUID REFERENCES subtopics(id) ON DELETE SET NULL,
  question_text   TEXT NOT NULL,
  question_type   TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'fill_blank', 'true_false', 'multiple_select')),
  correct_answer  TEXT NOT NULL,
  explanation     TEXT,
  difficulty      TEXT CHECK (difficulty IN ('easy', 'medium', 'hard') OR difficulty IS NULL),
  display_order   INTEGER NOT NULL DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by      UUID REFERENCES profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_questions_topic_id    ON questions(topic_id);
CREATE INDEX IF NOT EXISTS idx_questions_subtopic_id ON questions(subtopic_id);
CREATE INDEX IF NOT EXISTS idx_questions_is_active   ON questions(is_active);
CREATE INDEX IF NOT EXISTS idx_questions_type        ON questions(question_type);

CREATE TRIGGER questions_updated_at
  BEFORE UPDATE ON questions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLE: question_options
-- ============================================================
CREATE TABLE IF NOT EXISTS question_options (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id   UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_text   TEXT NOT NULL,
  display_order INTEGER NOT NULL,
  is_correct    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_options_question_id ON question_options(question_id);
CREATE INDEX IF NOT EXISTS idx_question_options_is_correct  ON question_options(is_correct);

-- ============================================================
-- TABLE: learning_resources
-- ============================================================
CREATE TABLE IF NOT EXISTS learning_resources (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id      UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  url           TEXT NOT NULL,
  description   TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by    UUID REFERENCES profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_learning_resources_topic_id ON learning_resources(topic_id);

CREATE TRIGGER learning_resources_updated_at
  BEFORE UPDATE ON learning_resources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLE: exam_attempts
-- ============================================================
CREATE TABLE IF NOT EXISTS exam_attempts (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  topic_id            UUID NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at            TIMESTAMPTZ,
  attempt_number      INTEGER NOT NULL CHECK (attempt_number > 0),
  total_questions     INTEGER NOT NULL CHECK (total_questions > 0),
  correct_answers     INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers >= 0),
  wrong_answers       INTEGER NOT NULL DEFAULT 0 CHECK (wrong_answers >= 0),
  score_percentage    NUMERIC(5,2) CHECK (score_percentage >= 0 AND score_percentage <= 100),
  time_taken_seconds  INTEGER CHECK (time_taken_seconds >= 0),
  status              TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'abandoned')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_attempts_user_id    ON exam_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_topic_id   ON exam_attempts(topic_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_created_at ON exam_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_status     ON exam_attempts(status);

-- ============================================================
-- TABLE: attempt_answers
-- ============================================================
CREATE TABLE IF NOT EXISTS attempt_answers (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id       UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id      UUID NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  selected_answer  TEXT,
  correct_answer   TEXT NOT NULL,
  is_correct       BOOLEAN NOT NULL,
  answered_at      TIMESTAMPTZ,
  question_order   INTEGER NOT NULL CHECK (question_order > 0),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt_id  ON attempt_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_attempt_answers_question_id ON attempt_answers(question_id);
CREATE INDEX IF NOT EXISTS idx_attempt_answers_is_correct  ON attempt_answers(is_correct);

-- ============================================================
-- TABLE: topic_scores
-- ============================================================
CREATE TABLE IF NOT EXISTS topic_scores (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id       UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  subtopic_id      UUID NOT NULL REFERENCES subtopics(id) ON DELETE RESTRICT,
  score            INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  correct_answers  INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers >= 0),
  wrong_answers    INTEGER NOT NULL DEFAULT 0 CHECK (wrong_answers >= 0),
  percentage       NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (percentage >= 0 AND percentage <= 100),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(attempt_id, subtopic_id)
);

CREATE INDEX IF NOT EXISTS idx_topic_scores_attempt_id  ON topic_scores(attempt_id);
CREATE INDEX IF NOT EXISTS idx_topic_scores_subtopic_id ON topic_scores(subtopic_id);

-- ============================================================
-- TABLE: user_sessions
-- ============================================================
CREATE TABLE IF NOT EXISTS user_sessions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  session_token     TEXT NOT NULL UNIQUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_activity_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active         BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id   ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_is_active ON user_sessions(is_active);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token     ON user_sessions(session_token);
