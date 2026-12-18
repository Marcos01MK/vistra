"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function FollowButton({
  meId,
  targetId,
  initialFollowing,
}: {
  meId: string;
  targetId: string;
  initialFollowing: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  if (meId === targetId) return null;

  async function toggle() {
    const supabase = createClient();
    if (!supabase || busy) return;
    setBusy(true);
    const { error } = following
      ? await supabase
          .from("follows")
          .delete()
          .eq("follower_id", meId)
          .eq("following_id", targetId)
      : await supabase
          .from("follows")
          .insert({ follower_id: meId, following_id: targetId });
    setBusy(false);
    if (!error) {
      setFollowing(!following);
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      className={following ? "btn-ghost" : "btn-primary"}
    >
      {following ? "Seguindo" : "Seguir"}
    </button>
  );
}
