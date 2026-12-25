import { CINEMA_META, type HighlightedTier } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'

const TIER_OPTIONS: { value: HighlightedTier; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'front', label: 'Front ₹350' },
  { value: 'executive', label: 'Exec ₹550' },
]

export function TopOverlay() {
  const viewMode = useCinemaStore((state) => state.viewMode)
  const bookingSheetOpen = useCinemaStore((state) => state.bookingSheetOpen)
  const highlightedTier = useCinemaStore((state) => state.highlightedTier)
  const setHighlightedTier = useCinemaStore((state) => state.setHighlightedTier)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const hoveredSeatId = useCinemaStore((state) => state.hoveredSeatId)

  const hideRightControls = viewMode === 'seat' || bookingSheetOpen
  const showHint = selectedSeatIds.length === 0 && !activeSeatId && !hoveredSeatId

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col items-start gap-2 p-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:p-5">
      {/* Top-Left Cinema Identity Badge */}
      <div className="pointer-events-auto rounded-2xl border border-white/11 bg-[#100E12]/72 px-3.5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#F5A623]" />
          <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-[#F7F5F2] uppercase sm:text-[12px]">
            {CINEMA_META.screenLabel}
          </span>
          <span className="text-[12px] text-[#A9A29E]">·</span>
          <span className="text-[12px] font-medium text-[#D6D0C8] sm:text-[13px]">
            {CINEMA_META.movieTitle}
          </span>
        </div>
        <p className="mt-0.5 font-mono text-[10px] text-[#A9A29E] tabular-nums sm:text-[10.5px]">
          {CINEMA_META.showtime}
          <span className="hidden sm:inline"> · {CINEMA_META.format}</span>
        </p>
      </div>

      {/* Top-Right Tier Focus Chips + Minimal Legend */}
      <div
        className={`flex flex-col items-start transition-all duration-300 ease-out sm:items-end ${
          hideRightControls
            ? 'pointer-events-none translate-y-0 opacity-0'
            : 'pointer-events-auto opacity-100'
        }`}
      >
        <div className="flex items-center gap-0.5 rounded-full border border-white/11 bg-[#100E12]/72 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl">
          {TIER_OPTIONS.map((option) => {
            const active = highlightedTier === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setHighlightedTier(option.value)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors duration-200 sm:px-3 sm:text-[11.5px] ${
                  active
                    ? 'border-[#F5A623]/40 bg-[#F5A623]/18 text-[#FFB84D]'
                    : 'border-transparent text-[#A9A29E] hover:text-[#F7F5F2]'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        {/* Minimal right-aligned legend in subtle frosted micro-pill for contrast over sconce glow */}
        <div className="mt-2 hidden items-center gap-3.5 rounded-full border border-white/10 bg-[#100E12]/62 px-3 py-1 font-mono text-[10.5px] text-[#D6D0C8] backdrop-blur-md sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#7A2830]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F5A623]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#4A4550]" />
            Booked
          </span>
        </div>

        {/* Quiet interaction hint */}
        <p
          className={`mt-1 hidden rounded-full bg-[#100E12]/52 px-2.5 py-0.5 text-[10.5px] text-[#D6D0C8]/90 backdrop-blur-sm transition-opacity duration-300 sm:block ${
            showHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Click a seat to inspect
        </p>
      </div>
    </header>
  )
}
