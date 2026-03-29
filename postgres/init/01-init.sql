-- PostgreSQL Initialization Script
-- Creates the database schema for ML Model Monitoring
-- This script runs automatically on first container start

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables (using raw SQL for Docker initialization)
-- The application also uses SQLAlchemy for migrations

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- API Keys table
CREATE TABLE IF NOT EXISTS api_keys (
    id SERIAL PRIMARY KEY,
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

-- Predictions table - Using range partitioning for time-series optimization
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL,
    prediction_uuid VARCHAR(50) UNIQUE NOT NULL,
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) PARTITION BY RANGE (created_at);

-- Create partitions for different time ranges
CREATE TABLE IF NOT EXISTS predictions_2024_q1 PARTITION OF predictions
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

CREATE TABLE IF NOT EXISTS predictions_2024_q2 PARTITION OF predictions
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');

CREATE TABLE IF NOT EXISTS predictions_2024_q3 PARTITION OF predictions
    FOR VALUES FROM ('2024-07-01') TO ('2024-10-01');

CREATE TABLE IF NOT EXISTS predictions_2024_q4 PARTITION OF predictions
    FOR VALUES FROM ('2024-10-01') TO ('2025-01-01');

CREATE TABLE IF NOT EXISTS predictions_default PARTITION OF predictions DEFAULT;

-- Indexes on partition key for efficient queries
CREATE INDEX IF NOT EXISTS idx_predictions_uuid ON predictions(prediction_uuid);
CREATE INDEX IF NOT EXISTS idx_predictions_user ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_predictions_model_version ON predictions(model_version);
CREATE INDEX IF NOT EXISTS idx_predictions_request_id ON predictions(request_id);

-- Model versions table
CREATE TABLE IF NOT EXISTS model_versions (
    id SERIAL PRIMARY KEY,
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

-- Monitoring metrics table - Using range partitioning for time-series optimization
CREATE TABLE IF NOT EXISTS monitoring_metrics (
    id SERIAL,
    metric_name VARCHAR(100) NOT NULL,
    metric_type VARCHAR(50) NOT NULL,
    value FLOAT NOT NULL,
    labels VARCHAR(500),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) PARTITION BY RANGE (timestamp);

-- Create partitions for different time ranges
CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q1 PARTITION OF monitoring_metrics
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q2 PARTITION OF monitoring_metrics
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');

CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q3 PARTITION OF monitoring_metrics
    FOR VALUES FROM ('2024-07-01') TO ('2024-10-01');

CREATE TABLE IF NOT EXISTS monitoring_metrics_2024_q4 PARTITION OF monitoring_metrics
    FOR VALUES FROM ('2024-10-01') TO ('2025-01-01');

CREATE TABLE IF NOT EXISTS monitoring_metrics_default PARTITION OF monitoring_metrics DEFAULT;

-- Indexes on partition key
CREATE INDEX IF NOT EXISTS idx_metrics_name ON monitoring_metrics(metric_name);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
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

-- Alert rules table (custom alert definitions)
CREATE TABLE IF NOT EXISTS alert_rules (
    id SERIAL PRIMARY KEY,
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

-- A/B Testing tables
CREATE TABLE IF NOT EXISTS ab_experiments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    model_a VARCHAR(100) NOT NULL,
    model_b VARCHAR(100) NOT NULL,
    traffic_split FLOAT DEFAULT 0.5,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ab_experiments_status ON ab_experiments(status);

CREATE TABLE IF NOT EXISTS ab_predictions (
    id SERIAL PRIMARY KEY,
    experiment_id INTEGER REFERENCES ab_experiments(id) ON DELETE CASCADE,
    model_version VARCHAR(50) NOT NULL,
    prediction INTEGER,
    actual INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ab_predictions_exp ON ab_predictions(experiment_id);
CREATE INDEX IF NOT EXISTS idx_ab_predictions_model ON ab_predictions(model_version);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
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

-- Create default admin user (password: admin123 - CHANGE IN PRODUCTION!)
INSERT INTO users (username, email, hashed_password, full_name, is_admin)
VALUES ('admin', 'admin@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.G/pVHvPLZZwKHy', 'Administrator', TRUE)
ON CONFLICT (username) DO NOTHING;

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO mlmonitoring;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO mlmonitoring;

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Database initialization completed successfully';
END $$;
