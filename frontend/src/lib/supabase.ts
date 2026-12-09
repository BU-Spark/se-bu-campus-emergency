import { createClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * Shared Supabase client, or null when the app was built without its configuration. The app then runs on
 * its offline copy of the data (see services/emergency-data.ts) instead of crashing.
 * The app only reads public content, so sessions are not persisted; enable session storage here when
 * authentication is added.
 */
export const supabase =
  supabaseUrl && supabasePublishableKey
    ? createClient<Database>(supabaseUrl, supabasePublishableKey, {
        // Retrying a failed request would keep the user waiting; the app shows its offline data instead.
        db: { retry: false },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null;

if (!supabase) {
  console.error(
    'Missing Supabase configuration, so the app is showing its offline data. Copy frontend/.env.example to frontend/.env, fill in the values, then restart Expo.'
  );
}
