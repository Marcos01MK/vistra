import type { SupabaseClient } from "@supabase/supabase-js";
import type { PostRow } from "@/lib/types";

const POST_SELECT =
  "id, user_id, title_id, content, created_at, " +
  "author:profiles(id, username, display_name, avatar_url), " +
  "work:titles(id, title, slug, poster_url)";

// Busca posts (feed ou de um perfil) já com contagem de comentários.
export async function fetchPosts(
  supabase: SupabaseClient,
  opts: { userIds?: string[]; userId?: string; limit?: number },
): Promise<PostRow[]> {
  let query = supabase
    .from("posts")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 30);
  if (opts.userId) query = query.eq("user_id", opts.userId);
  if (opts.userIds) query = query.in("user_id", opts.userIds);
  const { data } = await query;
  const posts = (data as unknown as Omit<PostRow, "comments_count">[]) ?? [];
  if (posts.length === 0) return [];

  const { data: comments } = await supabase
    .from("comments")
    .select("post_id")
    .in(
      "post_id",
      posts.map((p) => p.id),
    );
  const counts = new Map<string, number>();
  (comments ?? []).forEach((c: { post_id: string }) =>
    counts.set(c.post_id, (counts.get(c.post_id) ?? 0) + 1),
  );
  return posts.map((p) => ({ ...p, comments_count: counts.get(p.id) ?? 0 }));
}
