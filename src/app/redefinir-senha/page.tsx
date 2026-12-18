"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { siteConfig } from "@/config/site";

// Destino do link "redefinir senha" enviado pelo Supabase por email.
// O link traz uma sessão temporária de recuperação (código na URL ou
// tokens no hash); com ela, o usuário define a nova senha.
export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;

    async function init() {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

      // Link expirado/inválido: o Supabase devolve o erro na URL.
      if (query.get("error") || hash.get("error")) {
        if (!cancelled) setFailed(true);
        return;
      }

      // Fluxo PKCE: ?code=... na URL.
      const code = query.get("code");
      if (code) {
        await supabase!.auth.exchangeCodeForSession(code);
      }

      // Template novo do Supabase: ?token_hash=...&type=recovery
      const tokenHash = query.get("token_hash");
      if (tokenHash) {
        await supabase!.auth.verifyOtp({
          type: "recovery",
          token_hash: tokenHash,
        });
      }

      // Fluxo implícito: tokens no hash (#access_token=...&refresh_token=...).
      // Não confiamos só no detectSessionInUrl: aplicamos a sessão na mão.
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      if (accessToken && refreshToken) {
        await supabase!.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
      }

      // Confirma a sessão, com algumas tentativas (o cliente pode ainda
      // estar processando a URL).
      for (let attempt = 0; attempt < 10 && !cancelled; attempt++) {
        const { data } = await supabase!.auth.getSession();
        if (data.session) {
          if (!cancelled) setReady(true);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      if (!cancelled) setFailed(true);
    }
    init();

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (password.length < 6) {
      setMessage("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setMessage("As duas senhas não são iguais. Confira e tente de novo.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setMessage(
        "Não consegui trocar a senha. O link pode ter expirado — peça um novo na tela de entrar.",
      );
    } else {
      router.push("/app");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-sm py-14">
      <h1 className="text-3xl font-bold">Nova senha</h1>
      <p className="muted mt-2">
        Defina a nova senha da sua conta no {siteConfig.name}.
      </p>

      {!ready ? (
        <p className="card mt-6 p-4 text-sm">
          {failed ? (
            <>
              Esse link de recuperação expirou ou já foi usado. Volte para{" "}
              <Link href="/entrar" className="underline">
                entrar
              </Link>{" "}
              e peça um novo em “Esqueci minha senha” — e abra o email mais
              recente, clicando uma vez só.
            </>
          ) : (
            "Validando o link de recuperação…"
          )}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-3">
          <label className="block text-sm">
            Nova senha
            <input
              className="input mt-1"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
          <label className="block text-sm">
            Repita a nova senha
            <input
              className="input mt-1"
              type="password"
              required
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
          </label>
          <button className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? "Salvando…" : "Salvar nova senha e entrar"}
          </button>
        </form>
      )}

      {message && <p className="card mt-6 p-4 text-sm">{message}</p>}
    </div>
  );
}
