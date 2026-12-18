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
