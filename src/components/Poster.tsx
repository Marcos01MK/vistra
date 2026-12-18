// Capa da obra: cores reais quando há poster_url; sem capa, placeholder
// monocromático com a tipografia do título.
export function Poster({
  title,
  posterUrl,
  subtitle,
}: {
  title: string;
  posterUrl: string | null;
  subtitle?: string;
}) {
  return (
    <div
      className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border"
      style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
    >
      {posterUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={posterUrl} alt={`Capa de ${title}`} className="h-full w-full object-cover" />
      ) : (
        <div className="poster-placeholder">
          <span className="muted text-[0.65rem] font-semibold uppercase tracking-[0.2em]">
            {subtitle ?? "VISTRA"}
          </span>
          <span className="text-base font-bold leading-snug">{title}</span>
        </div>
      )}
    </div>
  );
}
