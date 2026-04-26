// Lightweight feature-flag utility for frontend Phase 3.5 rollout controls

export const TENANCY_ONBOARDING_ENABLED = (process.env.NEXT_PUBLIC_TENANCY_ONBOARDING || 'true') === 'true';
export const TENANCY_CANARY_ENABLED = (process.env.NEXT_PUBLIC_TENANCY_CANARY || 'false') === 'true';

export function isEnabled(flagName: string): boolean {
  switch (flagName) {
    case 'TENANCY_ONBOARDING':
      return TENANCY_ONBOARDING_ENABLED;
    case 'TENANCY_CANARY':
      return TENANCY_CANARY_ENABLED;
    default:
      return false;
  }
}

export function canary_for_email(email: string): boolean {
  // Deterministic canary decision by hashing email and comparing against a percent
  const percent = Number(process.env.TENANCY_CANARY_PERCENT || '10');
  if (!percent || percent <= 0) return false;
  const s = String(email || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const mod = h % 100;
  return mod < percent;
}
