// Avatar com <img> puro: aceita qualquer URL e preserva GIF animado.
export function Avatar({
  url,
  name,
  size = 40,
}: {
  url: string | null | undefined;
  name: string;
  size?: number;
}) {
  const style = { width: size, height: size, borderColor: "var(--border)" };
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name}
        style={style}
        className="shrink-0 rounded-full border object-cover"
      />
    );
  }
  return (
    <span
      style={{ ...style, background: "var(--surface-2)", fontSize: size * 0.42 }}
      className="flex shrink-0 items-center justify-center rounded-full border font-bold"
      aria-hidden
    >
      {(name || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}
