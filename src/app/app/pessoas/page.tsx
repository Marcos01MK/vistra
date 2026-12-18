import { getAuth } from "@/lib/auth";
import { PeopleClient, type Person } from "@/components/PeopleClient";

export const dynamic = "force-dynamic";

export default async function PessoasPage() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const [{ data: profiles }, { data: following }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, display_name, bio, avatar_url, role")
      .eq("is_banned", false)
      .neq("id", user.id)
      .order("created_at")
      .limit(200),
    supabase.from("follows").select("following_id").eq("follower_id", user.id),
  ]);
  const followingIds = new Set((following ?? []).map((f) => f.following_id as string));
  const people: Person[] = (profiles ?? []).map((p) => ({
    ...p,
    following: followingIds.has(p.id),
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Pessoas</h1>
      <p className="muted mt-1 text-sm">
        A beta é pequena: siga quem você conhece e o feed ganha vida.
      </p>
      <div className="mt-6">
        <PeopleClient meId={user.id} people={people} />
      </div>
    </div>
  );
}
