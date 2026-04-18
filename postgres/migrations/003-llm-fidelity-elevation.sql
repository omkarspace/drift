-- Migration 003: LLM Linguistic Fidelity Elevation
-- Adds fidelity scoring and distortion tracking to LLM logs

-- 1. Add fidelity columns to llm_logs
ALTER TABLE llm_logs ADD COLUMN IF NOT EXISTS fidelity_score FLOAT DEFAULT 1.0;
ALTER TABLE llm_logs ADD COLUMN IF NOT EXISTS distortions JSONB DEFAULT '[]'::jsonb;

-- 2. Add distortion index for faster filtering of failed inferences
CREATE INDEX IF NOT EXISTS idx_llm_logs_fidelity ON llm_logs(fidelity_score) WHERE fidelity_score < 0.8;

-- 3. Add comment explanation
COMMENT ON COLUMN llm_logs.fidelity_score IS 'Darpan Reflection Score (0-1) for response quality and safety.';
COMMENT ON COLUMN llm_logs.distortions IS 'List of linguistic distortions detected (PII, Toxicity, Hallucinations, etc.)';
