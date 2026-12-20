/**
 * Validated frontend environment configuration.
 * All public env vars are parsed once here — never read process.env directly in components.
 */

import { z } from 'zod'

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url()
    .default('http://localhost:8000'),
  NEXT_PUBLIC_APP_NAME: z.string().default('Darpan'),
  NEXT_PUBLIC_ENABLE_DEMO_MODE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
})

const parsed = envSchema.safeParse({
  NEXT_PUBLIC_API_URL:
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || 'Darpan',
  NEXT_PUBLIC_ENABLE_DEMO_MODE:
    process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE || 'false',
})

if (!parsed.success) {
  console.error(
    '[env] Invalid frontend environment variables:',
    parsed.error.flatten().fieldErrors
  )
}

export const env = parsed.success
  ? parsed.data
  : {
      NEXT_PUBLIC_API_URL: 'http://localhost:8000',
      NEXT_PUBLIC_APP_NAME: 'Darpan',
      NEXT_PUBLIC_ENABLE_DEMO_MODE: false,
    }
