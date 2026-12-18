import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { fetchPosts } from "@/lib/posts";
import { Avatar } from "@/components/Avatar";
import { Poster } from "@/components/Poster";
import { FollowButton } from "@/components/FollowButton";
import { PostCard } from "@/components/PostCard";
import { formatScore } from "@/lib/format";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

type Aba = "avaliacoes" | "listas" | "posts";

export default async function PerfilPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ aba?: string }>;
}) {
  const { username } = await params;
  const { aba: abaParam } = await searchParams;
  const aba: Aba =
    abaParam === "listas" || abaParam === "posts" ? abaParam : "avaliacoes";

  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .ilike("username", username)
    .maybeSingle();
  if (!profileData) notFound();
  const profile = profileData as Profile;
  const isMe = profile.id === user.id;

  const [followers, following, ratingsCount, listsData, myFollow] = await Promise.all([
    supabase
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("following_id", profile.id),
    supabase
      .from("follows")
      .select("following_id", { count: "exact", head: true })
      .eq("follower_id", profile.id),
    supabase
      .from("ratings")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id),
    supabase
      .from("lists")
      .select("id, name, description, is_public")
      .eq("user_id", profile.id)
      .order("created_at"),
    isMe
      ? Promise.resolve({ data: null })
      : supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", user.id)
          .eq("following_id", profile.id)
          .maybeSingle(),
  ]);

  const lists = listsData.data ?? [];
  let savedCount = 0;
  let listItems: { list_id: string; work: { title: string; slug: string; poster_url: string | null } | null }[] = [];
  if (lists.length > 0) {
    const { data: items } = await supabase
      .from("list_items")
      .select("list_id, work:titles(title, slug, poster_url)")
      .in(
        "list_id",
        lists.map((l) => l.id),
      )
      .order("created_at", { ascending: false });
    listItems = (items as unknown as typeof listItems) ?? [];
    const salvos = lists.find((l) => l.name === "Salvos");
    savedCount = salvos
      ? listItems.filter((i) => i.list_id === salvos.id).length
      : listItems.length;
  }

  const playlists = Array.isArray(profile.spotify_playlists)
    ? profile.spotify_playlists
    : [];

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Background customizável da página do perfil */}
      {profile.background_url && (
        <div className="absolute inset-0" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={profile.background_url} alt="" className="h-full w-full object-cover" />
          <div
            className="absolute inset-0"
            style={{ background: "color-mix(in srgb, var(--bg) 72%, transparent)" }}
          />
        </div>
      )}

      <div className="relative p-1 sm:p-3">
        <section className="card overflow-hidden">
          <div className="relative aspect-[3/1] max-h-56 w-full" style={{ background: "var(--surface-2)" }}>
            {profile.banner_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.banner_url} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="px-5 pb-5">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-3">
              <span
                className="rounded-full border-4"
                style={{ borderColor: "var(--surface)" }}
              >
                <Avatar
                  url={profile.avatar_url}
                  name={profile.display_name || profile.username}
                  size={96}
                />
              </span>
              <span className="flex gap-2 pb-1">
                {isMe ? (
                  <Link href="/app/editar-perfil" className="btn-primary">
                    Editar perfil
                  </Link>
                ) : (
                  <FollowButton
                    meId={user.id}
                    targetId={profile.id}
                    initialFollowing={!!myFollow.data}
                  />
                )}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold leading-tight">
              {profile.display_name || profile.username}
              {profile.role === "admin" && (
                <span className="chip ml-2 align-middle text-xs">admin</span>
              )}
            </h1>
            <p className="muted">@{profile.username}</p>
            {profile.bio && (
              <p className="mt-3 max-w-2xl whitespace-pre-wrap leading-relaxed">{profile.bio}</p>
            )}

            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {[
                ["Seguidores", followers.count ?? 0],
                ["Seguindo", following.count ?? 0],
                ["Avaliações", ratingsCount.count ?? 0],
                ["Salvos", savedCount],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-baseline gap-2">
                  <dd className="text-lg font-bold tabular-nums">{value}</dd>
                  <dt className="muted">{label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {playlists.length > 0 && (
          <section className="card mt-4 p-5">
            <h2 className="font-bold">Playlists / Música</h2>
            <div className="no-scrollbar -mx-1 mt-4 flex gap-4 overflow-x-auto px-1 pb-1">
              {playlists.map((p, i) => (
                <a
                  key={`${p.url}-${i}`}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group w-36 shrink-0"
                >
                  <span
                    className="block aspect-square overflow-hidden rounded-xl border"
                    style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
                  >
                    {p.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.cover}
                        alt=""
                        className="h-full w-full object-cover grayscale transition group-hover:grayscale-0"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-2xl font-bold">
                        {p.title.slice(0, 1)}
                      </span>
                    )}
                  </span>
                  <span className="mt-2 block truncate text-sm font-medium">{p.title}</span>
                  <span className="muted text-xs underline">Abrir no Spotify</span>
                </a>
              ))}
            </div>
          </section>
        )}

        <nav
          className="mt-4 flex gap-1 overflow-x-auto border-b"
          style={{ borderColor: "var(--border)" }}
          aria-label="Seções do perfil"
        >
          {(
            [
              ["avaliacoes", "Avaliações"],
              ["listas", "Listas"],
              ["posts", "Posts"],
            ] as [Aba, string][]
          ).map(([key, label]) => (
            <Link
              key={key}
              href={`/app/u/${profile.username}?aba=${key}`}
              className={`tab ${aba === key ? "tab-active" : ""}`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="py-5">
          {aba === "avaliacoes" && (
            <AvaliacoesTab supabase={supabase} userId={profile.id} isMe={isMe} />
          )}
          {aba === "listas" &&
            (lists.length === 0 ? (
              <p className="muted text-sm">
                Nenhuma lista ainda. Salve uma obra no catálogo para começar.
              </p>
            ) : (
              <div className="space-y-8">
                {lists.map((list) => {
                  const items = listItems.filter((i) => i.list_id === list.id && i.work);
                  return (
                    <section key={list.id}>
                      <h2 className="font-bold">
                        {list.name}{" "}
                        <span className="muted text-sm font-normal">
                          · {items.length} {items.length === 1 ? "obra" : "obras"}
                          {!list.is_public ? " · privada" : ""}
                        </span>
                      </h2>
                      {list.description && (
                        <p className="muted mt-1 text-sm">{list.description}</p>
                      )}
                      {items.length === 0 ? (
                        <p className="muted mt-2 text-sm">Lista vazia por enquanto.</p>
                      ) : (
                        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
                          {items.map((item, i) => (
                            <Link key={i} href={`/app/obra/${item.work!.slug}`} className="group">
                              <Poster title={item.work!.title} posterUrl={item.work!.poster_url} />
                              <span className="mt-1 block truncate text-sm group-hover:underline">
                                {item.work!.title}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            ))}
          {aba === "posts" && (
            <PostsTab supabase={supabase} userId={profile.id} meId={user.id} />
          )}
        </div>
      </div>
    </div>
  );
}

async function AvaliacoesTab({
  supabase,
  userId,
  isMe,
}: {
  supabase: NonNullable<Awaited<ReturnType<typeof getAuth>>["supabase"]>;
  userId: string;
  isMe: boolean;
}) {
  const { data } = await supabase
    .from("ratings")
    .select("id, score, created_at, work:titles(title, slug, poster_url, release_year)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);
  const ratings = (data as unknown as {
    id: string;
    score: number;
    work: { title: string; slug: string; poster_url: string | null; release_year: number | null } | null;
  }[]) ?? [];
  if (ratings.length === 0) {
    return (
      <p className="muted text-sm">
        {isMe
          ? "Você ainda não avaliou nada. Passe no catálogo e dê sua primeira nota."
          : "Nenhuma avaliação ainda."}
      </p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {ratings
        .filter((r) => r.work)
        .map((r) => (
          <Link key={r.id} href={`/app/obra/${r.work!.slug}`} className="group">
            <Poster title={r.work!.title} posterUrl={r.work!.poster_url} />
            <span className="mt-2 flex items-baseline justify-between gap-2">
              <span className="truncate font-medium group-hover:underline">{r.work!.title}</span>
              <strong className="tabular-nums">{formatScore(Number(r.score))}</strong>
            </span>
            {r.work!.release_year && (
              <span className="muted text-sm">{r.work!.release_year}</span>
            )}
          </Link>
        ))}
    </div>
  );
}

async function PostsTab({
  supabase,
  userId,
  meId,
}: {
  supabase: NonNullable<Awaited<ReturnType<typeof getAuth>>["supabase"]>;
  userId: string;
  meId: string;
}) {
  const posts = await fetchPosts(supabase, { userId, limit: 30 });
  if (posts.length === 0) return <p className="muted text-sm">Nenhum post ainda.</p>;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} meId={meId} />
      ))}
    </div>
  );
}
