-- Phase 3: Workspaces and Memberships (skeleton)
-- This file provides a starting point for tenancy and per-workspace data isolation.
-- Do not run in isolation; integrate with your existing migration tooling.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; -- if using UUIDs via uuid_generate_v4()

CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);

CREATE TABLE memberships (
  user_id UUID NOT NULL,
  workspace_id UUID NOT NULL,
  role TEXT,
  PRIMARY KEY (user_id, workspace_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);
