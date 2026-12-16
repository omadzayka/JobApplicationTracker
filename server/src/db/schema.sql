-- Database schema for the Job Application Tracker.
-- Safe to run many times: every statement checks whether the object exists.

-- ---------- Enum types (fixed lists of allowed values) ----------
DO $$ BEGIN
  CREATE TYPE application_status AS ENUM ('Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE application_priority AS ENUM ('Low', 'Medium', 'High');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE work_mode AS ENUM ('On-site', 'Hybrid', 'Remote');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------- Users ----------
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  weekly_goal    INTEGER NOT NULL DEFAULT 5 CHECK (weekly_goal BETWEEN 0 AND 100),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Applications (one row per job you applied to) ----------
CREATE TABLE IF NOT EXISTS applications (
  id                   SERIAL PRIMARY KEY,
  user_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name         VARCHAR(120) NOT NULL,
  job_title            VARCHAR(120) NOT NULL,
  status               application_status NOT NULL DEFAULT 'Applied',
  priority             application_priority NOT NULL DEFAULT 'Medium',
  job_url              TEXT,
  salary_range         VARCHAR(60),
  location             VARCHAR(120),
  work_mode            work_mode,
  applied_date         DATE,
  next_interview_date  TIMESTAMPTZ,
  follow_up_date       DATE,
  contact_name         VARCHAR(120),
  contact_email        VARCHAR(255),
  resume_url           TEXT,
  cover_letter_url     TEXT,
  notes                TEXT,
  checklist            JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_status ON applications(user_id, status);

-- ---------- Status history (powers the timeline on the detail page) ----------
CREATE TABLE IF NOT EXISTS application_events (
  id              SERIAL PRIMARY KEY,
  application_id  INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  from_status     application_status,
  to_status       application_status NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_application_id ON application_events(application_id);
