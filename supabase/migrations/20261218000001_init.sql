-- ============================================================
-- VISTRA · Etapa 1 · schema inicial (beta fechada, custo zero)
-- Rode no Supabase: SQL Editor > New query > colar tudo > Run.
-- Depois rode supabase/seed.sql.
-- ============================================================

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- perfis ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  banner_url text,
  background_url text,
  role text not null default 'user' check (role in ('admin', 'user')),
  is_banned boolean not null default false,
  spotify_playlists jsonb not null default '[]'::jsonb,
  privacy jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username::text ~ '^[a-zA-Z0-9_.-]{3,30}$')
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_banned = false
  );
$$;

-- Impede usuário comum de se promover a admin ou se desbanir.
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role = old.role;
    new.is_banned = old.is_banned;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_privileges on public.profiles;
create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria o perfil automaticamente quando um usuário nasce no Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
begin
  base_username := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(coalesce(new.email, 'usuario'), '@', 1)
  );
  base_username := regexp_replace(lower(base_username), '[^a-z0-9_.-]', '', 'g');
  if length(base_username) < 3 then
    base_username := 'usuario';
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    left(base_username, 22) || '-' || left(new.id::text, 6),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      base_username
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- convites (beta fechada) ----------
create table if not exists public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  email citext,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  expires_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- catálogo dinâmico ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status_labels jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platforms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  official_url text,
  type text not null default 'streaming',
  countries text[] not null default array['BR'],
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.titles (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  title text not null,
  slug text not null unique,
  original_title text,
  synopsis text not null default '',
  poster_url text,
  backdrop_url text,
  release_year int check (release_year between 1800 and 2200),
  duration_or_pages text,
  age_rating text,
  metadata jsonb not null default '{}'::jsonb,
  external_source text,
  external_id text,
  avg_rating numeric(4, 2) not null default 0,
  ratings_count int not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Uma obra importada não duplica: (fonte, id externo) é único quando existe.
create unique index if not exists titles_external_unique
  on public.titles (external_source, external_id)
  where external_source is not null and external_id is not null;

create index if not exists titles_category_idx on public.titles (category_id);
create index if not exists titles_title_trgm_idx
  on public.titles using gin (title gin_trgm_ops);

create table if not exists public.title_genres (
  title_id uuid not null references public.titles (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete cascade,
  primary key (title_id, genre_id)
);

create table if not exists public.title_platforms (
  title_id uuid not null references public.titles (id) on delete cascade,
  platform_id uuid not null references public.platforms (id) on delete cascade,
  country text not null default 'BR',
  official_link text,
  verified_at timestamptz,
  primary key (title_id, platform_id, country)
);

-- ---------- interações com obras ----------
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_id uuid not null references public.titles (id) on delete cascade,
  score numeric(3, 1) not null check (score >= 0 and score <= 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, title_id)
);

create table if not exists public.user_title_status (
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_id uuid not null references public.titles (id) on delete cascade,
  status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, title_id)
);

create or replace function public.recalc_title_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := coalesce(new.title_id, old.title_id);
begin
  update public.titles t
  set avg_rating = coalesce((select round(avg(score), 2) from public.ratings where title_id = target), 0),
      ratings_count = (select count(*) from public.ratings where title_id = target)
  where t.id = target;
  return coalesce(new, old);
end;
$$;

drop trigger if exists ratings_recalc on public.ratings;
create trigger ratings_recalc
  after insert or update or delete on public.ratings
  for each row execute function public.recalc_title_rating();

drop trigger if exists ratings_set_updated_at on public.ratings;
create trigger ratings_set_updated_at
  before update on public.ratings
  for each row execute function public.set_updated_at();

-- ---------- listas ----------
create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text not null default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.list_items (
  list_id uuid not null references public.lists (id) on delete cascade,
  title_id uuid not null references public.titles (id) on delete cascade,
  position int not null default 0,
  created_at timestamptz not null default now(),
  primary key (list_id, title_id)
);

-- ---------- social ----------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_id uuid references public.titles (id) on delete set null,
  content text not null check (length(content) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_user_idx on public.posts (user_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  content text not null check (length(content) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists comments_post_idx on public.comments (post_id);

-- updated_at nas tabelas que têm a coluna
do $$
declare t text;
begin
  foreach t in array array['categories','platforms','titles','user_title_status','lists','posts','comments']
  loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format(
      'create trigger %I_set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()', t, t);
  end loop;
end;
$$;

-- ============================================================
-- RLS: leitura pública do catálogo/perfis/posts;
-- escrita só do dono; catálogo, plataformas e convites só admin.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.invite_codes enable row level security;
alter table public.categories enable row level security;
alter table public.platforms enable row level security;
alter table public.genres enable row level security;
alter table public.titles enable row level security;
alter table public.title_genres enable row level security;
alter table public.title_platforms enable row level security;
alter table public.ratings enable row level security;
alter table public.user_title_status enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;

-- profiles
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select using (true);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- convites: ninguém lê pelo app; só admin gerencia.
drop policy if exists "invites_admin" on public.invite_codes;
create policy "invites_admin" on public.invite_codes for all
  using (public.is_admin()) with check (public.is_admin());

-- catálogo: leitura pública, escrita admin.
do $$
declare t text;
begin
  foreach t in array array['categories','platforms','genres','titles','title_genres','title_platforms']
  loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select using (true)', t, t);
    execute format('drop policy if exists %I_admin_write on public.%I', t, t);
    execute format(
      'create policy %I_admin_write on public.%I for all
       using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end;
$$;

-- ratings e status: leitura pública, escrita do dono.
drop policy if exists "ratings_read" on public.ratings;
create policy "ratings_read" on public.ratings for select using (true);
drop policy if exists "ratings_write_own" on public.ratings;
create policy "ratings_write_own" on public.ratings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "status_read" on public.user_title_status;
create policy "status_read" on public.user_title_status for select using (true);
drop policy if exists "status_write_own" on public.user_title_status;
create policy "status_write_own" on public.user_title_status for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- listas: pública ou do dono; escrita do dono.
drop policy if exists "lists_read" on public.lists;
create policy "lists_read" on public.lists for select
  using (is_public or auth.uid() = user_id);
drop policy if exists "lists_write_own" on public.lists;
create policy "lists_write_own" on public.lists for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "list_items_read" on public.list_items;
create policy "list_items_read" on public.list_items for select
  using (exists (
    select 1 from public.lists l
    where l.id = list_id and (l.is_public or l.user_id = auth.uid())
  ));
drop policy if exists "list_items_write_own" on public.list_items;
create policy "list_items_write_own" on public.list_items for all
  using (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()));

-- follows: leitura pública; seguir/desseguir só por si.
drop policy if exists "follows_read" on public.follows;
create policy "follows_read" on public.follows for select using (true);
drop policy if exists "follows_write_own" on public.follows;
create policy "follows_write_own" on public.follows for all
  using (auth.uid() = follower_id) with check (auth.uid() = follower_id);

-- posts e comentários: leitura pública; escrita do dono (admin modera).
drop policy if exists "posts_read" on public.posts;
create policy "posts_read" on public.posts for select using (true);
drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own" on public.posts for insert
  with check (auth.uid() = user_id);
drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own" on public.posts for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own" on public.posts for delete
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "comments_read" on public.comments;
create policy "comments_read" on public.comments for select using (true);
drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own" on public.comments for insert
  with check (auth.uid() = user_id);
drop policy if exists "comments_update_own" on public.comments;
create policy "comments_update_own" on public.comments for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
drop policy if exists "comments_delete_own" on public.comments;
create policy "comments_delete_own" on public.comments for delete
  using (auth.uid() = user_id or public.is_admin());

-- ============================================================
-- Storage: bucket público profile-media (avatar/banner/background).
-- Leitura pública; cada usuário escreve só na pasta <seu-id>/...
-- Limites: arquivo até 5 MB; PNG, JPG, WEBP e GIF (GIF mantém animação).
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-media', 'profile-media', true, 5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "profile_media_read" on storage.objects;
create policy "profile_media_read" on storage.objects for select
  using (bucket_id = 'profile-media');

drop policy if exists "profile_media_insert_own" on storage.objects;
create policy "profile_media_insert_own" on storage.objects for insert
  with check (
    bucket_id = 'profile-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "profile_media_update_own" on storage.objects;
create policy "profile_media_update_own" on storage.objects for update
  using (
    bucket_id = 'profile-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'profile-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "profile_media_delete_own" on storage.objects;
create policy "profile_media_delete_own" on storage.objects for delete
  using (
    bucket_id = 'profile-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- VISTRA: permissões de tabela para a API (anon/authenticated).
-- As policies de RLS continuam valendo por cima destas permissões.
-- Rode uma vez no SQL Editor se a API responder "permission denied for table".

grant usage on schema public to anon, authenticated;

grant select on
  public.profiles,
  public.categories,
  public.platforms,
  public.genres,
  public.titles,
  public.title_genres,
  public.title_platforms,
  public.ratings,
  public.user_title_status,
  public.lists,
  public.list_items,
  public.follows,
  public.posts,
  public.comments
to anon, authenticated;

grant select, insert, update, delete on
  public.invite_codes,
  public.categories,
  public.platforms,
  public.genres,
  public.titles,
  public.title_genres,
  public.title_platforms
to authenticated;

grant insert, update, delete on
  public.profiles,
  public.ratings,
  public.user_title_status,
  public.lists,
  public.list_items,
  public.follows,
  public.posts,
  public.comments
to authenticated;
