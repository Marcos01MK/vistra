import Link from "next/link";
import { getAuth } from "@/lib/auth";
import { fetchPosts } from "@/lib/posts";
import { PostComposer } from "@/components/PostComposer";
import { PostCard } from "@/components/PostCard";
import { InstallButton } from "@/components/InstallButton";

export const dynamic = "force-dynamic";

// Início: feed calmo com posts próprios e de quem você segue.
export default async function FeedPage() {
  const { supabase, user, profile } = await getAuth();
  if (!supabase || !user) return null; // layout/middleware já trataram

  const [{ data: following }, { data: works }] = await Promise.all([
    supabase.from("follows").select("following_id").eq("follower_id", user.id),
    supabase.from("titles").select("id, title").order("title").limit(200),
  ]);
  const ids = [user.id, ...(following ?? []).map((f) => f.following_id as string)];
  const posts = await fetchPosts(supabase, { userIds: ids, limit: 30 });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">
        {profile ? `Olá, ${profile.display_name || profile.username}` : "Início"}
      </h1>
      <p className="muted mt-1 text-sm">
        Só quem você segue, em ordem cronológica. Sem pressa.
      </p>

      <div className="mt-6">
        <PostComposer meId={user.id} works={works ?? []} />
      </div>

      <div className="mt-6 space-y-4">
        {posts.length === 0 ? (
          <section className="card p-6 text-center">
            <h2 className="font-bold">Nada por aqui ainda</h2>
            <p className="muted mx-auto mt-2 max-w-md text-sm">
              Escreva o primeiro post acima, avalie algo no{" "}
              <Link href="/app/catalogo" className="underline">
                catálogo
              </Link>{" "}
              ou encontre gente em{" "}
              <Link href="/app/pessoas" className="underline">
                Pessoas
              </Link>
              .
            </p>
          </section>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} meId={user.id} />)
        )}
      </div>

      <section className="card mt-8 p-5">
        <h2 className="font-bold">Leve o VISTRA no celular</h2>
        <p className="muted mt-1 text-sm">
          Instale como app direto do navegador, sem loja e sem custo.
        </p>
        <div className="mt-3">
          <InstallButton />
        </div>
      </section>
    </div>
  );
}
