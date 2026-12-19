export const siteConfig = {
  name: "VISTRA",
  description:
    "Descubra, avalie e organize filmes, séries, doramas, animes, jogos e livros — num perfil só, sem interface gritando com você.",
  tagline: "Seu gosto inteiro num perfil só.",
  themeColor: "#0A0A0A",
  backgroundColor: "#0A0A0A",
  beta: true,
  uploads: {
    acceptedTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
    acceptedExtensions: ".png,.jpg,.jpeg,.webp,.gif",
    maxBytes: {
      avatar: 2 * 1024 * 1024,
      banner: 5 * 1024 * 1024,
      background: 5 * 1024 * 1024,
    },
  },
} as const;

export type SiteConfig = typeof siteConfig;
