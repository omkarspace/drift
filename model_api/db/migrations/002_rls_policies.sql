-- Phase 3: Enable basic RLS scaffolding for reflections
-- This is a skeleton policy to illustrate tenancy gating.
-- Ensure the workspace_id column exists on reflections before applying.

ALTER TABLE reflections OWNER TO postgres;
ALTER TABLE reflections ADD COLUMN workspace_id VARCHAR(36);
-- Enable RLS for reflections
ALTER TABLE reflections ENABLE ROW LEVEL SECURITY;
CREATE POLICY reflections_workspace_rls ON reflections
FOR ALL USING (workspace_id IS NULL OR workspace_id = current_setting('my.app.current_workspace', true));
