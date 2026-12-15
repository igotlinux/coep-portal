-- COEP Internship & Placement Portal - PostgreSQL schema
-- Apply with: npm run db:migrate   (idempotent)

CREATE TABLE IF NOT EXISTS students (
  id                   TEXT PRIMARY KEY,
  mis                  TEXT NOT NULL UNIQUE,
  email                TEXT NOT NULL UNIQUE,
  password_hash        TEXT NOT NULL,
  role                 TEXT NOT NULL DEFAULT 'student',
  email_verified       BOOLEAN NOT NULL DEFAULT FALSE,
  first_name           TEXT NOT NULL DEFAULT '',
  father_name          TEXT NOT NULL DEFAULT '',
  surname              TEXT NOT NULL DEFAULT '',
  full_name            TEXT NOT NULL DEFAULT '',
  year                 TEXT NOT NULL DEFAULT '',
  branch               TEXT NOT NULL DEFAULT '',
  cgpa                 NUMERIC(4,2),
  active_backlogs      INTEGER NOT NULL DEFAULT 0,
  cv_version           INTEGER NOT NULL DEFAULT 0,
  profile_complete     BOOLEAN NOT NULL DEFAULT FALSE,
  disabled             BOOLEAN NOT NULL DEFAULT FALSE,
  verify_token_hash    TEXT,
  verify_token_expires TIMESTAMPTZ,
  verify_sent_at       TIMESTAMPTZ,
  reset_token_hash     TEXT,
  reset_token_expires  TIMESTAMPTZ,
  reset_requested_at   TIMESTAMPTZ,
  verified_at          TIMESTAMPTZ,
  password_changed_at  TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ
);

ALTER TABLE students ADD COLUMN IF NOT EXISTS first_name TEXT NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS father_name TEXT NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS surname TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS students_verify_token_idx ON students (verify_token_hash);
CREATE INDEX IF NOT EXISTS students_reset_token_idx ON students (reset_token_hash);

CREATE TABLE IF NOT EXISTS student_files (
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  path       TEXT NOT NULL,
  mime       TEXT,
  size       BIGINT,
  name       TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, kind)
);

CREATE TABLE IF NOT EXISTS companies (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  website        TEXT NOT NULL DEFAULT '',
  description    TEXT NOT NULL DEFAULT '',
  industry       TEXT NOT NULL DEFAULT '',
  location       TEXT NOT NULL DEFAULT '',
  contact_person TEXT NOT NULL DEFAULT '',
  contact_email  TEXT NOT NULL DEFAULT '',
  contact_phone  TEXT NOT NULL DEFAULT '',
  archived       BOOLEAN NOT NULL DEFAULT FALSE,
  logo           JSONB,
  notice         JSONB,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS company_attachments (
  id         TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  path       TEXT NOT NULL,
  mime       TEXT,
  size       BIGINT,
  name       TEXT,
  added_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS company_attachments_company_idx ON company_attachments (company_id);

CREATE TABLE IF NOT EXISTS opportunities (
  id                         TEXT PRIMARY KEY,
  company_id                 TEXT REFERENCES companies(id) ON DELETE SET NULL,
  opportunity_type           TEXT NOT NULL DEFAULT 'Internship',
  company_name               TEXT NOT NULL DEFAULT '',
  company_location           TEXT NOT NULL DEFAULT '',
  company_website            TEXT NOT NULL DEFAULT '',
  company_industry           TEXT NOT NULL DEFAULT '',
  company_description        TEXT NOT NULL DEFAULT '',
  company_contact            TEXT NOT NULL DEFAULT '',
  notice                     JSONB,
  role                       TEXT NOT NULL,
  openings                   TEXT NOT NULL DEFAULT '',
  description                TEXT NOT NULL DEFAULT '',
  responsibilities           TEXT NOT NULL DEFAULT '',
  required_skills            TEXT NOT NULL DEFAULT '',
  preferred_skills           TEXT NOT NULL DEFAULT '',
  good_to_have_skills        TEXT NOT NULL DEFAULT '',
  educational_qualifications TEXT NOT NULL DEFAULT '',
  eligible_courses           TEXT NOT NULL DEFAULT '',
  duration                   TEXT NOT NULL DEFAULT '',
  start_date                 TEXT NOT NULL DEFAULT '',
  deadline                   DATE,
  work_mode                  TEXT NOT NULL DEFAULT 'Not confirmed',
  location                   TEXT NOT NULL DEFAULT '',
  stipend_status             TEXT NOT NULL DEFAULT 'Not confirmed',
  stipend_amount             TEXT NOT NULL DEFAULT '',
  stipend_frequency          TEXT NOT NULL DEFAULT 'Monthly',
  full_time_conversion       TEXT NOT NULL DEFAULT 'Not confirmed',
  benefits                   TEXT NOT NULL DEFAULT '',
  selection_process          TEXT NOT NULL DEFAULT '',
  interview_details          TEXT NOT NULL DEFAULT '',
  interview_rounds           TEXT NOT NULL DEFAULT '',
  documents_required         TEXT NOT NULL DEFAULT '',
  how_to_apply                TEXT NOT NULL DEFAULT '',
  external_link              TEXT NOT NULL DEFAULT '',
  terms_and_conditions       TEXT NOT NULL DEFAULT '',
  policy                     TEXT NOT NULL DEFAULT 'flexible',
  status                     TEXT NOT NULL DEFAULT 'draft',
  min_cgpa                   NUMERIC(4,2),
  branches                   TEXT[] NOT NULL DEFAULT '{}',
  years                      TEXT[] NOT NULL DEFAULT '{}',
  backlog_restriction        TEXT NOT NULL DEFAULT 'Not specified',
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                 TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS opportunities_status_idx ON opportunities (status);
CREATE INDEX IF NOT EXISTS opportunities_company_idx ON opportunities (company_id);

CREATE TABLE IF NOT EXISTS applications (
  id               TEXT PRIMARY KEY,
  student_id       TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  opportunity_id   TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  company_id       TEXT REFERENCES companies(id) ON DELETE SET NULL,
  company_name     TEXT NOT NULL DEFAULT '',
  opportunity_type TEXT NOT NULL DEFAULT 'Internship',
  role             TEXT NOT NULL,
  cv_token         TEXT UNIQUE,
  status           TEXT NOT NULL DEFAULT 'Applied',
  eligibility      JSONB,
  snapshot         JSONB NOT NULL,
  history          JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS applications_student_idx ON applications (student_id);
CREATE INDEX IF NOT EXISTS applications_opportunity_idx ON applications (opportunity_id);
CREATE INDEX IF NOT EXISTS applications_status_idx ON applications (status);

CREATE TABLE IF NOT EXISTS announcements (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id      BIGSERIAL PRIMARY KEY,
  action  TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_logs_at_idx ON admin_audit_logs (at DESC);

-- Idempotent column upgrades for existing databases
ALTER TABLE opportunities ALTER COLUMN company_id DROP NOT NULL;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS opportunity_type TEXT NOT NULL DEFAULT 'Internship';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_name TEXT NOT NULL DEFAULT '';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_location TEXT NOT NULL DEFAULT '';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_website TEXT NOT NULL DEFAULT '';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_industry TEXT NOT NULL DEFAULT '';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_description TEXT NOT NULL DEFAULT '';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_contact TEXT NOT NULL DEFAULT '';
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS notice JSONB;

ALTER TABLE applications ALTER COLUMN company_id DROP NOT NULL;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS company_name TEXT NOT NULL DEFAULT '';
ALTER TABLE applications ADD COLUMN IF NOT EXISTS opportunity_type TEXT NOT NULL DEFAULT 'Internship';
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cv_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS applications_cv_token_idx ON applications (cv_token);

-- Backfill standalone company fields from legacy companies rows where empty
UPDATE opportunities o
   SET company_name = c.name,
       company_location = CASE WHEN o.company_location = '' THEN c.location ELSE o.company_location END,
       company_website = CASE WHEN o.company_website = '' THEN c.website ELSE o.company_website END,
       company_industry = CASE WHEN o.company_industry = '' THEN c.industry ELSE o.company_industry END,
       company_description = CASE WHEN o.company_description = '' THEN c.description ELSE o.company_description END,
       company_contact = CASE WHEN o.company_contact = '' THEN TRIM(BOTH ' ·' FROM CONCAT_WS(' · ', NULLIF(c.contact_person, ''), NULLIF(c.contact_email, ''), NULLIF(c.contact_phone, ''))) ELSE o.company_contact END,
       notice = COALESCE(o.notice, c.notice)
  FROM companies c
 WHERE o.company_id = c.id AND o.company_name = '';

UPDATE applications a
   SET company_name = COALESCE(NULLIF(o.company_name, ''), c.name, ''),
       opportunity_type = COALESCE(NULLIF(o.opportunity_type, ''), 'Internship')
  FROM opportunities o
  LEFT JOIN companies c ON c.id = o.company_id
 WHERE a.opportunity_id = o.id AND a.company_name = '';

CREATE TABLE IF NOT EXISTS csv_shares (
  token          TEXT PRIMARY KEY,
  filename       TEXT NOT NULL,
  csv_content    TEXT NOT NULL,
  opportunity_id TEXT,
  row_count      INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at     TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS csv_shares_expires_idx ON csv_shares (expires_at);
