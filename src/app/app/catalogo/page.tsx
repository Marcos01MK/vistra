import { getAuth } from "@/lib/auth";
import { CatalogClient, type CatalogTitle } from "@/components/CatalogClient";
import type { Category, Platform, TitleRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CatalogoPage() {
  const { supabase } = await getAuth();
  if (!supabase) return null;

  const [{ data: categories }, { data: platforms }, { data: titles }, { data: links }] =
    await Promise.all([
      supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
      supabase.from("platforms").select("*").eq("is_active", true).order("sort_order"),
      supabase.from("titles").select("*").order("title"),
      supabase.from("title_platforms").select("title_id, platform_id"),
    ]);

  const cats = (categories as Category[]) ?? [];
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const platformByTitle = new Map<string, string[]>();
  (links ?? []).forEach((l: { title_id: string; platform_id: string }) => {
    const arr = platformByTitle.get(l.title_id) ?? [];
    arr.push(l.platform_id);
    platformByTitle.set(l.title_id, arr);
  });

  const catalogTitles: CatalogTitle[] = ((titles as TitleRow[]) ?? []).map((t) => ({
    ...t,
    avg_rating: Number(t.avg_rating),
    category_name: catName.get(t.category_id) ?? "",
    platform_ids: platformByTitle.get(t.id) ?? [],
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold">Catálogo</h1>
      <p className="muted mt-1 text-sm">
        Descubra, avalie de 0 a 10 e organize do seu jeito.
      </p>
      <div className="mt-6">
        <CatalogClient
          categories={cats}
          platforms={(platforms as Platform[]) ?? []}
          titles={catalogTitles}
        />
      </div>
    </div>
  );
}
