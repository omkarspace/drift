# Multi-tenant Architecture

Darpan implements workspace-based multi-tenancy with PostgreSQL Row Level Security (RLS) and Redis namespacing for complete data isolation.

## Architecture Layers

```
┌─────────────────────────────────────────────────┐
│                  Application Layer              │
│  (Next.js Frontend + FastAPI Backend)           │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│              Workspace Isolation Layer          │
│  ┌─────────────────┐    ┌──────────────────┐  │
│  │  RBAC Policies  │    │  Session Context  │  │
│  │  (Role-based)   │    │  (Workspace ID)   │  │
│  └─────────────────┘    └──────────────────┘  │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│                 Data Isolation Layer           │
│  ┌─────────────────┐    ┌──────────────────┐  │
│  │   PostgreSQL    │    │      Redis        │  │
│  │   RLS Policies  │    │   Namespacing     │  │
│  └─────────────────┘    └──────────────────┘  │
└─────────────────────────────────────────────────┘
```

## PostgreSQL Row Level Security (RLS)

### How RLS Works

Each table with sensitive data has RLS policies that automatically filter rows based on the current workspace context.

### Implementation

```sql
-- Enable RLS on reflection_logs table
ALTER TABLE reflection_logs ENABLE ROW LEVEL SECURITY;

-- Create workspace isolation policy
CREATE POLICY workspace_isolation_policy ON reflection_logs
    USING (workspace_id = current_setting('app.workspace_id', true)::uuid);
```

### Workspace Bootstrap

New users get a default workspace on signup:

```python
from app.workspace_bootstrap import bootstrap_workspace_for_user

# Called automatically on signup
bootstrap_workspace_for_user(user_id, workspace_name)
```

### Migration Files

RLS policies are defined in:
```
model_api/db/migrations/002_rls_policies.sql
```

## Redis Namespacing

Redis keys are prefixed with workspace ID to ensure complete cache isolation.

### Key Format

```
{workspace_id}:{resource_type}:{key}
```

### Examples

| Resource | Key Format | Example |
|----------|------------|---------|
| Rate Limit | `ws:ratelimit:{user_id}` | `abc-123:ratelimit:user-456` |
| Cache | `ws:cache:{model_id}` | `abc-123:cache:model-789` |
| Session | `ws:session:{session_id}` | `abc-123:session:sess-abc` |

### Implementation

```python
from app.cache import get_redis_client

def get_workspace_cache(workspace_id: str):
    client = get_redis_client()
    prefix = f"{workspace_id}:"
    
    # All keys automatically prefixed
    return client
```

### Benefits
- One heavy user cannot exhaust rate limits for others
- Complete cache isolation between workspaces
- Easy to clear workspace-specific cache

## RBAC (Role-Based Access Control)

### User Roles

| Role | Permissions |
|------|-------------|
| `admin` | Full workspace access, user management |
| `data_scientist` | Model management, reflection analysis |
| `ml_engineer` | Deployment, monitoring configuration |
| `ops` | Alert management, read-only dashboards |
| `viewer` | Dashboard access only |

### Auth Header

```
X-User-Role: admin
X-User-ID: user-uuid
X-Workspace-ID: workspace-uuid
```

### Implementation

```python
from app.security_rbac import check_permission

@router.get("/models")
async def list_models(
    workspace_id: str = Depends(get_workspace_id),
    role: str = Depends(get_user_role)
):
    check_permission(role, "read:models")
    # ... implementation
```

## Schema Strategy Options

### Default: Shared Schema with RLS
- All tenants share database schema
- RLS policies enforce isolation
- Cost-effective for most use cases

### Enterprise: Schema-per-tenant
- Each tenant gets own schema
- For compliance-heavy enterprise clients
- Requires explicit enablement

```python
# Enable schema-per-tenant (enterprise feature)
workspace = get_workspace(workspace_id)
if workspace.schema_isolation:
    # Use tenant-specific schema
    cursor.execute(f"SET search_path TO workspace_{workspace_id}")
```

## Testing Multi-tenancy

```bash
# Test workspace isolation
pytest tests/api/test_multi_tenancy.py -v

# Test RLS policies
pytest tests/test_rbac_endpoints.py -v
```

## Phase 3 Status

Currently in **Phase 3** of multi-tenancy implementation:
- [x] Workspace context on client
- [x] Workspace switcher UI
- [x] Skeleton RLS migrations
- [ ] Finalize RBAC/RLS policies
- [ ] Implement workspace provisioning