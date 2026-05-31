-- DEVELOPMENT BOOTSTRAP ONLY -- Tables managed by Alembic migrations
-- PostgreSQL Initialization Script
-- Creates the database schema for Darpan (दर्पण) Platform
-- This script runs automatically on first container start

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ===========================================
-- ROW LEVEL SECURITY (RLS) Configuration
-- ===========================================

-- Create application database user
-- In production, the password should be managed via secrets injecting script, not hardcoded.
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'darpan_app') THEN
    CREATE ROLE darpan_app WITH LOGIN PASSWORD 'darpan_app_secure_pass';
  END IF;
END
$$;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO darpan_app;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO darpan_app;

-- Enable RLS on all configured tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE model_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE ab_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ab_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Apply RLS policies
-- RLS applies to ml_app role, but naturally bypassed for auth if app.bypass_rls is 'on'
DO $$ 
DECLARE
  t text;
  tables text[] := ARRAY['users', 'api_keys', 'reflections', 'model_versions', 'monitoring_metrics', 'alerts', 'alert_rules', 'ab_experiments', 'ab_reflections', 'audit_logs'];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('
      CREATE POLICY tenant_isolation_%I ON %I 
      FOR ALL
      TO darpan_app
      USING (
        tenant_id = NULLIF(current_setting(''app.current_tenant'', true), '''')::UUID 
        OR NULLIF(current_setting(''app.bypass_rls'', true), '''') = ''on''
      )
      WITH CHECK (
        tenant_id = NULLIF(current_setting(''app.current_tenant'', true), '''')::UUID 
        OR NULLIF(current_setting(''app.bypass_rls'', true), '''') = ''on''
      );
    ', t, t);
  END LOOP;
END $$;

-- ⚠️  SECURITY: Default admin user for initial setup ONLY
-- YOU MUST change this password immediately after first deploy:
-- UPDATE users SET hashed_password = crypt('your-strong-password', gen_salt('bf')) WHERE username = 'admin';
INSERT INTO users (username, email, hashed_password, full_name, is_admin)
VALUES ('admin', 'admin@example.com', '$2b$12$8rMHzVqW1yfpQx.oK7l5XeUjVZnBqIjGfOmrPCGsDkZKdNfVHfXOW', 'Administrator', TRUE)
ON CONFLICT (username) DO NOTHING;

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Database initialization and RLS configuration completed successfully';
END $$;
