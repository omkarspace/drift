-- Migration 002: Multi-model support and LLM Monitoring
-- Adds model_id column, reference data table, llm_logs table, health scores, and recommendations

-- 1. Add model_id to predictions (backward compat: default to existing model)
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS model_id VARCHAR(255) DEFAULT 'iris-classifier';
CREATE INDEX IF NOT EXISTS idx_predictions_model_id ON predictions(model_id, created_at);

-- 2. Reference data registry
CREATE TABLE IF NOT EXISTS model_reference_data (
    id SERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL UNIQUE,
    file_path VARCHAR(1000),
    schema JSONB,
    row_count INT,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    uploaded_by VARCHAR(255)
);

-- 3. LLM logs table
CREATE TABLE IF NOT EXISTS llm_logs (
    id BIGSERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL,
    provider VARCHAR(100),
    prompt_hash VARCHAR(64),
    response_hash VARCHAR(64),
    prompt_tokens INT,
    completion_tokens INT,
    latency_ms FLOAT,
    cost_usd NUMERIC(10, 6),
    session_id VARCHAR(255),
    user_feedback VARCHAR(20),
    flagged BOOLEAN DEFAULT false,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);

-- Create partitions for LLM logs
CREATE TABLE IF NOT EXISTS llm_logs_2024_q1 PARTITION OF llm_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

CREATE TABLE IF NOT EXISTS llm_logs_2024_q2 PARTITION OF llm_logs
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');

CREATE TABLE IF NOT EXISTS llm_logs_default PARTITION OF llm_logs DEFAULT;

CREATE INDEX IF NOT EXISTS idx_llm_logs_model_id ON llm_logs(model_id, created_at);

-- 4. Health scores (cached, recomputed each monitoring loop)
CREATE TABLE IF NOT EXISTS model_health_scores (
    model_id VARCHAR(255) PRIMARY KEY,
    score INT NOT NULL,
    breakdown JSONB,
    trend VARCHAR(20),
    computed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Recommendations
CREATE TABLE IF NOT EXISTS recommendations (
    id SERIAL PRIMARY KEY,
    model_id VARCHAR(255) NOT NULL,
    priority VARCHAR(20) NOT NULL,
    category VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    evidence JSONB,
    action_items JSONB,
    estimated_impact VARCHAR(200),
    dismissed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recommendations_model_priority ON recommendations(model_id, priority, created_at);