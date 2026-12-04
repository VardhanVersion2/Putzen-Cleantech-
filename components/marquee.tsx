export function TagMarquee({ items, dark = false }: { items: string[]; dark?: boolean }) {
  const row = [...items, ...items]
  return (
    <div
      className={`marquee relative overflow-hidden border-y py-4 ${dark ? 'border-white/15 bg-forest text-white' : 'border-border bg-card text-forest'}`}
      aria-label="Our focus areas"
    >
      <div className="animate-marquee flex w-max items-center gap-3 pr-3">
        {row.map((t, i) => (
          <span
            key={i}
            aria-hidden={i >= items.length}
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium ${dark ? 'border-white/25 bg-white/5' : 'border-border bg-secondary/60'}`}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

export function ImageMarquee({ images }: { images: { src: string; alt: string }[] }) {
  const row = [...images, ...images]
  return (
    <div className="marquee overflow-hidden">
      <div className="animate-marquee flex w-max gap-4 pr-4" style={{ animationDuration: '60s' }}>
        {row.map((im, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={im.src}
            alt={i < images.length ? im.alt : ''}
            aria-hidden={i >= images.length}
            loading="lazy"
            className="size-32 shrink-0 rounded-lg border border-border bg-card object-cover md:size-40"
          />
        ))}
      </div>
    </div>
  )
}
