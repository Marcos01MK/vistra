"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

// Navegação do topo que sabe se a pessoa já entrou.
export function AuthNav() {
  const [logged, setLogged] = useState<boolean | null>(null);
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setLogged(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setLogged(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setLogged(!!session),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  if (logged) {
    return (
      <Link href="/app" className="btn-primary">
        Abrir o app
      </Link>
    );
  }
  return (
    <>
      <Link href="/convite" className="btn-ghost">
        Tenho convite
      </Link>
      <Link href="/entrar" className="btn-primary">
        Entrar
      </Link>
    </>
  );
}
