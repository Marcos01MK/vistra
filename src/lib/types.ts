// Tipos espelhando o schema (supabase/migrations/20261218000001_init.sql).

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  banner_url: string | null;
  background_url: string | null;
  role: "admin" | "user";
  is_banned: boolean;
  spotify_playlists: SpotifyPlaylist[];
  created_at: string;
}

export interface SpotifyPlaylist {
  url: string;
  title: string;
  cover: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  status_labels: string[];
  sort_order: number;
  is_active: boolean;
}

export interface Platform {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  official_url: string | null;
  type: string;
  sort_order: number;
  is_active: boolean;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface TitleRow {
  id: string;
  category_id: string;
  title: string;
  slug: string;
  original_title: string | null;
  synopsis: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number | null;
  duration_or_pages: string | null;
  age_rating: string | null;
  metadata: Record<string, unknown>;
  avg_rating: number;
  ratings_count: number;
  created_at: string;
}

export interface PostRow {
  id: string;
  user_id: string;
  title_id: string | null;
  content: string;
  created_at: string;
  author: Pick<Profile, "id" | "username" | "display_name" | "avatar_url"> | null;
  work: Pick<TitleRow, "id" | "title" | "slug" | "poster_url"> | null;
  comments_count: number;
}

// Username gerado pelo trigger handle_new_user termina em "-<6 hex do uuid>".
export function isAutoUsername(username: string): boolean {
  return /-[0-9a-f]{6}$/i.test(username);
}
