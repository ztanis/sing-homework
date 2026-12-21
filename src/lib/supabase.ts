import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

/**
 * New publishable/secret keys are not JWTs. Supabase rejects them in
 * `Authorization: Bearer …` with 403. Keep them on `apikey` only; reserve
 * Authorization for a real user access token.
 */
function fetchWithoutNonJwtBearer(apiKey: string): typeof fetch {
  const isNonJwtKey =
    apiKey.startsWith('sb_publishable_') || apiKey.startsWith('sb_secret_');

  return async (input, init) => {
    if (!isNonJwtKey) {
      return fetch(input, init);
    }

    const headers = new Headers(init?.headers);
    if (!headers.has('apikey')) {
      headers.set('apikey', apiKey);
    }

    const authorization = headers.get('Authorization');
    if (authorization === `Bearer ${apiKey}`) {
      headers.delete('Authorization');
    }

    return fetch(input, { ...init, headers });
  };
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      global: {
        fetch: fetchWithoutNonJwtBearer(anonKey!),
      },
    })
  : null;
