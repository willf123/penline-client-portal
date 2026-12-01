import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

let client: ReturnType<typeof createClient<Database>> | undefined;

/**
 * Privileged client (secret key, bypasses RLS). Server-only.
 * Use it ONLY for writes, after the caller has been authorized and access has
 * been proven by reading the target row through the user's RLS client.
 */
export function adminClient() {
  if (client) return client;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Missing SUPABASE_SECRET_KEY (server-only). Add it to .env.local.");
  client = createClient<Database>(supabaseEnv().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
