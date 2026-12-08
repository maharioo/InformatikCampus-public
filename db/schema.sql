CREATE TABLE IF NOT EXISTS school (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL
);
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES school(id),
  login text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  totp_secret text NOT NULL,
  last_totp_step bigint,
  role text NOT NULL CHECK (role IN ('admin','teacher','editor')),
  UNIQUE (school_id, id)
);
CREATE TABLE IF NOT EXISTS class (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES school(id),
  name text NOT NULL,
  year text NOT NULL,
  code text NOT NULL UNIQUE,
  UNIQUE (school_id, id),
  UNIQUE (school_id, year, name)
);
CREATE TABLE IF NOT EXISTS class_teacher (
  school_id uuid NOT NULL,
  class_id uuid NOT NULL,
  staff_id uuid NOT NULL,
  PRIMARY KEY (class_id, staff_id),
  FOREIGN KEY (school_id, class_id) REFERENCES class(school_id, id),
  FOREIGN KEY (school_id, staff_id) REFERENCES staff(school_id, id)
);
CREATE TABLE IF NOT EXISTS student (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL,
  class_id uuid NOT NULL,
  code text NOT NULL,
  pin_hash text NOT NULL,
  UNIQUE (school_id, code),
  FOREIGN KEY (school_id, class_id) REFERENCES class(school_id, id)
);
CREATE TABLE IF NOT EXISTS session (
  token_hash text PRIMARY KEY,
  staff_id uuid REFERENCES staff(id) ON DELETE CASCADE,
  student_id uuid REFERENCES student(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  CHECK ((staff_id IS NULL) <> (student_id IS NULL))
);
CREATE INDEX IF NOT EXISTS session_expires_at ON session (expires_at);
-- Lerneinstellungen je Schülerkonto, nur durch zuständige Lehrkraft oder Administration änderbar
ALTER TABLE student ADD COLUMN IF NOT EXISTS learning_level text NOT NULL DEFAULT 'standard'
  CHECK (learning_level IN ('basis','standard','profi'));
ALTER TABLE student ADD COLUMN IF NOT EXISTS learning_language text NOT NULL DEFAULT 'de'
  CHECK (learning_language IN ('de','de-einfach'));
