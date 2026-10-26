import { createClient } from "@supabase/supabase-js";

// Supabase environment variables
const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-project.supabase.co";
// Clean URL: strip /rest/v1 or trailing slashes so both root URL and rest URL work smoothly
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

// Is Supabase configured with real credentials?
export const isSupabaseConfigured =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !(process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder-project");

// Singleton client to prevent multiple instances during HMR
declare global {
  // eslint-disable-next-line no-var
  var __supabaseClient: ReturnType<typeof createClient> | undefined;
}

export const supabase =
  globalThis.__supabaseClient ||
  (globalThis.__supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }));

export default supabase;
