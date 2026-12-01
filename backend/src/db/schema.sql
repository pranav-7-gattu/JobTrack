-- JobTrack PostgreSQL Schema (compatible with Neon PostgreSQL)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(150) NOT NULL,
  job_role VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  salary VARCHAR(100) DEFAULT '',
  application_date DATE NOT NULL,
  job_status VARCHAR(30) NOT NULL CHECK (job_status IN ('Applied', 'Interview', 'Offer', 'Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_job_applications_user_id ON job_applications (user_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_user_status ON job_applications (user_id, job_status);
CREATE INDEX IF NOT EXISTS idx_job_applications_user_date ON job_applications (user_id, application_date DESC);
