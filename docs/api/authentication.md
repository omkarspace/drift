# Authentication

Authentication and authorization in Darpan.

## Auth Architecture

Darpan has multiple auth systems that coexist:

| System | Status | Used By |
|--------|--------|---------|
| `security.py` — DB-backed JWT + API key manager | Active | 11 routers |
| `security_rbac.py` — X-User-Role header RBAC | Active | 12 routers |
| `auth.py` — Standalone in-memory API key auth | Unused (dead code) | — |
| `supabase_auth.py` — Supabase JWT verification | Unused (dead code) | — |

A unified auth middleware is planned but not yet implemented.

## API Keys

### Creating API Keys

```
POST /api/v1/api-keys
```

```bash
curl -X POST http://localhost:8000/api/v1/api-keys \
  -H "Content-Type: application/json" \
  -d '{"name": "production", "scopes": ["read:all"]}'
```

API keys use a `dk_` prefix (not environment-based prefixes).

### Key Scopes

| Scope | Description |
|-------|-------------|
| `read:all` | Read everything (default) |
| `predict` | Run predictions |

Full RBAC scope system is planned.

### Using API Keys

API keys are sent in the `X-API-Key` header:

```bash
curl http://localhost:8000/api/v1/models \
  -H "X-API-Key: dk_abc123..."
```

```python
from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="http://localhost:8000",
    api_key="dk_abc123...",
    model_id="production-model"
)
```

## Role-Based Access Control

The `X-User-Role` header controls authorization on most endpoints:

| Role | Permissions |
|------|-------------|
| `admin` | Full access |
| `data_scientist` | Model CRUD, reflection analysis |
| `ml_engineer` | Deployment, monitoring config |
| `ops` | Alert management, read-only |
| `viewer` | Dashboard access only |

```python
headers = {
    "X-User-Role": "admin",
}
```

Note: `X-User-ID` and `X-Workspace-ID` headers are documented but not yet processed by the backend.

## JWT Authentication (Planned)

JWT login at `/auth/login` and token refresh at `/auth/refresh` are documented in the API spec but the auth router is not yet registered in the application. Currently authentication uses the `X-User-Role` header or API keys directly.

## Supabase Auth (Frontend)

The Next.js frontend uses Clerk for authentication:

```javascript
import { useUser } from "@clerk/nextjs";

function Dashboard() {
  const { user } = useUser();
  console.log(user.id, user.email);
}
```

## Troubleshooting

### 401 Unauthorized

- Check API key format (should start with `dk_`)
- Verify the `X-API-Key` header is being sent
- Confirm role has required scope

### 403 Forbidden

- Check `X-User-Role` header value
- Verify role permissions
