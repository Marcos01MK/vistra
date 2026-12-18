"use client";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (installed) return <p className="muted text-sm">App já instalado neste aparelho.</p>;

  async function install() {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setDeferred(null);
    } else {
      // iPhone/iPad (Safari) não tem beforeinstallprompt: mostra o passo a passo.
      setShowIosHelp((v) => !v);
    }
  }

  return (
    <div>
      <button onClick={install} className="btn-primary">Instalar app</button>
      {showIosHelp && (
        <div className="card mt-3 max-w-sm p-4 text-sm">
          <p className="font-semibold">No iPhone/iPad (Safari):</p>
          <ol className="muted mt-2 list-decimal space-y-1 pl-5">
            <li>Toque no botão <strong>Compartilhar</strong> do Safari.</li>
            <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
            <li>Confirme em <strong>Adicionar</strong>. O ícone do VISTRA aparece como app.</li>
          </ol>
          <p className="muted mt-2">No Android, se o botão não abrir a instalação, use o menu do Chrome: <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</p>
        </div>
      )}
    </div>
  );
}
