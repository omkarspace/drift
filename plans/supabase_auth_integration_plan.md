# Supabase Authentication Integration Plan

## Overview

This document outlines the plan to replace the custom JWT authentication with Supabase Auth in the AI Model Performance Monitoring platform.

---

## Current Architecture Analysis

### Existing Authentication System
- **User Model**: Custom SQLAlchemy model with username, email, hashed password
- **Token System**: JWT access tokens + refresh tokens stored in localStorage
- **API Keys**: Custom API key management system for programmatic access
- **Backend**: FastAPI with dependency injection for auth validation

### Migration Scope
| Component | Current | Target |
|-----------|---------|--------|
| User Management | Custom SQLAlchemy | Supabase Auth |
| Password Hashing | bcrypt | Supabase Auth (handled) |
| JWT Tokens | Custom JWT | Supabase Sessions |
| OAuth | Not supported | Supabase OAuth (Google, GitHub) |
| API Keys | Custom system | Supabase anon/key + RLS |

---

## Architecture After Supabase Integration

```mermaid
graph TB
    subgraph "Frontend (Next.js)"
        A[Login Page] --> B[Supabase Auth Client]
        B --> C[Session Manager]
        C --> D[API Requests]
    end
    
    subgraph "Supabase"
        E[Supabase Auth]
        F[Supabase DB]
        G[Row Level Security]
    end
    
    subgraph "Backend (FastAPI)"
        H[Auth Middleware]
        I[Supabase Client]
        J[Local DB Sync]
    end
    
    B -->|Authenticate| E
    D -->|Verify Token| H
    H -->|Validate| I
    I -->|Check| E
    I -->|Sync User| J
    J -->|Read/Write| F
    F -->|RLS Policy| G
```

---

## Implementation Steps

### Phase 1: Setup & Configuration

#### 1.1 Supabase Project Setup
- Create Supabase project at supabase.com
- Configure authentication providers:
  - Email/Password (enabled by default)
  - OAuth providers (Google, GitHub)
- Configure site URL and redirect URLs
- Get project URL and anon key

#### 1.2 Environment Configuration
Update `.env` file:
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Keep existing for migration
DATABASE_URL=postgresql://...
```

---

### Phase 2: Frontend Changes

#### 2.1 Install Supabase Client
```bash
cd frontend
npm install @supabase/supabase-js @supabase/ssr
```

#### 2.2 Create Supabase Client Configuration
File: `frontend/src/lib/supabase.ts`
```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

#### 2.3 Create Supabase Auth Context
File: `frontend/src/lib/supabase-auth-context.tsx`
- Wrap application with Supabase session provider
- Handle session state changes
- Provide user context to components
- Auto-refresh sessions

#### 2.4 Update Login Page
File: `frontend/src/app/login/page.tsx`
- Replace custom form with Supabase auth
- Add OAuth provider buttons (Google, GitHub)
- Handle magic link authentication
- Store session in localStorage

#### 2.5 Update Auth Context
File: `frontend/src/lib/auth-context.tsx`
- Integrate Supabase client
- Replace custom token validation
- Use Supabase session for API authentication

---

### Phase 3: Backend Changes

#### 3.1 Install Supabase Python Client
```bash
pip install supabase
```

#### 3.2 Create Supabase Auth Middleware
File: `model_api/app/supabase_auth.py`
```python
from supabase import create_client, Client
from fastapi import HTTPException, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

# Initialize Supabase client
supabase: Client = create_client(
    supabase_url=os.environ["SUPABASE_URL"],
    supabase_key=os.environ["SUPABASE_SERVICE_ROLE_KEY"]
)

async def verify_token(credentials: HTTPAuthorizationCredentials):
    """Verify Supabase JWT token"""
    token = credentials.credentials
    try:
        user = supabase.auth.get_user(token)
        return user
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")
```

#### 3.3 Update API Key Authentication
- Keep API keys for programmatic access
- Validate API keys against Supabase users
- Add rate limiting per user

#### 3.4 User Sync Utility
File: `model_api/app/sync/supabase_sync.py`
- Sync Supabase users to local database
- Create local records on first login
- Update user metadata from Supabase
- Handle user deletion/disable

---

### Phase 4: Migration

#### 4.1 User Migration Script
- Export existing users from local DB
- Create corresponding Supabase Auth users
- Import with same passwords (or reset)
- Verify migration completeness

#### 4.2 Gradual Rollout
- Run in parallel mode initially
- Allow both old and new auth
- Monitor for issues
- Full switch after validation

---

### Phase 5: Security & Polish

#### 5.1 Row Level Security (RLS)
- Configure RLS policies in Supabase
- Restrict access based on user_id
- Protect sensitive data

#### 5.2 Session Management
- Implement secure token refresh
- Handle session expiration
- Add logout across all devices

#### 5.3 Error Handling
- Graceful auth failures
- User-friendly error messages
- Logging for debugging

---

## File Changes Summary

### New Files
| File | Purpose |
|------|---------|
| `frontend/src/lib/supabase.ts` | Supabase client initialization |
| `frontend/src/lib/supabase-auth-context.tsx` | Auth context provider |
| `model_api/app/supabase_auth.py` | Backend auth middleware |
| `model_api/app/sync/supabase_sync.py` | User sync utility |
| `scripts/migrate_users.py` | User migration script |

### Modified Files
| File | Changes |
|------|---------|
| `frontend/package.json` | Add @supabase packages |
| `frontend/src/lib/auth-context.tsx` | Integrate Supabase |
| `frontend/src/app/login/page.tsx` | Update login UI |
| `frontend/src/lib/api.ts` | Use Supabase tokens |
| `model_api/requirements.txt` | Add supabase package |
| `model_api/app/main.py` | Add auth middleware |
| `.env` | Add Supabase config |
| `.env.example` | Document new variables |

---

## Supabase Auth Features After Integration

| Feature | Status |
|---------|--------|
| Email/Password | ✅ Enabled |
| Magic Links | ✅ Enabled |
| OAuth (Google) | ✅ Optional |
| OAuth (GitHub) | ✅ Optional |
| Session Management | ✅ Auto-refresh |
| User Metadata | ✅ Custom fields |
| Multi-factor Auth | ✅ Optional |
| Password Reset | ✅ Built-in |
| Email Confirmation | ✅ Configurable |

---

## Rollback Plan

If issues arise:
1. Keep old auth endpoints running in parallel
2. Use feature flag to switch between auth methods
3. Rollback to custom JWT if needed
4. Supabase can be disabled entirely

---

## Success Criteria

- [ ] Users can sign up/login with email/password
- [ ] OAuth login works with Google/GitHub
- [ ] Sessions auto-refresh correctly
- [ ] API requests authenticated via Supabase tokens
- [ ] Existing API keys continue to work
- [ ] User data syncs between Supabase and local DB
- [ ] Logout clears all sessions
- [ ] Error handling provides clear feedback
