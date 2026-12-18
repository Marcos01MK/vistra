// ============================================================
// FONTE ÚNICA DE CONFIGURAÇÃO DO VISTRA
// Para trocar o nome do app, mude só aqui.
// ============================================================
export const siteConfig = {
  name: "VISTRA",
  description:
    "Descubra, avalie e organize filmes, séries, doramas, animes, jogos e livros — num perfil só, sem interface gritando com você.",
  tagline: "Seu gosto inteiro num perfil só.",
  themeColor: "#0A0A0A",
  backgroundColor: "#0A0A0A",
  beta: true,
  // Limites de mídia do perfil (pensados para o storage grátis de 1 GB).
  uploads: {
    acceptedTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
    acceptedExtensions: ".png,.jpg,.jpeg,.webp,.gif",
    maxBytes: {
      avatar: 2 * 1024 * 1024, // 2 MB
      banner: 5 * 1024 * 1024, // 5 MB
      background: 5 * 1024 * 1024, // 5 MB
    },
  },
} as const;

export type SiteConfig = typeof siteConfig;
