import { getAuth } from "@/lib/auth";
import { EditProfileForm } from "@/components/EditProfileForm";

export const dynamic = "force-dynamic";

export default async function EditarPerfilPage() {
  const { profile } = await getAuth();
  if (!profile) {
    return (
      <p className="muted py-10 text-sm">
        Seu perfil ainda não foi criado. Saia e entre de novo; se persistir,
        fale com o admin da beta.
      </p>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Editar perfil</h1>
      <p className="muted mt-1 text-sm">
        Banner, avatar, background e playlists — do seu jeito, até com GIF.
      </p>
      <div className="mt-6">
        <EditProfileForm profile={profile} />
      </div>
    </div>
  );
}
