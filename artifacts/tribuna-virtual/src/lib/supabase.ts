import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Singleton guard: reuse existing instance across HMR reloads
const GLOBAL_KEY = '__tribuna_supabase__';
const g = globalThis as typeof globalThis & { [GLOBAL_KEY]?: SupabaseClient };

if (!g[GLOBAL_KEY]) {
  g[GLOBAL_KEY] = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // Bypass navigator.locks to prevent React Strict Mode lock contention
      lock: <R>(_name: string, _acquireTimeout: number, fn: () => Promise<R>): Promise<R> => fn(),
    },
  });
}

export const supabase = g[GLOBAL_KEY]!;
