"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// Retorna null quando o Supabase ainda não foi configurado (.env.local),
// para a interface abrir e explicar o que falta em vez de quebrar.
export function createClient() {
  const env = supabaseEnv();
  if (!env) return null;
  return createBrowserClient(env.url, env.anonKey);
}
