-- ============================================================
-- VISTRA · seed da Etapa 1
-- Rode DEPOIS da migration, no SQL Editor do Supabase.
-- Pode rodar de novo sem duplicar (on conflict do nothing/update).
-- Capas (poster_url/backdrop_url) ficam null de propósito:
-- nada de hotlink; as capas reais entram pelo painel/admin depois.
-- ============================================================

insert into public.categories (name, slug, status_labels, sort_order) values
  ('Filmes',  'filmes',  '["Quero assistir", "Assistindo", "Assisti", "Abandonei"]'::jsonb, 1),
  ('Séries',  'series',  '["Quero assistir", "Assistindo", "Assisti", "Abandonei"]'::jsonb, 2),
  ('Doramas', 'doramas', '["Quero assistir", "Assistindo", "Assisti", "Abandonei"]'::jsonb, 3),
  ('Animes',  'animes',  '["Quero assistir", "Assistindo", "Assisti", "Abandonei"]'::jsonb, 4),
  ('Jogos',   'jogos',   '["Quero jogar", "Jogando", "Joguei", "Abandonei"]'::jsonb, 5),
  ('Livros',  'livros',  '["Quero ler", "Lendo", "Li", "Abandonei"]'::jsonb, 6)
on conflict (slug) do update
  set name = excluded.name,
      status_labels = excluded.status_labels,
      sort_order = excluded.sort_order;

insert into public.platforms (name, slug, official_url, type, sort_order) values
  ('Netflix',     'netflix',     'https://www.netflix.com',        'streaming', 1),
  ('Prime Video', 'prime-video', 'https://www.primevideo.com',     'streaming', 2),
  ('Disney+',     'disney-plus', 'https://www.disneyplus.com',     'streaming', 3),
  ('Max',         'max',         'https://www.max.com',            'streaming', 4),
  ('Crunchyroll', 'crunchyroll', 'https://www.crunchyroll.com',    'streaming', 5),
  ('Steam',       'steam',       'https://store.steampowered.com', 'games',     6),
  ('PlayStation', 'playstation', 'https://www.playstation.com',    'games',     7),
  ('Xbox',        'xbox',        'https://www.xbox.com',           'games',     8),
  ('Nintendo',    'nintendo',    'https://www.nintendo.com',       'games',     9)
on conflict (slug) do update
  set name = excluded.name,
      official_url = excluded.official_url,
      type = excluded.type,
      sort_order = excluded.sort_order;

insert into public.genres (name, slug) values
  ('Ação', 'acao'),
  ('Aventura', 'aventura'),
  ('Comédia', 'comedia'),
  ('Drama', 'drama'),
  ('Fantasia', 'fantasia'),
  ('Ficção científica', 'ficcao-cientifica'),
  ('Romance', 'romance'),
  ('Suspense', 'suspense'),
  ('Terror', 'terror'),
  ('RPG', 'rpg')
on conflict (slug) do nothing;

-- 12 títulos de exemplo (2 por categoria), sem capa por enquanto.
insert into public.titles (category_id, title, slug, original_title, synopsis, release_year, metadata)
select c.id, v.title, v.slug, v.original_title, v.synopsis, v.release_year, v.metadata::jsonb
from (values
  ('filmes', 'Duna: Parte Dois', 'duna-parte-dois', 'Dune: Part Two',
   'Paul Atreides se une aos Fremen e encara o destino que tentou evitar.', 2024,
   '{"director": "Denis Villeneuve"}'),
  ('filmes', 'Parasita', 'parasita', 'Gisaengchung',
   'Uma família pobre se infiltra, um a um, na casa de uma família rica.', 2019,
   '{"director": "Bong Joon-ho"}'),
  ('series', 'Breaking Bad', 'breaking-bad', 'Breaking Bad',
   'Um professor de química vira fabricante de metanfetamina.', 2008,
   '{"seasons": 5}'),
  ('series', 'Dark', 'dark', 'Dark',
   'Desaparecimentos numa cidade alemã revelam um nó de viagens no tempo.', 2017,
   '{"seasons": 3}'),
  ('doramas', 'Pousando no Amor', 'pousando-no-amor', 'Crash Landing on You',
   'Uma herdeira sul-coreana cai de parapente na Coreia do Norte.', 2019,
   '{"episodes": 16}'),
  ('doramas', 'Round 6', 'round-6', 'Squid Game',
   'Pessoas endividadas aceitam jogar por um prêmio que muda tudo.', 2021,
   '{"seasons": 3}'),
  ('animes', 'Frieren e a Jornada para o Além', 'frieren', 'Sousou no Frieren',
   'Depois de derrotar o Rei Demônio, uma elfa aprende o valor do tempo humano.', 2023,
   '{"studio": "Madhouse"}'),
  ('animes', 'Attack on Titan', 'attack-on-titan', 'Shingeki no Kyojin',
   'A humanidade vive atrás de muralhas fugindo de titãs gigantes.', 2013,
   '{"seasons": 4}'),
  ('jogos', 'Elden Ring', 'elden-ring', 'Elden Ring',
   'Mundo aberto brutal nas Terras Intermédias, em busca do Anel Prístino.', 2022,
   '{"developer": "FromSoftware"}'),
  ('jogos', 'Hollow Knight', 'hollow-knight', 'Hollow Knight',
   'Um cavaleiro silencioso explora as ruínas do reino de Hallownest.', 2017,
   '{"developer": "Team Cherry"}'),
  ('livros', 'Dom Casmurro', 'dom-casmurro', 'Dom Casmurro',
   'Bentinho conta sua história e a dúvida que nunca o deixou: traiu ou não traiu?', 1899,
   '{"author": "Machado de Assis"}'),
  ('livros', 'O Hobbit', 'o-hobbit', 'The Hobbit',
   'Bilbo Bolseiro é arrastado para uma aventura com anões e um dragão.', 1937,
   '{"author": "J. R. R. Tolkien"}')
) as v(category_slug, title, slug, original_title, synopsis, release_year, metadata)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

-- Alguns vínculos título ↔ plataforma (Brasil) e título ↔ gênero.
insert into public.title_platforms (title_id, platform_id, country, verified_at)
select t.id, p.id, 'BR', now()
from (values
  ('round-6', 'netflix'),
  ('frieren', 'crunchyroll'),
  ('attack-on-titan', 'crunchyroll'),
  ('elden-ring', 'steam'),
  ('elden-ring', 'playstation'),
  ('elden-ring', 'xbox'),
  ('hollow-knight', 'steam'),
  ('hollow-knight', 'nintendo')
) as v(title_slug, platform_slug)
join public.titles t on t.slug = v.title_slug
join public.platforms p on p.slug = v.platform_slug
on conflict do nothing;

insert into public.title_genres (title_id, genre_id)
select t.id, g.id
from (values
  ('duna-parte-dois', 'ficcao-cientifica'),
  ('parasita', 'suspense'),
  ('breaking-bad', 'drama'),
  ('dark', 'ficcao-cientifica'),
  ('pousando-no-amor', 'romance'),
  ('round-6', 'suspense'),
  ('frieren', 'fantasia'),
  ('attack-on-titan', 'acao'),
  ('elden-ring', 'rpg'),
  ('hollow-knight', 'aventura'),
  ('dom-casmurro', 'drama'),
  ('o-hobbit', 'fantasia')
) as v(title_slug, genre_slug)
join public.titles t on t.slug = v.title_slug
join public.genres g on g.slug = v.genre_slug
on conflict do nothing;
