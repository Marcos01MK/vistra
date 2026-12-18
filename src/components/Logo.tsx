import Image from "next/image";
import { siteConfig } from "@/config/site";

export function Logo({ size = 36, withName = true }: { size?: number; withName?: boolean }) {
  const h = Math.round(size * 0.67);
  return (
    <span className="inline-flex items-center gap-2">
      <Image src="/logo-branca.png" alt="" width={size} height={h} className="logo-dark" priority />
      <Image src="/logo-preta.png" alt="" width={size} height={h} className="logo-light" priority />
      {withName && (
        <span className="text-lg font-bold tracking-[0.18em]">{siteConfig.name}</span>
      )}
    </span>
  );
}
