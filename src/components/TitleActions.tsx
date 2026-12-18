"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatScore } from "@/lib/format";

// Avaliar (0–10), status da categoria e salvar na lista "Salvos".
export function TitleActions({
  meId,
  titleId,
  statusLabels,
  initialScore,
  initialStatus,
  initialSaved,
}: {
  meId: string;
  titleId: string;
  statusLabels: string[];
  initialScore: number | null;
  initialStatus: string | null;
  initialSaved: boolean;
}) {
  const router = useRouter();
  const [score, setScore] = useState<number>(initialScore ?? 8);
  const [savedScore, setSavedScore] = useState<number | null>(initialScore);
  const [status, setStatus] = useState<string | null>(initialStatus);
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function saveScore() {
    const supabase = createClient();
    if (!supabase) return;
    setBusy("score");
    const { error } = await supabase.from("ratings").upsert(
      { user_id: meId, title_id: titleId, score },
      { onConflict: "user_id,title_id" },
    );
    setBusy(null);
    if (error) setMessage("Não consegui salvar sua nota. Tente de novo.");
    else {
      setSavedScore(score);
      setMessage(`Sua nota: ${formatScore(score)}`);
      router.refresh();
    }
  }

  async function removeScore() {
    const supabase = createClient();
    if (!supabase) return;
    setBusy("score");
    const { error } = await supabase
      .from("ratings")
      .delete()
      .eq("user_id", meId)
      .eq("title_id", titleId);
    setBusy(null);
    if (!error) {
      setSavedScore(null);
      setMessage("Nota removida.");
      router.refresh();
    }
  }

  async function chooseStatus(label: string) {
    const supabase = createClient();
    if (!supabase) return;
    setBusy("status");
    if (status === label) {
      const { error } = await supabase
        .from("user_title_status")
        .delete()
        .eq("user_id", meId)
        .eq("title_id", titleId);
      if (!error) setStatus(null);
    } else {
      const { error } = await supabase.from("user_title_status").upsert(
        { user_id: meId, title_id: titleId, status: label },
        { onConflict: "user_id,title_id" },
      );
      if (!error) setStatus(label);
    }
    setBusy(null);
    router.refresh();
  }

  async function toggleSaved() {
    const supabase = createClient();
    if (!supabase) return;
    setBusy("saved");
    // Lista padrão "Salvos": cria se ainda não existir.
    let { data: list } = await supabase
      .from("lists")
      .select("id")
      .eq("user_id", meId)
      .eq("name", "Salvos")
      .maybeSingle();
    if (!list) {
      const { data: created, error } = await supabase
        .from("lists")
        .insert({ user_id: meId, name: "Salvos", is_public: true })
        .select("id")
        .single();
      if (error || !created) {
        setBusy(null);
        setMessage("Não consegui criar sua lista Salvos.");
        return;
      }
      list = created;
    }
    const { error } = saved
      ? await supabase
          .from("list_items")
          .delete()
          .eq("list_id", list.id)
          .eq("title_id", titleId)
      : await supabase
          .from("list_items")
          .insert({ list_id: list.id, title_id: titleId });
    setBusy(null);
    if (!error) {
      setSaved(!saved);
      router.refresh();
    }
  }

  return (
    <section className="card p-5" aria-label="Sua relação com esta obra">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-bold">Sua nota</h2>
          <p className="muted text-sm">
            {savedScore !== null
              ? `Você avaliou com ${formatScore(savedScore)} — pode mudar quando quiser.`
              : "De 0 a 10, com meia casa se quiser."}
          </p>
        </div>
        <span className="text-4xl font-bold tabular-nums">{formatScore(score)}</span>
      </div>
      <input
        type="range"
        min={0}
        max={10}
        step={0.5}
        value={score}
        onChange={(e) => setScore(Number(e.target.value))}
        className="score-range mt-3"
        aria-label="Nota de 0 a 10"
      />
      <div className="muted flex justify-between text-xs">
        <span>0</span>
        <span>5</span>
        <span>10</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={saveScore} disabled={busy === "score"}>
          {savedScore !== null ? "Atualizar nota" : "Avaliar"}
        </button>
        {savedScore !== null && (
          <button type="button" className="btn-ghost" onClick={removeScore} disabled={busy === "score"}>
            Remover nota
          </button>
        )}
        <button
          type="button"
          className={saved ? "btn-primary" : "btn-ghost"}
          onClick={toggleSaved}
          disabled={busy === "saved"}
          aria-pressed={saved}
        >
          {saved ? "Salvo" : "Salvar"}
        </button>
      </div>

      {statusLabels.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold">Status</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {statusLabels.map((label) => (
              <button
                key={label}
                type="button"
                className="chip"
                aria-pressed={status === label}
                disabled={busy === "status"}
                onClick={() => chooseStatus(label)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="muted mt-2 text-xs">Toque de novo no status atual para limpar.</p>
        </div>
      )}

      {message && <p className="mt-4 text-sm">{message}</p>}
    </section>
  );
}
