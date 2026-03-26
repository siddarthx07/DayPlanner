-- ============================================================
-- DayPlanner — Cron Job Setup
-- Run AFTER enabling pg_cron in Supabase Dashboard > Extensions
-- ============================================================

-- Step 1: Enable pg_cron (do this in Dashboard > Extensions first)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ─── Morning Digest ────────────────────────────────────────────
-- Runs every hour on the hour — function checks each user's digest_time
SELECT cron.schedule(
  'morning-digest-hourly',
  '0 * * * *',
  $$
    SELECT net.http_post(
      url := current_setting('app.supabase_url') || '/functions/v1/morning-digest',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || current_setting('app.service_role_key'),
        'Content-Type', 'application/json'
      ),
      body := '{}'::jsonb
    );
  $$
);

-- ─── Evening Review Reminder ────────────────────────────────────
SELECT cron.schedule(
  'evening-review-hourly',
  '0 * * * *',
  $$
    SELECT net.http_post(
      url := current_setting('app.supabase_url') || '/functions/v1/evening-review',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || current_setting('app.service_role_key'),
        'Content-Type', 'application/json'
      ),
      body := '{}'::jsonb
    );
  $$
);

-- ─── Task Reminders ────────────────────────────────────────────
-- Runs every 15 minutes
SELECT cron.schedule(
  'task-reminders',
  '*/15 * * * *',
  $$
    SELECT net.http_post(
      url := current_setting('app.supabase_url') || '/functions/v1/task-reminders',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || current_setting('app.service_role_key'),
        'Content-Type', 'application/json'
      ),
      body := '{}'::jsonb
    );
  $$
);

-- ─── Midnight Auto-Rollover for Recurring Tasks ─────────────────
SELECT cron.schedule(
  'recurring-task-rollover',
  '0 0 * * *',
  $$
    INSERT INTO tasks (
      user_id, title, priority, tags, duration_mins,
      deadline, recurrence, scheduled_for, status, priority_order
    )
    SELECT
      user_id, title, priority, tags, duration_mins,
      CASE
        WHEN recurrence = 'daily'   THEN CURRENT_DATE
        WHEN recurrence = 'weekly'  THEN CURRENT_DATE
        WHEN recurrence = 'monthly' THEN CURRENT_DATE
      END,
      recurrence, CURRENT_DATE, 'pending', priority_order
    FROM tasks
    WHERE
      recurrence != 'none'
      AND status IN ('done', 'pending')
      AND (
        (recurrence = 'daily')
        OR (recurrence = 'weekly'  AND EXTRACT(DOW FROM scheduled_for) = EXTRACT(DOW FROM CURRENT_DATE))
        OR (recurrence = 'monthly' AND EXTRACT(DAY FROM scheduled_for) = EXTRACT(DAY FROM CURRENT_DATE))
      )
      AND scheduled_for = CURRENT_DATE - INTERVAL '1 day'
    ON CONFLICT DO NOTHING;
  $$
);

-- ─── List all scheduled jobs ───────────────────────────────────
-- SELECT * FROM cron.job;

-- ─── Remove a job if needed ────────────────────────────────────
-- SELECT cron.unschedule('morning-digest-hourly');
