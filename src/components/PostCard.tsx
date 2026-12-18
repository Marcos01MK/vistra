"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/format";
import type { PostRow } from "@/lib/types";

interface CommentRow {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
}

export function PostCard({ post, meId }: { post: PostRow; meId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<CommentRow[] | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const author = post.author;

  async function loadComments() {
    const supabase = createClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("comments")
      .select(
        "id, content, created_at, user_id, author:profiles(username, display_name, avatar_url)",
      )
      .eq("post_id", post.id)
      .order("created_at", { ascending: true });
    setComments((data as unknown as CommentRow[]) ?? []);
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && comments === null) await loadComments();
  }

  async function sendComment(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.from("comments").insert({
      post_id: post.id,
      user_id: meId,
      content: text.slice(0, 1000),
    });
    setBusy(false);
    if (!error) {
      setDraft("");
      await loadComments();
      router.refresh();
    }
  }

  async function deletePost() {
    if (!window.confirm("Apagar este post?")) return;
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (!error) router.refresh();
  }

  return (
    <article className="card p-4 sm:p-5">
      <header className="flex items-center gap-3">
        {author ? (
          <Link href={`/app/u/${author.username}`} className="flex items-center gap-3">
            <Avatar url={author.avatar_url} name={author.display_name || author.username} />
            <span>
              <span className="block font-semibold leading-tight">
                {author.display_name || author.username}
              </span>
              <span className="muted block text-sm leading-tight">
                @{author.username} · {timeAgo(post.created_at)}
              </span>
            </span>
          </Link>
        ) : (
          <span className="muted text-sm">Usuário removido · {timeAgo(post.created_at)}</span>
        )}
        {post.user_id === meId && (
          <button
            type="button"
            onClick={deletePost}
            className="muted ml-auto text-sm underline"
          >
            Apagar
          </button>
        )}
      </header>

      <p className="mt-3 whitespace-pre-wrap leading-relaxed">{post.content}</p>

      {post.work && (
        <Link
          href={`/app/obra/${post.work.slug}`}
          className="mt-3 flex items-center gap-3 rounded-xl border p-3"
          style={{ borderColor: "var(--border)" }}
        >
          {post.work.poster_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.work.poster_url}
              alt=""
              className="h-14 w-10 rounded-md object-cover"
            />
          ) : (
            <span
              className="flex h-14 w-10 items-center justify-center rounded-md text-xs font-bold"
              style={{ background: "var(--surface-2)" }}
              aria-hidden
            >
              {post.work.title.slice(0, 1)}
            </span>
          )}
          <span>
            <span className="muted block text-xs uppercase tracking-widest">Sobre</span>
            <span className="font-semibold">{post.work.title}</span>
          </span>
        </Link>
      )}

      <div className="mt-4">
        <button type="button" onClick={toggle} className="chip" aria-expanded={open}>
          Comentários ({comments ? comments.length : post.comments_count})
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
          {comments === null ? (
            <p className="muted text-sm">Carregando…</p>
          ) : comments.length === 0 ? (
            <p className="muted text-sm">Nenhum comentário ainda.</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex gap-3">
                <Avatar
                  url={c.author?.avatar_url}
                  name={c.author?.display_name || c.author?.username || "?"}
                  size={32}
                />
                <div>
                  <p className="text-sm">
                    <strong>{c.author?.display_name || c.author?.username || "Usuário"}</strong>{" "}
                    <span className="muted">
                      @{c.author?.username} · {timeAgo(c.created_at)}
                    </span>
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{c.content}</p>
                </div>
              </div>
            ))
          )}
          <form onSubmit={sendComment} className="flex gap-2">
            <label className="sr-only" htmlFor={`comment-${post.id}`}>
              Comentar
            </label>
            <input
              id={`comment-${post.id}`}
              className="input"
              placeholder="Escreva um comentário…"
              maxLength={1000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="btn-primary shrink-0" disabled={busy || !draft.trim()}>
              Enviar
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
