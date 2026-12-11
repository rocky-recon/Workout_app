// The one Supabase client for the journal. Loaded only when someone opens the journal (or
// already has a session), so visitors who just want the workout don't download it.

import { createClient } from "@supabase/supabase-js";
import { AUTH_STORAGE_KEY, SUPABASE } from "./journal.js";

export const supabase = createClient(SUPABASE.url, SUPABASE.publishableKey, {
  auth: {
    // PKCE: an email link alone can't sign someone in; it must be opened in the browser that
    // asked for it.
    flowType: "pkce",
    storageKey: AUTH_STORAGE_KEY,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
