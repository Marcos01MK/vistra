import { getAuth } from "@/lib/auth";
import { OnboardingForm } from "@/components/OnboardingForm";

export const dynamic = "force-dynamic";

export default async function BemVindoPage() {
  const { profile } = await getAuth();
  if (!profile) return null;
  return (
    <div className="mx-auto max-w-xl py-6">
      <p className="muted text-sm font-medium uppercase tracking-[0.25em]">Primeiro acesso</p>
      <h1 className="mt-2 text-3xl font-bold">Bem-vindo ao VISTRA</h1>
      <p className="muted mt-2">
        Escolha como você aparece por aqui. Depois dá para caprichar no banner,
        avatar e background — até com GIF animado.
      </p>
      <div className="mt-6">
        <OnboardingForm profile={profile} />
      </div>
    </div>
  );
}
