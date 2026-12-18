"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function PostComposer({
  meId,
  works,
}: {
  meId: string;
  works: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [titleId, setTitleId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const text = content.trim();
    if (!text || busy) return;
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("posts").insert({
      user_id: meId,
      content: text.slice(0, 2000),
      title_id: titleId || null,
    });
    setBusy(false);
    if (error) {
      setError("Não consegui publicar. Tente de novo.");
      return;
    }
    setContent("");
    setTitleId("");
    router.refresh();
  }

  return (
    <form onSubmit={publish} className="card p-4">
      <label className="sr-only" htmlFor="post-content">
        Escrever um post
      </label>
      <textarea
        id="post-content"
        className="input min-h-[88px] resize-y"
        placeholder="O que você está vendo, jogando ou lendo?"
        maxLength={2000}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="text-sm">
          <span className="muted mr-2">Sobre uma obra (opcional)</span>
          <select
            className="input inline-block w-auto py-2"
            value={titleId}
            onChange={(e) => setTitleId(e.target.value)}
          >
            <option value="">Nenhuma</option>
            {works.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>
        </label>
        <button className="btn-primary" disabled={busy || !content.trim()}>
          {busy ? "Publicando…" : "Publicar"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm">{error}</p>}
    </form>
  );
}
