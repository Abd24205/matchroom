import { createClient } from "@supabase/supabase-js";

// Browser client: keeps the login session and powers realtime chat.
export const supabaseBrowser = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
