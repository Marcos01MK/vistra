import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Retorno do login Google/Discord (OAuth): troca o código por sessão.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    if (supabase) await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(`${origin}/app`);
}
