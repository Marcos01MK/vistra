"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Poster } from "@/components/Poster";
import { PlatformCircle } from "@/components/PlatformCircle";
import { formatScore } from "@/lib/format";
import type { Category, Platform, TitleRow } from "@/lib/types";

export interface CatalogTitle extends TitleRow {
  category_name: string;
  platform_ids: string[];
}

export function CatalogClient({
  categories,
  platforms,
  titles,
}: {
  categories: Category[];
  platforms: Platform[];
  titles: CatalogTitle[];
}) {
  const [search, setSearch] = useState("");
  const [categorySlug, setCategorySlug] = useState<string | null>(null);
  const [platformId, setPlatformId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return titles.filter((t) => {
      if (categorySlug && t.category_id !== categories.find((c) => c.slug === categorySlug)?.id)
        return false;
      if (platformId && !t.platform_ids.includes(platformId)) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !(t.original_title ?? "").toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [titles, search, categorySlug, platformId, categories]);

  return (
    <div>
      <label className="sr-only" htmlFor="catalog-search">
        Buscar obra
      </label>
      <input
        id="catalog-search"
        className="input"
        placeholder="Buscar por título…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1" role="group" aria-label="Filtrar por categoria">
        <button
          type="button"
          className="chip whitespace-nowrap"
          aria-pressed={categorySlug === null}
          onClick={() => setCategorySlug(null)}
        >
          Tudo
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className="chip whitespace-nowrap"
            aria-pressed={categorySlug === c.slug}
            onClick={() => setCategorySlug(categorySlug === c.slug ? null : c.slug)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <h2 className="muted mt-6 text-xs font-semibold uppercase tracking-[0.2em]">
        Plataforma / serviço
      </h2>
      <div className="no-scrollbar -mx-1 mt-3 flex gap-3 overflow-x-auto px-1 pb-1">
        {platforms.map((p) => (
          <PlatformCircle
            key={p.id}
            platform={p}
            selected={platformId === p.id}
            onClick={() => setPlatformId(platformId === p.id ? null : p.id)}
          />
        ))}
      </div>

      <p className="muted mt-6 text-sm">
        {filtered.length} {filtered.length === 1 ? "obra" : "obras"}
        {platformId && (
          <>
            {" · "}
            <button type="button" className="underline" onClick={() => setPlatformId(null)}>
              limpar plataforma
            </button>
          </>
        )}
      </p>

      {filtered.length === 0 ? (
        <section className="card mt-4 p-8 text-center">
          <h2 className="font-bold">Nenhuma obra com esses filtros</h2>
          <p className="muted mt-2 text-sm">
            Tente outra busca — ou peça ao admin para cadastrar essa obra.
          </p>
        </section>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((t) => (
            <Link key={t.id} href={`/app/obra/${t.slug}`} className="group">
              <Poster title={t.title} posterUrl={t.poster_url} subtitle={t.category_name} />
              <h3 className="mt-2 font-semibold leading-snug group-hover:underline">
                {t.title}
              </h3>
              <p className="muted text-sm">
                {t.category_name}
                {t.release_year ? ` · ${t.release_year}` : ""}
                {" · "}
                {t.ratings_count > 0 ? (
                  <strong style={{ color: "var(--text)" }}>
                    {formatScore(t.avg_rating)}
                  </strong>
                ) : (
                  "sem notas"
                )}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
