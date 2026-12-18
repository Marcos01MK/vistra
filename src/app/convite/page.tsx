"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { siteConfig } from "@/config/site";

// Beta fechada: valida o código quando possível, mas a criação da conta
// ainda é manual (o admin cria/libera o email). Ativação automática: depois.
export default function ConvitePage() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 6) {
      setMessage("Esse código parece curto demais. Confira e tente de novo.");
      return;
    }
    sessionStorage.setItem("vistra-invite-code", clean);
    const supabase = createClient();
    if (!supabase) {
      setMessage("Código guardado neste aparelho.");
      return;
    }
    setBusy(true);

    // 1) RPC opcional (supabase/etapa2-convite-rpc.sql): valida sem expor a tabela.
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "validate_invite_code",
      { p_code: clean },
    );
    if (!rpcError && typeof rpcData === "string") {
      setBusy(false);
      setMessage(
        rpcData === "valid"
          ? "Código válido e ainda não usado. Nesta beta, quem te convidou cria sua conta ou libera seu email — depois é só entrar. A ativação automática chega numa próxima etapa."
          : rpcData === "used"
            ? "Esse código já foi usado. Peça um novo para quem te convidou."
            : rpcData === "expired"
              ? "Esse código expirou. Peça um novo para quem te convidou."
              : "Não encontrei esse código. Confira as letras e tente de novo.",
      );
      return;
    }

    // 2) Sem RPC: a tabela de convites é só do admin (RLS), então quem não
    //    está logado não consegue confirmar sozinho. Dizemos isso com calma.
    const { data: rows } = await supabase
      .from("invite_codes")
      .select("code, used_at, expires_at")
      .eq("code", clean)
      .limit(1);
    setBusy(false);
    if (rows && rows.length > 0) {
      const invite = rows[0] as { used_at: string | null; expires_at: string | null };
      if (invite.used_at) setMessage("Esse código já foi usado. Peça um novo.");
      else if (invite.expires_at && new Date(invite.expires_at) < new Date())
        setMessage("Esse código expirou. Peça um novo.");
      else
        setMessage(
          "Código válido e ainda não usado. Quem te convidou cria sua conta ou libera seu email — depois é só entrar.",
        );
      return;
    }
    setMessage(
      "Código guardado neste aparelho. Nesta beta a confirmação é manual: quem te convidou cria sua conta ou libera seu email, e aí você entra normalmente. A ativação automática do convite chega numa próxima etapa.",
    );
  }

  return (
    <div className="mx-auto max-w-sm py-14">
      <h1 className="text-3xl font-bold">Convite {siteConfig.name}</h1>
      <p className="muted mt-2">
        A beta é fechada e pequena de propósito — poucas pessoas, escolhidas a
        dedo. Se você recebeu um código, ele entra aqui.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-3">
        <label className="block text-sm">
          Código do convite
          <input
            className="input mt-1 uppercase tracking-widest"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="EX.: VISTRA-XXXX"
            required
          />
        </label>
        <button className="btn-primary w-full justify-center" disabled={busy}>
          {busy ? "Conferindo…" : "Conferir código"}
        </button>
      </form>
      {message && <p className="card mt-6 p-4 text-sm">{message}</p>}
      <p className="muted mt-8 text-sm">
        Já tem conta? <Link href="/entrar" className="underline">Entrar</Link>
      </p>
    </div>
  );
}
