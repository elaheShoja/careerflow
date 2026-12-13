import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConnectionOptions {
  url: string;
  key: string;
}

/**
 * Instantiates a Supabase client for CareerFlow persistence operations.
 * Server/orchestration workers pass SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY;
 * Phase 2 Web UI passes VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.
 */
export function createCareerflowSupabaseClient(
  options: SupabaseConnectionOptions,
): SupabaseClient {
  const url = options.url.trim();
  const key = options.key.trim();

  if (!url) {
    throw new Error('Supabase URL is required to initialize @careerflow/db.');
  }
  if (!key) {
    throw new Error(
      'Supabase API key is required to initialize @careerflow/db.',
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
