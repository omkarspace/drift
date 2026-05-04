# User Login Flow

## 🚀 User Journey

```
┌─────────────────────────────────────────────────────────────┐
│                     darpan-frontend                        │
│                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   /page      │───▶│ /sign-in     │───▶│ /sign-up     │  │
│  │  (Landing)   │    │  (SignIn)    │    │  (SignUp)    │  │
│  └──────────────┘    └──────────────┘    └──────────────┘  │
│        │                   │                   │         │
│        │                   ▼                   ▼         │
│        │            ┌──────────────┐    ┌──────────────┐ │
│        │            │  Clerk SDK   │    │  Clerk SDK   │ │
│        │            │  (Sign In)  │    │  (Sign Up)   │ │
│        │            └──────────────┘    └──────────────┘ │
│        │                                       │         │
│        ▼                                       │         │
│  ┌──────────────┐                              │         │
│  │ Clerk Middle│                              │         │
│  │ /middleware │◀─────────────────────────────┘         │
│  └──────────────┘                                    │
│        │                                              │
│        ▼                                              │
│  ┌──────────────┐                                      │
│  │  Protected  │                                      │
│  │   Pages    │                                      │
│  │ /observab  │                                      │
│  │ /datasets │                                       │
│  │ /governance│◀────────── (signed-in only)          │
│  └──────────────┘                                      │
└─────────────────────────────────────────────────────────────┘
```

## 📋 Step by Step

### 1. First Visit
```
User → http://localhost:3000
  ↓
middleware.ts checks auth
  ↓
Not signed in → Show SignIn/SignUp buttons in header
```

### 2. Sign Up  
```
User clicks "Sign Up"
  ↓
/sign-up page loads
  ↓
Clerk SignUp component renders
  ↓
User enters email/password
  ↓
Clerk validates → Creates user
  ↓
Redirects to /
```

### 3. Sign In
```
User clicks "Sign In"  
  ↓
/sign-in page loads
  ↓
Clerk SignIn component renders
  ↓
User enters credentials
  ↓
Clerk validates → Returns JWT
  ↓
Redirects to /
```

### 4. Authenticated
```
JWT stored in cookie by Clerk
  ↓
middleware allows access
  ↓
Header shows UserButton (profile icon)
  ↓
Can access all protected routes
```

## ✅ Verification Checklist

- [ ] Clerk keys in `.env.local`
- [ ] `middleware.ts` loads
- [ ] `ClerkProvider` in `app/layout.tsx`
- [ ] `/sign-in` page exists
- [ ] `/sign-up` page exists
- [ ] Sign in button redirects to `/` after success
- [ ] UserButton shows when logged in

## 🔧 Common Issues

| Issue | Fix |
|-------|-----|
| "Clerk not configured" | Add keys to `.env.local` |
| Infinite redirect loop | Fix `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` |
| UserButton not showing | Wait a few seconds for auth |
| 403 on protected routes | Check middleware matcher |