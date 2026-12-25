import { CINEMA_META } from '../../data/cinema'

export function TopOverlay() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 backdrop-blur-xl">
        <span className="h-2 w-2 rounded-full bg-[var(--accent-amber)]" />
        <div className="flex items-baseline gap-2">
          <span
            className="text-xs font-semibold tracking-wider text-[var(--ink-primary)] uppercase"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            {CINEMA_META.screenLabel}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">·</span>
          <span className="text-xs text-[var(--ink-muted)]">{CINEMA_META.movieTitle}</span>
        </div>
      </div>
    </header>
  )
}
