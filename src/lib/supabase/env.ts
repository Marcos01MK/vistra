export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || url.includes("SEU-PROJETO")) return null;
  return { url, anonKey };
}
export const isSupabaseConfigured = () => supabaseEnv() !== null;
