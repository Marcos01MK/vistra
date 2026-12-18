"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { siteConfig } from "@/config/site";

function EntrarForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/app";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  // Já entrou? Vai direto para o app.
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace(next.startsWith("/app") ? next : "/app");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setMessage("O Supabase ainda não foi configurado neste ambiente. Veja o README.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) {
      setMessage(
        `Não consegui entrar (${error.message}). Confira email e senha — a conta precisa ter sido criada por quem te convidou (o cadastro público está fechado).`,
      );
    } else {
      router.push(next.startsWith("/app") ? next : "/app");
      router.refresh();
    }
  }

  async function resetPassword() {
    if (!supabase) {
      setMessage("O Supabase ainda não foi configurado. Veja o README.");
      return;
    }
    if (!email.trim()) {
      setMessage("Preencha seu email acima e clique em “Esqueci minha senha” de novo.");
      return;
    }
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${siteUrl}/redefinir-senha`,
    });
    setMessage(
      error
        ? `Não consegui enviar o email de recuperação (${error.message}). Se for limite de envios, espere alguns minutos e tente de novo.`
        : "Se esse email tiver conta no VISTRA, um link para criar nova senha acabou de ser enviado. Confira sua caixa de entrada.",
    );
  }

  async function signInOAuth(provider: "google" | "discord") {
    if (!supabase) {
      setMessage("O Supabase ainda não foi configurado neste ambiente. Veja o README.");
      return;
    }
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${siteUrl}/auth/callback` },
    });
    if (error) setMessage("Esse login ainda não está ativado no Supabase. Veja o README.");
  }

  return (
    <div className="mx-auto max-w-sm py-14">
      <h1 className="text-3xl font-bold">Entrar no {siteConfig.name}</h1>
      <p className="muted mt-2">
        Beta fechada: só entra quem foi convidado. Não há cadastro público.
      </p>

      {!supabase && (
        <p className="card mt-6 p-4 text-sm">
          Ambiente ainda sem Supabase configurado. A interface está pronta;
          falta preencher o <code>.env.local</code> (passo a passo no README).
        </p>
      )}

      <form onSubmit={signIn} className="mt-8 space-y-3">
        <label className="block text-sm">
          Email
          <input
            className="input mt-1"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        <label className="block text-sm">
          Senha
          <input
            className="input mt-1"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        <button className="btn-primary w-full justify-center" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <button
        type="button"
        className="muted mt-3 text-sm underline"
        onClick={resetPassword}
      >
        Esqueci minha senha
      </button>

      <div className="my-6 flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1" style={{ background: "var(--border)" }} />
        <span className="muted text-xs">ou</span>
        <span className="h-px flex-1" style={{ background: "var(--border)" }} />
      </div>

      <div className="space-y-3">
        <button className="btn-ghost w-full justify-center" onClick={() => signInOAuth("google")}>
          Continuar com Google
        </button>
        <button className="btn-ghost w-full justify-center" onClick={() => signInOAuth("discord")}>
          Continuar com Discord
        </button>
      </div>
      <p className="muted mt-3 text-center text-xs">
        Google/Discord só funcionam se o admin ativar no Supabase.
      </p>

      {message && <p className="card mt-6 p-4 text-sm">{message}</p>}

      <p className="muted mt-8 text-sm">
        Recebeu um código? <Link href="/convite" className="underline">Usar convite</Link>
      </p>
    </div>
  );
}

export default function EntrarPage() {
  return (
    <Suspense>
      <EntrarForm />
    </Suspense>
  );
}
