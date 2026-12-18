"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { siteConfig } from "@/config/site";
import type { Profile, SpotifyPlaylist } from "@/lib/types";

type MediaKind = "avatar" | "banner" | "background";

interface MediaState {
  url: string | null; // URL atual (salva ou colada)
  file: File | null; // arquivo novo aguardando upload
  preview: string | null; // objectURL do arquivo novo
}

const MEDIA_LABELS: Record<MediaKind, string> = {
  avatar: "Avatar",
  banner: "Banner",
  background: "Background da página",
};

function extOf(file: File): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && ["png", "jpg", "jpeg", "webp", "gif"].includes(fromName)) return fromName;
  return file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
}

// Caminho dentro do bucket a partir de uma URL pública do próprio storage.
function storagePathOf(url: string | null): string | null {
  if (!url) return null;
  const marker = "/storage/v1/object/public/profile-media/";
  const idx = url.indexOf(marker);
  return idx === -1 ? null : decodeURIComponent(url.slice(idx + marker.length));
}

export function EditProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio);
  const [media, setMedia] = useState<Record<MediaKind, MediaState>>({
    avatar: { url: profile.avatar_url, file: null, preview: null },
    banner: { url: profile.banner_url, file: null, preview: null },
    background: { url: profile.background_url, file: null, preview: null },
  });
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>(
    Array.isArray(profile.spotify_playlists) ? profile.spotify_playlists : [],
  );
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function setMediaKind(kind: MediaKind, patch: Partial<MediaState>) {
    setMedia((m) => ({ ...m, [kind]: { ...m[kind], ...patch } }));
  }

  function pickFile(kind: MediaKind, file: File | undefined) {
    if (!file) return;
    const accepted = siteConfig.uploads.acceptedTypes as readonly string[];
    if (!accepted.includes(file.type)) {
      setMessage("Formato não aceito. Use PNG, JPG, WEBP ou GIF.");
      return;
    }
    const max = siteConfig.uploads.maxBytes[kind];
    if (file.size > max) {
      setMessage(
        `${MEDIA_LABELS[kind]} passa do limite de ${Math.round(max / 1024 / 1024)} MB.`,
      );
      return;
    }
    setMessage(null);
    setMediaKind(kind, { file, preview: URL.createObjectURL(file) });
  }

  async function addPlaylist() {
    const url = playlistUrl.trim();
    if (!url) return;
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      setMessage("Essa URL de playlist não parece válida.");
      return;
    }
    if (!parsed.hostname.endsWith("spotify.com")) {
      setMessage("Cole um link de playlist do Spotify (open.spotify.com).");
      return;
    }
    if (playlists.some((p) => p.url === url)) {
      setMessage("Essa playlist já está no seu perfil.");
      return;
    }
    // Título/capa via oEmbed público; se falhar, guarda só o link.
    let title = "Playlist do Spotify";
    let cover: string | null = null;
    try {
      const res = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
      );
      if (res.ok) {
        const data = (await res.json()) as { title?: string; thumbnail_url?: string };
        if (data.title) title = data.title;
        if (data.thumbnail_url) cover = data.thumbnail_url;
      }
    } catch {
      // sem rede/CORS: segue com o link puro
    }
    setPlaylists((p) => [...p, { url, title, cover }]);
    setPlaylistUrl("");
    setMessage("Playlist adicionada — salve o perfil para valer.");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || busy) return;
    const cleanUsername = username.trim();
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(cleanUsername)) {
      setMessage("Username: 3 a 30 caracteres (letras, números, _ . -).");
      return;
    }
    setBusy(true);
    setMessage(null);

    const finalUrls: Record<MediaKind, string | null> = {
      avatar: media.avatar.url,
      banner: media.banner.url,
      background: media.background.url,
    };
    const oldPaths: string[] = [];

    // Upload dos arquivos novos para profile-media/<meu-id>/...
    for (const kind of ["avatar", "banner", "background"] as MediaKind[]) {
      const state = media[kind];
      if (!state.file) continue;
      const path = `${profile.id}/${kind}-${Date.now()}.${extOf(state.file)}`;
      const { error } = await supabase.storage
        .from("profile-media")
        .upload(path, state.file, { contentType: state.file.type, upsert: false });
      if (error) {
        setBusy(false);
        setMessage(`Upload do ${MEDIA_LABELS[kind].toLowerCase()} falhou. Tente de novo.`);
        return;
      }
      const { data } = supabase.storage.from("profile-media").getPublicUrl(path);
      const old = storagePathOf(
        kind === "avatar"
          ? profile.avatar_url
          : kind === "banner"
            ? profile.banner_url
            : profile.background_url,
      );
      if (old && old.startsWith(`${profile.id}/`)) oldPaths.push(old);
      finalUrls[kind] = data.publicUrl;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        username: cleanUsername,
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_url: finalUrls.avatar,
        banner_url: finalUrls.banner,
        background_url: finalUrls.background,
        spotify_playlists: playlists,
      })
      .eq("id", profile.id);

    if (error) {
      setBusy(false);
      setMessage(
        error.code === "23505"
          ? "Esse @username já está em uso. Escolha outro."
          : "Não consegui salvar. Confira os campos e tente de novo.",
      );
      return;
    }

    // Limpeza best-effort das imagens antigas substituídas.
    if (oldPaths.length > 0) {
      await supabase.storage.from("profile-media").remove(oldPaths);
    }

    setBusy(false);
    router.push(`/app/u/${cleanUsername}`);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-8">
      <section className="card space-y-4 p-5">
        <h2 className="font-bold">Identidade</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Nome de exibição
            <input
              className="input mt-1"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            @username
            <input
              className="input mt-1"
              value={username}
              maxLength={30}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
        </div>
        <label className="block text-sm">
          Bio
          <textarea
            className="input mt-1 min-h-[88px] resize-y"
            value={bio}
            maxLength={500}
            placeholder="Filmes de terror, doramas aos domingos, platina em tudo…"
            onChange={(e) => setBio(e.target.value)}
          />
        </label>
      </section>

      <section className="card space-y-6 p-5">
        <div>
          <h2 className="font-bold">Imagens do perfil</h2>
          <p className="muted mt-1 text-sm">
            Upload, arrastar e soltar ou colar URL. PNG, JPG, WEBP e GIF — o GIF
            mantém a animação. Avatar até 2 MB; banner e background até 5 MB.
          </p>
        </div>
        {(["avatar", "banner", "background"] as MediaKind[]).map((kind) => (
          <MediaPicker
            key={kind}
            kind={kind}
            state={media[kind]}
            onFile={(f) => pickFile(kind, f)}
            onUrl={(url) => setMediaKind(kind, { url: url || null, file: null, preview: null })}
            onClear={() => setMediaKind(kind, { url: null, file: null, preview: null })}
          />
        ))}
      </section>

      <section className="card space-y-4 p-5">
        <div>
          <h2 className="font-bold">Playlists / Música</h2>
          <p className="muted mt-1 text-sm">
            Cole o link de uma playlist pública do Spotify. Ela aparece no seu
            perfil como vitrine, com botão para abrir no Spotify (sem tocar aqui).
          </p>
        </div>
        {playlists.length > 0 && (
          <ul className="space-y-2">
            {playlists.map((p, i) => (
              <li
                key={`${p.url}-${i}`}
                className="flex items-center gap-3 rounded-xl border p-3"
                style={{ borderColor: "var(--border)" }}
              >
                {p.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.cover} alt="" className="h-12 w-12 rounded-md object-cover grayscale" />
                ) : (
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-md font-bold"
                    style={{ background: "var(--surface-2)" }}
                    aria-hidden
                  >
                    {p.title.slice(0, 1)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.title}</span>
                  <span className="muted block truncate text-xs">{p.url}</span>
                </span>
                <button
                  type="button"
                  className="muted shrink-0 text-sm underline"
                  onClick={() => setPlaylists((all) => all.filter((_, j) => j !== i))}
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="playlist-url">
            URL da playlist do Spotify
          </label>
          <input
            id="playlist-url"
            className="input"
            placeholder="https://open.spotify.com/playlist/…"
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
          />
          <button type="button" className="btn-ghost shrink-0" onClick={addPlaylist}>
            Adicionar
          </button>
        </div>
      </section>

      {message && <p className="card p-4 text-sm">{message}</p>}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Salvando…" : "Salvar perfil"}
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => router.push(`/app/u/${profile.username}`)}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

function MediaPicker({
  kind,
  state,
  onFile,
  onUrl,
  onClear,
}: {
  kind: MediaKind;
  state: MediaState;
  onFile: (file: File | undefined) => void;
  onUrl: (url: string) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const shown = state.preview ?? state.url;
  const previewClass =
    kind === "avatar"
      ? "h-24 w-24 rounded-full object-cover"
      : "h-28 w-full rounded-xl object-cover";

  return (
    <div>
      <h3 className="text-sm font-semibold">{MEDIA_LABELS[kind]}</h3>
      <div
        className={`mt-2 rounded-xl border border-dashed p-3 ${dragging ? "drop-active" : ""}`}
        style={{ borderColor: "var(--border)" }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFile(e.dataTransfer.files?.[0]);
        }}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt={`Prévia: ${MEDIA_LABELS[kind]}`} className={previewClass} />
        ) : (
          <p className="muted flex h-24 items-center justify-center text-sm">
            {kind === "background"
              ? "Sem background: vale o fundo monocromático padrão."
              : "Nenhuma imagem ainda."}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => inputRef.current?.click()}
          >
            Enviar do aparelho
          </button>
          {shown && (
            <button type="button" className="btn-ghost" onClick={onClear}>
              {kind === "background" ? "Voltar ao padrão" : "Remover"}
            </button>
          )}
          <span className="muted text-xs">ou arraste o arquivo para cá</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={siteConfig.uploads.acceptedExtensions}
          className="sr-only"
          aria-label={`Enviar ${MEDIA_LABELS[kind]}`}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <label className="mt-3 block text-sm">
          <span className="muted">…ou cole uma URL de imagem</span>
          <input
            className="input mt-1"
            placeholder="https://…/imagem.gif"
            defaultValue={state.file ? "" : (state.url ?? "")}
            key={state.url ?? "vazio"}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v !== (state.url ?? "")) onUrl(v);
            }}
          />
        </label>
      </div>
    </div>
  );
}
