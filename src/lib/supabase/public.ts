import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Cookie-free public client for edge-cached reads (storefront catalog & public settings)
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
