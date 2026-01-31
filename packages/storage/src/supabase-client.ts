/**
 * Supabase Client Configuration
 *
 * Configured for storage and other Supabase services.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Environment validation
 */
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

/**
 * Check if Supabase is configured
 */
export function isSupabaseConfigured(): boolean {
  return !!(SUPABASE_URL && (SUPABASE_KEY || SUPABASE_SERVICE_KEY));
}

/**
 * Create Supabase client for browser/public access
 */
let publicClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error('Supabase not configured. Set SUPABASE_URL and SUPABASE_KEY.');
  }

  if (!publicClient) {
    publicClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return publicClient;
}

/**
 * Create Supabase admin client for server-side operations
 *
 * Uses service role key for elevated privileges.
 */
let adminClient: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient {
  if (!SUPABASE_URL) {
    throw new Error('SUPABASE_URL not configured');
  }

  const key = SUPABASE_SERVICE_KEY || SUPABASE_KEY;
  if (!key) {
    throw new Error('SUPABASE_SERVICE_KEY or SUPABASE_KEY not configured');
  }

  if (!adminClient) {
    adminClient = createClient(SUPABASE_URL, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return adminClient;
}

/**
 * Storage bucket names
 */
export const STORAGE_BUCKETS = {
  /** Tenant files - private per tenant */
  TENANT_FILES: 'tenant-files',
  /** Public assets - CDN accessible */
  PUBLIC_ASSETS: 'public-assets',
  /** User avatars */
  AVATARS: 'avatars',
  /** Temporary uploads */
  TEMP: 'temp-uploads',
} as const;

export type StorageBucket = typeof STORAGE_BUCKETS[keyof typeof STORAGE_BUCKETS];

export default {
  getSupabaseClient,
  getSupabaseAdminClient,
  isSupabaseConfigured,
  STORAGE_BUCKETS,
};
