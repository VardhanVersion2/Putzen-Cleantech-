export function VoiceBars({
  active,
  level,
  className = '',
}: {
  active: boolean
  level: number
  className?: string
}) {
  const bars = [0.35, 0.6, 1, 0.55, 0.8]
  return (
    <span className={`flex h-5 items-end gap-[2px] ${active ? 'animate-pulse' : ''} ${className}`} aria-hidden>
      {bars.map((bar, i) => {
        const height = active ? Math.max(0.18, Math.min(1, bar * (0.45 + level * 1.6))) : 0.22
        return (
          <span
            key={i}
            className={`w-[3px] rounded-full bg-current transition-all duration-150 ${active ? 'opacity-100' : 'opacity-40'}`}
            style={{ height: `${height * 100}%` }}
          />
        )
      })}
    </span>
  )
}
