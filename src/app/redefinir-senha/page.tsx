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
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;

    async function init() {
      // Fluxo PKCE: ?code=... na URL.
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        await supabase!.auth.exchangeCodeForSession(code);
      }
      // Fluxo implícito: tokens no hash são consumidos pelo cliente ao
      // carregar (detectSessionInUrl); getSession confirma a sessão.
      const { data } = await supabase!.auth.getSession();
      if (!cancelled && data.session) setReady(true);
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
          Validando o link de recuperação… Se nada acontecer, o link pode ter
          expirado. Volte para{" "}
          <Link href="/entrar" className="underline">
            entrar
          </Link>{" "}
          e peça um novo em “Esqueci minha senha”.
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
