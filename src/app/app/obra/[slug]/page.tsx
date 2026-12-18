import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { Avatar } from "@/components/Avatar";
import { Poster } from "@/components/Poster";
import { PlatformCircle } from "@/components/PlatformCircle";
import { TitleActions } from "@/components/TitleActions";
import { formatScore, timeAgo } from "@/lib/format";
import type { Category, Platform, TitleRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const METADATA_LABELS: Record<string, string> = {
  director: "Direção",
  studio: "Estúdio",
  developer: "Desenvolvedora",
  author: "Autoria",
  seasons: "Temporadas",
  episodes: "Episódios",
  pages: "Páginas",
};

export default async function ObraPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const { data: titleData } = await supabase
    .from("titles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!titleData) notFound();
  const title = titleData as TitleRow;

  const [
    { data: categoryData },
    { data: genreLinks },
    { data: platformLinks },
    { data: recentRatings },
    { data: myRating },
    { data: myStatus },
    { data: myLists },
  ] = await Promise.all([
    supabase.from("categories").select("*").eq("id", title.category_id).maybeSingle(),
    supabase
      .from("title_genres")
      .select("genre:genres(id, name, slug)")
      .eq("title_id", title.id),
    supabase
      .from("title_platforms")
      .select("official_link, platform:platforms(*)")
      .eq("title_id", title.id),
    supabase
      .from("ratings")
      .select(
        "id, score, created_at, author:profiles(username, display_name, avatar_url)",
      )
      .eq("title_id", title.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("ratings")
      .select("score")
      .eq("user_id", user.id)
      .eq("title_id", title.id)
      .maybeSingle(),
    supabase
      .from("user_title_status")
      .select("status")
      .eq("user_id", user.id)
      .eq("title_id", title.id)
      .maybeSingle(),
    supabase.from("lists").select("id").eq("user_id", user.id).eq("name", "Salvos"),
  ]);

  const category = categoryData as Category | null;
  const genres = ((genreLinks ?? []) as unknown as { genre: { name: string } | null }[])
    .map((g) => g.genre?.name)
    .filter(Boolean) as string[];
  const platforms = ((platformLinks ?? []) as unknown as {
    official_link: string | null;
    platform: Platform | null;
  }[]).filter((p) => p.platform);

  let initialSaved = false;
  if (myLists && myLists.length > 0) {
    const { data: item } = await supabase
      .from("list_items")
      .select("title_id")
      .eq("list_id", myLists[0].id)
      .eq("title_id", title.id)
      .maybeSingle();
    initialSaved = !!item;
  }

  const metadata = Object.entries(title.metadata ?? {}).filter(
    ([k, v]) => METADATA_LABELS[k] && (typeof v === "string" || typeof v === "number"),
  );

  return (
    <div>
      <Link href="/app/catalogo" className="muted text-sm underline">
        ← Catálogo
      </Link>

      {/* Banner apagado atrás, capa nítida na frente */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border" style={{ borderColor: "var(--border)" }}>
        <div className="absolute inset-0" aria-hidden>
          {title.backdrop_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={title.backdrop_url}
              alt=""
              className="h-full w-full object-cover opacity-40"
            />
          ) : (
            <div className="h-full w-full" style={{ background: "var(--surface-2)" }} />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, var(--bg) 4%, transparent 65%)",
            }}
          />
        </div>
        <div className="relative flex flex-col gap-5 p-5 pt-24 sm:flex-row sm:items-end sm:p-8 sm:pt-36">
          <div className="w-32 shrink-0 sm:w-44">
            <Poster title={title.title} posterUrl={title.poster_url} subtitle={category?.name} />
          </div>
          <div className="min-w-0">
            <p className="muted text-xs font-semibold uppercase tracking-[0.2em]">
              {category?.name}
              {title.release_year ? ` · ${title.release_year}` : ""}
              {title.duration_or_pages ? ` · ${title.duration_or_pages}` : ""}
              {title.age_rating ? ` · ${title.age_rating}` : ""}
            </p>
            <h1 className="mt-1 text-3xl font-bold leading-tight sm:text-4xl">{title.title}</h1>
            {title.original_title && title.original_title !== title.title && (
              <p className="muted mt-1">{title.original_title}</p>
            )}
            <p className="mt-3 text-sm">
              {title.ratings_count > 0 ? (
                <>
                  <strong className="text-2xl tabular-nums">
                    {formatScore(Number(title.avg_rating))}
                  </strong>{" "}
                  <span className="muted">
                    de média · {title.ratings_count}{" "}
                    {title.ratings_count === 1 ? "avaliação" : "avaliações"}
                  </span>
                </>
              ) : (
                <span className="muted">Ainda sem avaliações — seja a primeira pessoa.</span>
              )}
            </p>
            {genres.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {genres.map((g) => (
                  <span key={g} className="chip">
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {title.synopsis && (
            <section className="card p-5">
              <h2 className="font-bold">Sobre</h2>
              <p className="mt-2 leading-relaxed">{title.synopsis}</p>
              {metadata.length > 0 && (
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  {metadata.map(([k, v]) => (
                    <div key={k}>
                      <dt className="muted">{METADATA_LABELS[k]}</dt>
                      <dd className="font-medium">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}

          {platforms.length > 0 && (
            <section className="card p-5">
              <h2 className="font-bold">Onde assistir / jogar / ler</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {platforms.map(({ official_link, platform }) => {
                  const href = official_link || platform!.official_url;
                  const circle = <PlatformCircle platform={platform!} selected />;
                  return href ? (
                    <a
                      key={platform!.id}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Abrir ${platform!.name}`}
                    >
                      {circle}
                    </a>
                  ) : (
                    <span key={platform!.id}>{circle}</span>
                  );
                })}
              </div>
            </section>
          )}

          <section className="card p-5">
            <h2 className="font-bold">Avaliações recentes</h2>
            {!recentRatings || recentRatings.length === 0 ? (
              <p className="muted mt-2 text-sm">Ninguém avaliou ainda.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {(recentRatings as unknown as {
                  id: string;
                  score: number;
                  created_at: string;
                  author: { username: string; display_name: string; avatar_url: string | null } | null;
                }[]).map((r) => (
                  <li key={r.id} className="flex items-center gap-3">
                    <Avatar
                      url={r.author?.avatar_url}
                      name={r.author?.display_name || r.author?.username || "?"}
                      size={36}
                    />
                    <div className="min-w-0 flex-1">
                      {r.author ? (
                        <Link href={`/app/u/${r.author.username}`} className="font-medium hover:underline">
                          {r.author.display_name || r.author.username}
                        </Link>
                      ) : (
                        <span className="font-medium">Usuário</span>
                      )}
                      <p className="muted text-sm">
                        @{r.author?.username} · {timeAgo(r.created_at)}
                      </p>
                    </div>
                    <strong className="text-xl tabular-nums">{formatScore(Number(r.score))}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <TitleActions
          meId={user.id}
          titleId={title.id}
          statusLabels={category?.status_labels ?? []}
          initialScore={myRating ? Number(myRating.score) : null}
          initialStatus={myStatus?.status ?? null}
          initialSaved={initialSaved}
        />
      </div>
    </div>
  );
}
