import Link from "next/link";
import { siteConfig } from "@/config/site";
import { InstallButton } from "@/components/InstallButton";
import { PlatformCircle } from "@/components/PlatformCircle";
import { createClient } from "@/lib/supabase/server";
import type { Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

const FALLBACK_CATEGORIES = ["Filmes", "Séries", "Doramas", "Animes", "Jogos", "Livros"];
const FALLBACK_PLATFORMS = [
  "Netflix", "Prime Video", "Disney+", "Max", "Crunchyroll",
  "Steam", "PlayStation", "Xbox", "Nintendo",
];

export default async function HomePage() {
  // Categorias e plataformas vêm do banco (admin cadastra, landing acompanha).
  let categories = FALLBACK_CATEGORIES;
  let platforms: Pick<Platform, "name" | "logo_url">[] = FALLBACK_PLATFORMS.map(
    (name) => ({ name, logo_url: null }),
  );
  const supabase = await createClient();
  if (supabase) {
    const [{ data: cats }, { data: plats }] = await Promise.all([
      supabase.from("categories").select("name").eq("is_active", true).order("sort_order"),
      supabase
        .from("platforms")
        .select("name, logo_url")
        .eq("is_active", true)
        .order("sort_order"),
    ]);
    if (cats && cats.length > 0) categories = cats.map((c) => c.name as string);
    if (plats && plats.length > 0) platforms = plats as typeof platforms;
  }

  return (
    <div className="py-14 sm:py-20">
      <p className="muted text-sm font-medium uppercase tracking-[0.25em]">
        Beta fechada · só com convite
      </p>
      <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight sm:text-6xl">
        {siteConfig.tagline}
      </h1>
      <p className="muted mt-5 max-w-xl text-lg">{siteConfig.description}</p>

      <div className="mt-8 flex flex-wrap items-start gap-3">
        <Link href="/convite" className="btn-primary">Usar meu convite</Link>
        <Link href="/entrar" className="btn-ghost">Já tenho conta</Link>
        <InstallButton />
      </div>

      <section className="mt-16">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em]">Tudo num lugar só</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <span key={c} className="card px-4 py-2 text-sm">{c}</span>
          ))}
        </div>
        <p className="muted mt-4 max-w-xl">
          Nota de 0 a 10, listas, status do que você está vendo, jogando ou lendo,
          e um perfil do seu jeito — banner, avatar e fundo customizáveis, até com GIF.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em]">
          Filtrar por plataforma / serviço
        </h2>
        <div className="mt-5 flex flex-wrap gap-4">
          {platforms.map((p) => (
            <PlatformCircle key={p.name} platform={p} />
          ))}
        </div>
      </section>

      <section className="card mt-16 p-6 sm:p-8">
        <h2 className="text-xl font-bold">Interface calma, de propósito</h2>
        <p className="muted mt-2 max-w-2xl">
          Preto, branco e cinza. Sem cor gritando, sem feed infinito tentando te prender.
          A cor aparece onde importa: na capa da obra e no seu perfil.
        </p>
      </section>
    </div>
  );
}
