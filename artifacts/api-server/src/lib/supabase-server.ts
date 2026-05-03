import { createClient } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';

const supabaseUrl      = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAnonKey  = process.env.VITE_SUPABASE_ANON_KEY!;

export function createServiceClient() {
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// ── AUTH TOKEN CACHE ─────────────────────────────────────────────────────────
// Eliminates the Supabase network round-trip (~400–1500ms) on every request.
// Tokens are cached for 4 minutes; Supabase JWTs are valid for 1 hour.
// ─────────────────────────────────────────────────────────────────────────────

const AUTH_CACHE_TTL_MS = 4 * 60 * 1000; // 4 minutes
const AUTH_CACHE_MAX    = 500;

interface CachedAuth { user: User; expiresAt: number }
const authCache = new Map<string, CachedAuth>();

function pruneAuthCache() {
  const now = Date.now();
  for (const [token, entry] of authCache) {
    if (entry.expiresAt <= now) authCache.delete(token);
  }
}

function makeUserClient(token: string) {
  // createClient is O(1) — just sets up configuration objects, no network call
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth:   { autoRefreshToken: false, persistSession: false },
  });
}

export async function authenticateRequest(authHeader: string | undefined) {
  if (!authHeader?.startsWith('Bearer ')) {
    return { error: 'Unauthorized' as const };
  }
  const token = authHeader.slice(7); // faster than split

  // ── Cache hit ──
  const cached = authCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return { user: cached.user, supabase: makeUserClient(token) };
  }

  // ── Cache miss — verify with Supabase (network call) ──
  const { data: { user }, error } = await makeUserClient(token).auth.getUser(token);
  if (error || !user) return { error: 'Invalid token' as const };

  // Store in cache
  authCache.set(token, { user, expiresAt: Date.now() + AUTH_CACHE_TTL_MS });

  // Prune stale entries when cache grows large
  if (authCache.size > AUTH_CACHE_MAX) pruneAuthCache();

  return { user, supabase: makeUserClient(token) };
}
