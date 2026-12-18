import type { Platform } from "@/lib/types";

// Botão circular de plataforma com o nome embaixo (logo ou inicial).
export function PlatformCircle({
  platform,
  selected,
  onClick,
}: {
  platform: Pick<Platform, "name" | "logo_url">;
  selected?: boolean;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="platform-circle" aria-hidden>
        {platform.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={platform.logo_url} alt="" />
        ) : (
          platform.name.slice(0, 1)
        )}
      </span>
      <span>{platform.name}</span>
    </>
  );
  if (!onClick) {
    return (
      <span className="platform-btn" aria-pressed={selected ? true : undefined}>
        {inner}
      </span>
    );
  }
  return (
    <button type="button" className="platform-btn" aria-pressed={!!selected} onClick={onClick}>
      {inner}
    </button>
  );
}
