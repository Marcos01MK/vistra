import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { isAutoUsername } from "@/lib/types";
import { Avatar } from "@/components/Avatar";
import { LogoutButton } from "@/components/LogoutButton";
import { OnboardingBanner } from "@/components/OnboardingBanner";

export const dynamic = "force-dynamic";

// Shell da área logada. O middleware já barra deslogados; aqui reforçamos
// e tratamos o ambiente sem .env.local sem quebrar.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getAuth();

  if (!supabase) {
    return (
      <div className="py-14">
        <section className="card max-w-xl p-6">
          <h1 className="text-xl font-bold">Supabase ainda não configurado</h1>
          <p className="muted mt-2 text-sm">
            Preencha o <code>.env.local</code> seguindo o README para ligar login e banco.
          </p>
        </section>
      </div>
    );
  }
  if (!user) redirect("/entrar?next=/app");

  const links = [
    { href: "/app", label: "Início" },
    { href: "/app/catalogo", label: "Catálogo" },
    { href: "/app/pessoas", label: "Pessoas" },
    ...(profile
      ? [{ href: `/app/u/${profile.username}`, label: "Meu perfil" }]
      : []),
    ...(profile?.role === "admin"
      ? [{ href: "/app/admin", label: "Admin" }]
      : []),
  ];

  return (
    <div className="py-6 pb-28 sm:pb-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Áreas do app"
          className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1"
        >
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="chip whitespace-nowrap">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {profile && (
            <Link
              href={`/app/u/${profile.username}`}
              className="flex items-center gap-2 text-sm font-medium"
            >
              <Avatar url={profile.avatar_url} name={profile.display_name || profile.username} size={32} />
              <span className="hidden sm:inline">@{profile.username}</span>
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {profile && isAutoUsername(profile.username) && <OnboardingBanner />}

      {children}

      {/* Navegação inferior no celular */}
      <nav
        aria-label="Navegação"
        className="fixed inset-x-0 bottom-0 z-20 border-t backdrop-blur sm:hidden"
        style={{
          borderColor: "var(--border)",
          background: "color-mix(in srgb, var(--bg) 92%, transparent)",
        }}
      >
        <div className="mx-auto flex max-w-5xl justify-around px-2 py-3 text-sm font-medium">
          {links.slice(0, 5).map((l) => (
            <Link key={l.href} href={l.href} className="px-2 py-1">
              {l.label.replace("Meu perfil", "Perfil")}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
