-- PostgreSQL Initialization Script
-- Creates the database schema for Darpan (दर्पण) Platform
-- This script runs automatically on first container start

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    supabase_id VARCHAR(255) UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);

-- API Keys table
CREATE TABLE IF NOT EXISTS api_keys (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    key_id VARCHAR(50) UNIQUE NOT NULL,
    key_hash VARCHAR(64) NOT NULL,
    key_prefix VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scopes VARCHAR(255) DEFAULT 'predict',
    rate_limit INTEGER DEFAULT 1000,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP,
    usage_count INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_api_keys_key_id ON api_keys(key_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_tenant ON api_keys(tenant_id);

-- Reflections table - Using range partitioning for time-series optimization
CREATE TABLE IF NOT EXISTS reflections (
    id SERIAL,
    tenant_id UUID NOT NULL,
    reflection_uuid VARCHAR(50) NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    api_key_id INTEGER REFERENCES api_keys(id) ON DELETE SET NULL,
    sepal_length FLOAT NOT NULL,
    sepal_width FLOAT NOT NULL,
    petal_length FLOAT NOT NULL,
    petal_width FLOAT NOT NULL,
    prediction INTEGER NOT NULL,
    confidence FLOAT,
    model_version VARCHAR(50) DEFAULT '1.0.0',
    processing_time_ms FLOAT,
    request_id VARCHAR(50),
    client_ip VARCHAR(45),
    user_agent VARCHAR(500),
    actual_class INTEGER,
    feedback_received_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (reflection_uuid, created_at)
) PARTITION BY RANGE (created_at);

-- Create partitions for different time ranges
CREATE TABLE IF NOT EXISTS reflections_2024_q1 PARTITION OF reflections FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
CREATE TABLE IF NOT EXISTS reflections_2024_q2 PARTITION OF reflections FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');
CREATE TABLE IF NOT EXISTS reflections_2024_q3 PARTITION OF reflections FOR VALUES FROM ('2024-07-01') TO ('2024-10-01');
CREATE TABLE IF NOT EXISTS reflections_2024_q4 PARTITION OF reflections FOR VALUES FROM ('2024-10-01') TO ('2025-01-01');
CREATE TABLE IF NOT EXISTS reflections_default PARTITION OF reflections DEFAULT;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_reflections_uuid ON reflections(reflection_uuid);
CREATE INDEX IF NOT EXISTS idx_reflections_user ON reflections(user_id);
CREATE INDEX IF NOT EXISTS idx_reflections_tenant ON reflections(tenant_id);
CREATE INDEX IF NOT EXISTS idx_reflections_model_version ON reflections(model_version);
CREATE INDEX IF NOT EXISTS idx_reflections_request_id ON reflections(request_id);

-- Model versions table
CREATE TABLE IF NOT EXISTS model_versions (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    version VARCHAR(50) UNIQUE NOT NULL,
    model_type VARCHAR(100) NOT NULL,
    description TEXT,
    accuracy FLOAT,
    precision_score FLOAT,
    recall FLOAT,
    f1_score FLOAT,
    training_date TIMESTAMP,
    deployment_date TIMESTAMP,
    is_active BOOLEAN DEFAULT FALSE,
    is_production BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    artifact_path VARCHAR(500),
    checksum VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_model_versions_version ON model_versions(version);
CREATE INDEX IF NOT EXISTS idx_model_versions_tenant ON model_versions(tenant_id);

-- Monitoring metrics table - Using range partitioning
CREATE TABLE IF NOT EXISTS monitoring_metrics (
    id SERIAL,
    tenant_id UUID NOT NULL,
    metric_name VARCHAR(100) NOT NULL,
    metric_type VARCHAR(50) NOT NULL,
    value FLOAT NOT NULL,
    labels VARCHAR(500),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) PARTITION BY RANGE (timestamp);

CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q1 PARTITION OF monitoring_metrics FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q2 PARTITION OF monitoring_metrics FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');
CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q3 PARTITION OF monitoring_metrics FOR VALUES FROM ('2024-07-01') TO ('2024-10-01');
CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q4 PARTITION OF monitoring_metrics FOR VALUES FROM ('2024-10-01') TO ('2025-01-01');
CREATE TABLE IF NOT EXISTS monitoring_metrics_default PARTITION OF monitoring_metrics DEFAULT;

CREATE INDEX IF NOT EXISTS idx_metrics_name ON monitoring_metrics(metric_name);
CREATE INDEX IF NOT EXISTS idx_metrics_tenant ON monitoring_metrics(tenant_id);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    alert_name VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    metric_name VARCHAR(100),
    metric_value FLOAT,
    threshold FLOAT,
    status VARCHAR(20) DEFAULT 'firing',
    fired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    acknowledged_at TIMESTAMP,
    resolved_at TIMESTAMP,
    notified_channels VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_alerts_name ON alerts(alert_name);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_fired_at ON alerts(fired_at);
CREATE INDEX IF NOT EXISTS idx_alerts_tenant ON alerts(tenant_id);

-- Alert rules table
CREATE TABLE IF NOT EXISTS alert_rules (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    metric_name VARCHAR(100) NOT NULL,
    condition VARCHAR(10) NOT NULL,
    threshold FLOAT NOT NULL,
    severity VARCHAR(20) DEFAULT 'warning',
    channels VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alert_rules_metric ON alert_rules(metric_name);
CREATE INDEX IF NOT EXISTS idx_alert_rules_active ON alert_rules(is_active);
CREATE INDEX IF NOT EXISTS idx_alert_rules_tenant ON alert_rules(tenant_id);

-- A/B Testing tables
CREATE TABLE IF NOT EXISTS ab_experiments (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    model_a VARCHAR(100) NOT NULL,
    model_b VARCHAR(100) NOT NULL,
    traffic_split FLOAT DEFAULT 0.5,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ab_experiments_status ON ab_experiments(status);
CREATE INDEX IF NOT EXISTS idx_ab_experiments_tenant ON ab_experiments(tenant_id);

CREATE TABLE IF NOT EXISTS ab_reflections (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    experiment_id INTEGER REFERENCES ab_experiments(id) ON DELETE CASCADE,
    model_version VARCHAR(50) NOT NULL,
    prediction INTEGER,
    actual INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ab_reflections_exp ON ab_reflections(experiment_id);
CREATE INDEX IF NOT EXISTS idx_ab_reflections_model ON ab_reflections(model_version);
CREATE INDEX IF NOT EXISTS idx_ab_reflections_tenant ON ab_reflections(tenant_id);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    api_key_id INTEGER REFERENCES api_keys(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(100) NOT NULL,
    resource_id VARCHAR(100),
    method VARCHAR(10),
    path VARCHAR(500),
    ip_address VARCHAR(45),
    user_agent VARCHAR(500),
    status_code INTEGER,
    error_message TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_user_time ON audit_logs(user_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_action_time ON audit_logs(action, timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_logs(tenant_id);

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
