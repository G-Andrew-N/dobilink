import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail early in development if env vars are missing
  // We intentionally do not log keys; just inform about missing config.
  console.warn("Supabase environment variables are not set.");
}

export const supabase = createClient(supabaseUrl || "", supabaseAnonKey || "");

export default supabase;
