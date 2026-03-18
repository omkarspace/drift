/**
 * Server Actions for Next.js App Router
 * Provides type-safe server-side data mutations
 */

'use server'

import { revalidatePath, revalidateTag } from 'next/cache'

// Type definitions
export interface ActionResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

/**
 * Revalidate dashboard data
 * Call this after model predictions or updates
 */
export async function revalidateDashboard(): Promise<ActionResponse> {
  try {
    revalidatePath('/dashboard')
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to revalidate' 
    }
  }
}

/**
 * Revalidate specific metric data
 */
export async function revalidateMetrics(modelId?: string): Promise<ActionResponse> {
  try {
    revalidatePath('/dashboard')
    revalidatePath('/models')
    return { success: true }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to revalidate metrics' 
    }
  }
}

/**
 * Revalidate alerts data
 */
export async function revalidateAlerts(): Promise<ActionResponse> {
  try {
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to revalidate alerts' 
    }
  }
}

/**
 * Server action for logging a prediction (called from client)
 * This demonstrates Server Actions for mutations
 */
export async function logPredictionFeatureRequest(
  featureName: string
): Promise<ActionResponse<{ feature: string }>> {
  try {
    // In production, this would log to a database or analytics
    console.log(`Feature requested: ${featureName}`)
    
    // Revalidate relevant paths
    revalidatePath('/models')
    
    return { 
      success: true, 
      data: { feature: featureName } 
    }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to log feature request' 
    }
  }
}
