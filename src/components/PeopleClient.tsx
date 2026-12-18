"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";

export interface Person {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  role: string;
  following: boolean;
}

export function PeopleClient({ meId, people }: { meId: string; people: Person[] }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return people;
    return people.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        p.display_name.toLowerCase().includes(q),
    );
  }, [people, search]);

  return (
    <div>
      <label className="sr-only" htmlFor="people-search">
        Buscar pessoas
      </label>
      <input
        id="people-search"
        className="input"
        placeholder="Buscar por nome ou @username…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="mt-5 space-y-3">
        {filtered.length === 0 ? (
          <p className="muted text-sm">Ninguém com esse nome por aqui (ainda).</p>
        ) : (
          filtered.map((p) => (
            <div key={p.id} className="card flex items-center gap-3 p-4">
              <Link href={`/app/u/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar url={p.avatar_url} name={p.display_name || p.username} size={48} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {p.display_name || p.username}
                    {p.role === "admin" && (
                      <span className="chip ml-2 text-xs">admin</span>
                    )}
                  </span>
                  <span className="muted block truncate text-sm">@{p.username}</span>
                  {p.bio && <span className="muted block truncate text-sm">{p.bio}</span>}
                </span>
              </Link>
              <FollowButton meId={meId} targetId={p.id} initialFollowing={p.following} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
