# VISTRA

Rede social de descoberta e avaliação de entretenimento — filmes, séries,
doramas, animes, jogos e livros — com interface monocromática preto e branco
pensada para ser calma (sem feed infinito viciante), perfil altamente
customizável estilo Discord e app instalável no celular (PWA).

> **Status: beta fechada, em desenvolvimento.** O cadastro público fica
> desligado e as contas são criadas manualmente pelo admin. Os fluxos
> autenticados (login, avaliar, editar perfil, postar) ainda estão em
> validação com testadores convidados — não é um produto lançado.

## Funcionalidades implementadas

- **Catálogo** vindo do banco de dados, com busca, filtro por categoria e
  plataformas de streaming/lojas em botões circulares com o nome embaixo.
- **Página da obra**: capa com banner apagado atrás, média e contagem de
  avaliações, nota de 0 a 10 (editável e removível), status conforme a
  categoria (ex.: "Quero jogar / Jogando / Joguei"), lista "Salvos" e onde
  assistir, jogar ou ler.
- **Perfil estilo Discord**: banner, avatar sobreposto, contadores, abas de
  avaliações, listas e posts, background customizável da página e vitrine de
  playlists do Spotify (só link para abrir no Spotify, sem tocar áudio).
- **Editar perfil**: nome, @username, bio e avatar/banner/background por
  upload, arrastar e soltar ou URL, com pré-visualização antes de salvar.
  GIF mantém a animação.
- **Social**: seguir pessoas, busca de pessoas, feed cronológico de quem você
  segue, posts (opcionalmente ligados a uma obra) e comentários.
- **Admin**: cadastro de obras e plataformas pelo painel, restrito a quem tem
  `role = 'admin'`.
- **PWA instalável**: funciona como app no celular, sem loja de aplicativos.
- **Tema claro e escuro**, os dois estritamente monocromáticos; as capas das
  obras mantêm as cores reais.

## Stack

- **Next.js 15 + React 19 + TypeScript + Tailwind CSS**
- **Supabase** (PostgreSQL + Auth + Storage), com Row Level Security (RLS)
  protegendo os dados: leitura pública do catálogo/perfis/posts e escrita só
  do dono; catálogo, plataformas e convites só do admin.
- Deploy pensado para a **Vercel** (plano gratuito), sem custo na beta.

## Como rodar localmente

Pré-requisito: Node.js 18 ou mais novo e um projeto gratuito no
[Supabase](https://supabase.com).

```bash
npm install
cp .env.example .env.local
npm run dev
```

Preencha o `.env.local` com os dados do **seu** projeto Supabase
(Project Settings → API):

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key-aqui
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

A anon/publishable key é pública por design (a segurança vem das policies
RLS), mas o `.env.local` nunca deve ser commitado — ele já está no
`.gitignore`. Nunca coloque a chave `service_role`/secret no front-end nem
neste repositório.

Sem preencher o `.env.local`, o site abre e avisa que o Supabase não foi
configurado. Isso é esperado.

## Banco de dados (Supabase)

No painel do Supabase, em **SQL Editor → New query**, rode nesta ordem:

1. `supabase/migrations/20261218000001_init.sql` — schema completo: perfis,
   convites, categorias, plataformas, gêneros, títulos (com poster e
   backdrop), notas, status, listas, seguir, posts, comentários, policies
   RLS, permissões de tabela da API e o bucket `profile-media`.
2. `supabase/seed.sql` — dados iniciais (categorias, plataformas, gêneros e
   12 títulos de exemplo). Pode rodar de novo sem duplicar. As capas ficam
   vazias de propósito (sem hotlink); as capas reais entram pelo admin.
3. Opcional: `supabase/etapa2-convite-rpc.sql` — permite à tela `/convite`
   confirmar se um código existe, já foi usado ou expirou, sem expor a tabela
   de convites (a função devolve só um status). Sem ele, a confirmação é
   manual pelo admin.
4. `supabase/fix-grants.sql` só é necessário em projetos criados antes das
   permissões de tabela entrarem na migration — rode uma vez se a API
   responder "permission denied for table".

Detalhes do storage: o bucket `profile-media` é público para leitura e cada
usuário escreve só na própria pasta. Limites por arquivo: avatar até 2 MB,
banner e background até 5 MB; PNG, JPG, WEBP e GIF (GIF mantém a animação).

## Beta fechada e admin

1. Em **Authentication → Providers → Email**, mantenha o login por email e
   **desligue o cadastro público** ("Allow new users to sign up").
2. Crie sua conta em **Authentication → Users → Add user**.
3. Promova seu perfil a admin no SQL Editor (troque o email):

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'SEU-EMAIL@exemplo.com');
```

4. Para convidar alguém, crie o usuário da pessoa no painel e, se quiser
   registrar o convite:

```sql
insert into public.invite_codes (code, email)
values ('VISTRA-XXXX', 'pessoa@exemplo.com');
```

A ativação automática do código (criar a conta sozinho a partir do convite)
ainda não existe: a conta é criada pelo admin.

Login com Google/Discord é opcional: os botões existem na tela de entrada,
mas só funcionam depois de ativar os provedores em
**Authentication → Providers** e cadastrar as URLs de callback em
**Authentication → URL Configuration**.

## Deploy

O projeto foi pensado para a Vercel: importe o repositório, cadastre as três
variáveis do `.env.example` em Environment Variables (com
`NEXT_PUBLIC_SITE_URL` sendo a URL final) e faça o deploy. Depois, cadastre a
URL final + `/auth/callback` no Supabase, em
**Authentication → URL Configuration**.

Cuidados do plano gratuito do Supabase: o projeto pausa após cerca de uma
semana sem uso (é só clicar em "Resume project" no painel) e não há backup
automático — faça backups manuais periódicos.

## Estrutura

```
src/
  config/site.ts     nome do app e limites de mídia (fonte única)
  app/               rotas: /, /entrar, /convite, /redefinir-senha,
                     /auth/callback e a área logada /app
  components/        logo, tema, catálogo, posts, formulários etc.
  lib/               auth, tipos, posts e clientes Supabase
  middleware.ts      renova a sessão e protege a área logada
public/              logo, ícones do PWA, service worker, offline.html
supabase/            migration, seed e scripts SQL opcionais
```

## O que ainda falta

- Validação completa dos fluxos autenticados com os testadores da beta.
- Catálogo maior (meta de 60–100 obras com capas reais).
- Ativação automática de convites e curtidas em posts/comentários.
- App nativo nas lojas (o PWA cobre a beta).

## Créditos

O VISTRA é um projeto de **Marcos Rocha** — ideia, design e produto são dele.
A **Muse (Meta AI)** ajudou na correção e revisão de código e no suporte à
implementação.
