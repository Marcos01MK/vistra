# VISTRA — Etapa 2 (beta fechada, custo zero)

Rede social de descoberta e avaliação de entretenimento (filmes, séries, doramas,
animes, jogos e livros), com interface monocromática preto e branco, perfil
customizável estilo Discord e **app instalável no celular (PWA)**.

Esta é a **Etapa 2**: a versão usável, ligada ao banco real. Login, catálogo,
página da obra com nota 0–10, perfil editável com GIF, seguir pessoas, feed
calmo com posts e comentários, e admin mínimo para cadastrar obras/plataformas.
O que falta está no fim ("O que ainda NÃO está pronto").

## Etapa 2 — o que mudou

- **Login email/senha** com sessão persistente, logout e rotas `/app` protegidas.
  Sem tela de cadastro (o cadastro público continua desligado no Supabase).
  `/convite` explica a beta fechada; a criação da conta continua manual pelo
  admin. Opcional: rode `supabase/etapa2-convite-rpc.sql` no SQL Editor para a
  tela `/convite` confirmar na hora se um código existe/já foi usado/expirou
  (sem isso, a confirmação é manual e a tela diz isso).
- **Primeiro acesso** (`/app/bem-vindo`): quem ainda tem o username gerado
  automaticamente escolhe @username, nome e bio.
- **Catálogo** (`/app/catalogo`) vindo do banco: busca, filtro por categoria e
  plataformas em botões circulares com nome embaixo.
- **Página da obra** (`/app/obra/<slug>`): banner apagado + capa, média e
  contagem de avaliações, avaliar 0–10 (editável/removível), status conforme a
  categoria (ex.: "Quero jogar/Jogando/Joguei"), salvar na lista "Salvos",
  onde assistir/jogar/ler e avaliações recentes. (Comentários são de posts —
  é assim que o schema nasceu.)
- **Perfil** (`/app/u/<username>`) estilo Discord: banner, avatar sobreposto,
  contadores, abas de avaliações/listas/posts, background customizável e
  seção Playlists/Música (vitrine do Spotify, sem tocar áudio).
- **Editar perfil** (`/app/editar-perfil`): nome, @username, bio e
  avatar/banner/background por upload, arrastar-e-soltar ou URL, com preview
  antes de salvar e "voltar ao padrão". GIF mantém a animação. Playlists do
  Spotify entram por URL (título/capa via oEmbed público quando possível).
- **Social**: seguir/deixar de seguir, busca de pessoas (`/app/pessoas`), feed
  cronológico de quem você segue + seus posts, post opcionalmente vinculado a
  uma obra e comentários nos posts. Sem curtidas (não há tabela; fica para
  uma próxima etapa com migration nova).
- **Admin** (`/app/admin`, só `role = 'admin'`): cadastrar obra (com capa/
  backdrop por URL, plataformas e gêneros) e plataforma — que aparece na hora
  nos filtros do catálogo.
- **PWA** continua instalável; navegação inferior no celular.

Para rodar local: `npm install`, `.env.local` preenchido (passo 2) e
`npm run dev` → <http://localhost:3000>. Entre com o email/senha criados no
painel do Supabase (passo 4).

**Stack:** Next.js + TypeScript + Tailwind (Vercel Hobby, grátis) e
Supabase grátis (PostgreSQL + Auth + Storage). Sem Go por enquanto: o banco é
Postgres de verdade, então um backend em Go pode entrar depois sem perder dados.

---

## 1. Rodar no seu computador

Pré-requisito: [Node.js](https://nodejs.org) 18 ou mais novo.

```bash
cd app
npm install
cp .env.example .env.local   # depois preencha (passo 2)
npm run dev
```

Abra <http://localhost:3000>. Sem preencher o `.env.local`, o site abre e avisa
que o Supabase não foi configurado — isso é esperado.

## 2. Criar o projeto grátis no Supabase

1. Entre em <https://supabase.com> e crie uma conta (pode ser com o GitHub).
2. **New project**: nome `vistra`, senha do banco forte (guarde num lugar seguro),
   região mais perto do Brasil (ex.: South America / São Paulo, se aparecer).
3. Espere o projeto terminar de criar (1–2 minutos).
4. Vá em **Project Settings → API** e copie:
   - **Project URL** → vai em `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → vai em `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Cole os dois no seu `.env.local`. Nunca compartilhe a chave `service_role`
   e nunca commite o `.env.local` (ele já está no `.gitignore`).

## 3. Criar as tabelas (migration + seed)

1. No painel do Supabase, abra **SQL Editor → New query**.
2. Cole todo o conteúdo de `supabase/migrations/20261218000001_init.sql` e clique **Run**.
3. Nova query, cole `supabase/seed.sql` e clique **Run**.

Isso cria: perfis, convites, categorias, plataformas, gêneros, títulos,
notas 0–10, status, listas, seguir, posts, comentários, as regras de segurança
(RLS) e o bucket `profile-media` para avatar/banner/background
(até 5 MB por arquivo; PNG, JPG, WEBP e GIF — GIF mantém a animação).

## 4. Fechar o cadastro e virar admin

A beta é fechada: ninguém cria conta sozinho.

1. **Authentication → Providers → Email**: deixe o login por email ligado, mas
   em **Authentication → Settings** (ou "Sign ups") **desligue o cadastro público**
   ("Allow new users to sign up" = off). Assim só entra quem você criar/convidar.
2. Crie a sua conta em **Authentication → Users → Add user** (seu email + senha).
3. No **SQL Editor**, promova seu perfil a admin (troque o email):

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'SEU-EMAIL@exemplo.com');
```

4. Para convidar alguém na beta: crie o usuário dela em **Authentication → Users**
   (ou libere o email dela) e, se quiser registrar o convite, insira um código:

```sql
insert into public.invite_codes (code, email)
values ('VISTRA-XXXX', 'amiga@exemplo.com');
```

> A ativação automática do código na tela `/convite` ainda não existe: o código
> é o registro do convite e a conta é criada por você no painel. Para a tela
> ao menos confirmar se o código é válido, rode o opcional
> `supabase/etapa2-convite-rpc.sql`.

## 5. Login com Google e Discord (opcional, pode ser depois)

Os botões já existem na tela `/entrar`, mas só funcionam depois de ativar:

1. **Authentication → Providers → Google** (e depois **Discord**): ative.
2. Cada provedor pede um Client ID/Secret, criado no console do Google e no
   [Discord Developer Portal](https://discord.com/developers/applications).
3. Cole a **Callback URL** que o Supabase mostra no cadastro do provedor.
4. Em **Authentication → URL Configuration**, cadastre as URLs do site:
   `http://localhost:3000/auth/callback` e, depois do deploy,
   `https://SEU-SITE.vercel.app/auth/callback`.

Enquanto isso, email + senha já funciona para os convidados.

## 6. Publicar grátis na Vercel

1. Suba esta pasta para um repositório no **GitHub** (pode ser privado).
2. Em <https://vercel.com>, **Add New → Project** e importe o repositório.
   Se o repositório tiver outras pastas, aponte o **Root Directory** para `app`.
3. Em **Environment Variables**, adicione as três do `.env.example`, com
   `NEXT_PUBLIC_SITE_URL` sendo a URL final (ex.: `https://vistra.vercel.app`).
4. **Deploy**. Pronto: site no ar com HTTPS, sem pagar nada e sem comprar domínio.
5. Volte ao Supabase (**Authentication → URL Configuration**) e cadastre a URL
   da Vercel + `/auth/callback`.

> O plano Hobby da Vercel é para uso pessoal/não comercial. Beta fechada sem
> anúncio e sem cobrança está dentro disso. Se um dia monetizar, migre ou pague.

## 7. Instalar o app no celular (PWA)

Não precisa de loja de aplicativos nesta etapa:

- **Android (Chrome):** abra o site, toque em **Instalar app** na página inicial
  (ou menu ⋮ → **Instalar app / Adicionar à tela inicial**).
- **iPhone/iPad (Safari):** botão **Compartilhar** → **Adicionar à Tela de Início**.

O ícone do olho-estrela aparece na tela inicial e o VISTRA abre em tela cheia,
como app. App nativo nas lojas fica para depois, se a beta vingar.

## 8. Limites do grátis e cuidados

- **Supabase grátis:** 500 MB de banco, 1 GB de arquivos (GIFs!), 5 GB de
  transferência/mês. Para poucas pessoas, sobra.
- **Pausa por inatividade:** se ninguém usar por ~1 semana, o projeto pausa.
  É só abrir o painel do Supabase e clicar em **Resume project**. Usar o app
  com alguma frequência evita a pausa.
- **Sem backup automático no grátis:** uma vez por semana, faça backup manual em
  **Database → Backups** (ou exporte as tabelas pelo Table Editor) e guarde o
  arquivo fora do Supabase.
- **Storage:** avatar até 2 MB, banner/background até 5 MB (limites em
  `src/config/site.ts`). Ao trocar uma imagem enviada, a antiga é apagada
  automaticamente ao salvar o perfil.

## Estrutura do projeto

```
app/
  src/
    config/site.ts        ← nome do app e limites (fonte única)
    app/                  ← /, /entrar, /convite, /auth/callback e a área logada:
                            /app (feed), /app/catalogo, /app/obra/[slug],
                            /app/u/[username], /app/editar-perfil,
                            /app/bem-vindo, /app/pessoas, /app/admin
    components/           ← Logo, tema, catálogo, posts, formulários etc.
    lib/                  ← auth, tipos, posts, clientes Supabase browser/server
    middleware.ts         ← renova a sessão e protege /app
  public/                 ← logo, ícones do PWA, sw.js, offline.html
  supabase/
    migrations/20261218000001_init.sql
    seed.sql              ← categorias, plataformas, gêneros, 12 títulos
    fix-grants.sql        ← permissões da API (já rodado no projeto real)
    etapa2-convite-rpc.sql ← OPCIONAL: validar convite na tela /convite
  .env.example
```

Para trocar o nome do app, mude só `src/config/site.ts` (o manifesto do PWA e
os títulos saem de lá).

## O que ainda NÃO está pronto (próximas etapas)

- **Catálogo maior com capas**: hoje são as 12 obras de exemplo, sem capa
  (placeholder monocromático). Meta: ~60–100 obras populares com
  poster/backdrop, cadastradas pelo admin ou importadas depois.
- **Publicar na Vercel** e liberar o link de instalação para os testadores
  (passo 6). Só publicar quando estiver usável de verdade.
- **Ativação automática do convite** (código cria a conta sozinho). Hoje a
  conta é criada pelo admin no painel; a validação do código é opcional via
  `supabase/etapa2-convite-rpc.sql`.
- **Curtidas** em posts/comentários (precisa de tabela nova + migration).
- Login Google/Discord funcionando (depende de você ativar no Supabase, passo 5).
- App nativo nas lojas (o PWA instalável cobre a beta).
