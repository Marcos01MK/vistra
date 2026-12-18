import { getAuth } from "@/lib/auth";
import { AdminForms } from "@/components/AdminForms";
import type { Category, Genre, Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { supabase, profile } = await getAuth();
  if (!supabase) return null;

  if (profile?.role !== "admin") {
    return (
      <section className="card mx-auto max-w-xl p-6 text-center">
        <h1 className="font-bold">Área do admin</h1>
        <p className="muted mt-2 text-sm">
          Só quem administra a beta cadastra obras e plataformas por aqui.
        </p>
      </section>
    );
  }

  const [{ data: categories }, { data: platforms }, { data: genres }, titlesCount] =
    await Promise.all([
      supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
      supabase.from("platforms").select("*").eq("is_active", true).order("sort_order"),
      supabase.from("genres").select("*").order("name"),
      supabase.from("titles").select("id", { count: "exact", head: true }),
    ]);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="muted mt-1 text-sm">
        Catálogo hoje: {titlesCount.count ?? 0} obras · {(platforms ?? []).length}{" "}
        plataformas. Plataforma nova aparece na hora nos filtros do catálogo.
      </p>
      <div className="mt-6">
        <AdminForms
          categories={(categories as Category[]) ?? []}
          platforms={(platforms as Platform[]) ?? []}
          genres={(genres as Genre[]) ?? []}
        />
      </div>
    </div>
  );
}
