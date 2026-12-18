"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";
import type { Category, Genre, Platform } from "@/lib/types";

// Admin mínimo: cadastrar obra e plataforma (RLS só deixa admin escrever).
export function AdminForms({
  categories,
  platforms,
  genres,
}: {
  categories: Category[];
  platforms: Platform[];
  genres: Genre[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Obra
  const [title, setTitle] = useState("");
  const [originalTitle, setOriginalTitle] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [year, setYear] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [backdropUrl, setBackdropUrl] = useState("");
  const [duration, setDuration] = useState("");
  const [ageRating, setAgeRating] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);

  // Plataforma
  const [platformName, setPlatformName] = useState("");
  const [platformLogo, setPlatformLogo] = useState("");
  const [platformSite, setPlatformSite] = useState("");
  const [platformType, setPlatformType] = useState("streaming");

  function toggle(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function createTitle(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || busy) return;
    if (!title.trim() || !categoryId) {
      setMessage("Obra precisa de título e categoria.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const baseSlug = slugify(title) || "obra";
    let inserted: { id: string; slug: string } | null = null;
    // Slug único: se colidir, tenta com sufixo curto.
    for (const slug of [baseSlug, `${baseSlug}-${Date.now().toString(36).slice(-4)}`]) {
      const { data, error } = await supabase
        .from("titles")
        .insert({
          category_id: categoryId,
          title: title.trim(),
          slug,
          original_title: originalTitle.trim() || null,
          synopsis: synopsis.trim(),
          poster_url: posterUrl.trim() || null,
          backdrop_url: backdropUrl.trim() || null,
          release_year: year ? Number(year) : null,
          duration_or_pages: duration.trim() || null,
          age_rating: ageRating.trim() || null,
        })
        .select("id, slug")
        .single();
      if (!error && data) {
        inserted = data;
        break;
      }
      if (error && error.code !== "23505") {
        setBusy(false);
        setMessage("Não consegui cadastrar a obra. Confira os campos.");
        return;
      }
    }
    if (!inserted) {
      setBusy(false);
      setMessage("Não consegui cadastrar a obra (slug duplicado).");
      return;
    }
    if (selectedPlatforms.length > 0) {
      await supabase.from("title_platforms").insert(
        selectedPlatforms.map((platform_id) => ({
          title_id: inserted!.id,
          platform_id,
        })),
      );
    }
    if (selectedGenres.length > 0) {
      await supabase.from("title_genres").insert(
        selectedGenres.map((genre_id) => ({ title_id: inserted!.id, genre_id })),
      );
    }
    setBusy(false);
    setMessage(`Obra "${title.trim()}" cadastrada. Já aparece no catálogo.`);
    setTitle("");
    setOriginalTitle("");
    setYear("");
    setSynopsis("");
    setPosterUrl("");
    setBackdropUrl("");
    setDuration("");
    setAgeRating("");
    setSelectedPlatforms([]);
    setSelectedGenres([]);
    router.refresh();
  }

  async function createPlatform(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || busy) return;
    if (!platformName.trim()) {
      setMessage("Plataforma precisa de nome.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.from("platforms").insert({
      name: platformName.trim(),
      slug: slugify(platformName) || `plataforma-${Date.now().toString(36)}`,
      logo_url: platformLogo.trim() || null,
      official_url: platformSite.trim() || null,
      type: platformType,
      sort_order: platforms.length + 1,
    });
    setBusy(false);
    if (error) {
      setMessage(
        error.code === "23505"
          ? "Já existe uma plataforma com esse nome/slug."
          : "Não consegui cadastrar a plataforma.",
      );
      return;
    }
    setMessage(`Plataforma "${platformName.trim()}" cadastrada — já entra nos filtros do catálogo.`);
    setPlatformName("");
    setPlatformLogo("");
    setPlatformSite("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {message && <p className="card p-4 text-sm">{message}</p>}

      <form onSubmit={createTitle} className="card space-y-4 p-5">
        <h2 className="font-bold">Cadastrar obra</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Título *
            <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="block text-sm">
            Título original
            <input className="input mt-1" value={originalTitle} onChange={(e) => setOriginalTitle(e.target.value)} />
          </label>
          <label className="block text-sm">
            Categoria *
            <select className="input mt-1" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Ano
            <input className="input mt-1" type="number" min={1800} max={2200} value={year} onChange={(e) => setYear(e.target.value)} />
          </label>
          <label className="block text-sm">
            Capa (URL da imagem)
            <input className="input mt-1" placeholder="https://…" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} />
          </label>
          <label className="block text-sm">
            Banner/backdrop (URL)
            <input className="input mt-1" placeholder="https://…" value={backdropUrl} onChange={(e) => setBackdropUrl(e.target.value)} />
          </label>
          <label className="block text-sm">
            Duração / páginas
            <input className="input mt-1" placeholder="Ex.: 2h 46min, 412 páginas" value={duration} onChange={(e) => setDuration(e.target.value)} />
          </label>
          <label className="block text-sm">
            Classificação
            <input className="input mt-1" placeholder="Ex.: 14, Livre" value={ageRating} onChange={(e) => setAgeRating(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm">
          Sinopse
          <textarea
            className="input mt-1 min-h-[80px] resize-y"
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
          />
        </label>
        <fieldset>
          <legend className="text-sm font-semibold">Onde assistir / jogar / ler</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {platforms.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                aria-pressed={selectedPlatforms.includes(p.id)}
                onClick={() => toggle(selectedPlatforms, setSelectedPlatforms, p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold">Gêneros</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                className="chip"
                aria-pressed={selectedGenres.includes(g.id)}
                onClick={() => toggle(selectedGenres, setSelectedGenres, g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Cadastrando…" : "Cadastrar obra"}
        </button>
      </form>

      <form onSubmit={createPlatform} className="card space-y-4 p-5">
        <h2 className="font-bold">Cadastrar plataforma</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Nome *
            <input className="input mt-1" value={platformName} onChange={(e) => setPlatformName(e.target.value)} required />
          </label>
          <label className="block text-sm">
            Tipo
            <select className="input mt-1" value={platformType} onChange={(e) => setPlatformType(e.target.value)}>
              <option value="streaming">Streaming</option>
              <option value="games">Jogos</option>
              <option value="books">Livros</option>
              <option value="other">Outro</option>
            </select>
          </label>
          <label className="block text-sm">
            Logo (URL da imagem)
            <input className="input mt-1" placeholder="https://…" value={platformLogo} onChange={(e) => setPlatformLogo(e.target.value)} />
          </label>
          <label className="block text-sm">
            Site oficial
            <input className="input mt-1" placeholder="https://…" value={platformSite} onChange={(e) => setPlatformSite(e.target.value)} />
          </label>
        </div>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Cadastrando…" : "Cadastrar plataforma"}
        </button>
      </form>
    </div>
  );
}
