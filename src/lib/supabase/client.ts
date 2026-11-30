import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client. Uses the publishable key only: Row Level Security
 * in `supabase/migrations` decides what each signed-in user can read or change.
 * Never put a secret or service_role key in a NEXT_PUBLIC_ variable.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigError =
  url && key
    ? null
    : "Supabase isn’t configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart the server.";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!url || !key) throw new Error(supabaseConfigError ?? "Supabase isn’t configured.");
  client ??= createBrowserClient(url, key);
  return client;
}
