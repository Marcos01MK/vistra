"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

// Primeiro acesso: trocar o username gerado automaticamente.
export function OnboardingForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = username.trim();
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(clean)) {
      setMessage("Username: 3 a 30 caracteres (letras, números, _ . -).");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ username: clean, display_name: displayName.trim(), bio: bio.trim() })
      .eq("id", profile.id);
    setBusy(false);
    if (error) {
      setMessage(
        error.code === "23505"
          ? "Esse @username já está em uso. Escolha outro."
          : "Não consegui salvar. Tente de novo.",
      );
      return;
    }
    localStorage.setItem("vistra-onboarding-dismissed", "1");
    router.push(`/app/u/${clean}`);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-5">
      <label className="block text-sm">
        Seu @username
        <input
          className="input mt-1"
          placeholder="ex.: sauruszenze"
          value={username}
          maxLength={30}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <span className="muted mt-1 block text-xs">
          Hoje você é @{profile.username} (gerado automaticamente).
        </span>
      </label>
      <label className="block text-sm">
        Nome de exibição
        <input
          className="input mt-1"
          value={displayName}
          maxLength={60}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        Bio (opcional)
        <textarea
          className="input mt-1 min-h-[80px] resize-y"
          value={bio}
          maxLength={500}
          placeholder="O que você curte assistir, jogar e ler?"
          onChange={(e) => setBio(e.target.value)}
        />
      </label>
      {message && <p className="text-sm">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Salvando…" : "Salvar e ver meu perfil"}
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => router.push("/app/editar-perfil")}
        >
          Quero banner e GIF também
        </button>
      </div>
    </form>
  );
}
