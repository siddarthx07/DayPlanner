-- ============================================================
-- DayPlanner — Complete Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── TASKS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','done','rolled','discarded')),
  priority        TEXT NOT NULL DEFAULT 'medium'
                    CHECK (priority IN ('high','medium','low')),
  priority_order  INT DEFAULT 0,
  tags            TEXT[] DEFAULT '{}',
  duration_mins   INT,
  deadline        DATE,
  recurrence      TEXT NOT NULL DEFAULT 'none'
                    CHECK (recurrence IN ('none','daily','weekly','monthly')),
  scheduled_for   DATE NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_user_date ON tasks(user_id, scheduled_for);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tasks_user_only" ON tasks
  FOR ALL USING (auth.uid() = user_id);

-- ─── HABITS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS habits (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  icon        TEXT DEFAULT '✅',
  frequency   TEXT NOT NULL DEFAULT 'daily'
                CHECK (frequency IN ('daily','weekly','monthly')),
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE habits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habits_user_only" ON habits
  FOR ALL USING (auth.uid() = user_id);

-- ─── HABIT COMPLETIONS ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS habit_completions (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  habit_id     UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_on DATE NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(habit_id, completed_on)
);

CREATE INDEX idx_completions_habit ON habit_completions(habit_id, completed_on);

ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "completions_user_only" ON habit_completions
  FOR ALL USING (auth.uid() = user_id);

-- ─── TIME BLOCKS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS time_blocks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id     UUID REFERENCES tasks(id) ON DELETE CASCADE,
  block_date  DATE NOT NULL,
  hour_slot   INT NOT NULL CHECK (hour_slot BETWEEN 0 AND 23),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, task_id, block_date)
);

ALTER TABLE time_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "blocks_user_only" ON time_blocks
  FOR ALL USING (auth.uid() = user_id);

-- ─── DAILY NOTES ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_notes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note_date   DATE NOT NULL,
  content     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, note_date)
);

ALTER TABLE daily_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notes_user_only" ON daily_notes
  FOR ALL USING (auth.uid() = user_id);

-- ─── USER TOKENS (FCM Push Tokens) ───────────────────────────
CREATE TABLE IF NOT EXISTS user_tokens (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  fcm_token   TEXT NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

ALTER TABLE user_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tokens_user_only" ON user_tokens
  FOR ALL USING (auth.uid() = user_id);

-- ─── USER SETTINGS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_settings (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  digest_time           TIME DEFAULT '07:00',
  review_time           TIME DEFAULT '21:00',
  email_digest          BOOLEAN DEFAULT FALSE,
  push_notifications    BOOLEAN DEFAULT TRUE,
  reminder_before_mins  INT DEFAULT 30,
  timezone              TEXT DEFAULT 'UTC',
  updated_at            TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "settings_user_only" ON user_settings
  FOR ALL USING (auth.uid() = user_id);

-- ─── AUTO-UPDATE updated_at ───────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tasks_updated
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_settings_updated
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── CRON: Auto-rollover incomplete tasks at midnight ─────────
-- Requires pg_cron extension (enable in Supabase Dashboard > Extensions)
-- SELECT cron.schedule(
--   'rollover-incomplete-tasks',
--   '0 0 * * *',   -- every day at midnight UTC
--   $$
--     INSERT INTO tasks (user_id, title, priority, tags, duration_mins, deadline,
--                        recurrence, scheduled_for, status, priority_order)
--     SELECT user_id, title, priority, tags, duration_mins, deadline,
--            recurrence, CURRENT_DATE, 'pending', priority_order
--     FROM tasks
--     WHERE status = 'pending'
--       AND scheduled_for = CURRENT_DATE - INTERVAL '1 day'
--       AND recurrence != 'none';
--   $$
-- );
