import { ArrowLeft, ChevronLeft, ChevronRight, Eye, X } from 'lucide-react'
import { SEAT_MAP } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function BottomControlBar() {
  const viewMode = useCinemaStore((state) => state.viewMode)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const bookingSheetOpen = useCinemaStore((state) => state.bookingSheetOpen)

  const clearSelection = useCinemaStore((state) => state.clearSelection)
  const enterSeatView = useCinemaStore((state) => state.enterSeatView)
  const exitSeatView = useCinemaStore((state) => state.exitSeatView)
  const setBookingSheetOpen = useCinemaStore((state) => state.setBookingSheetOpen)

  const seatCount = selectedSeatIds.length
  const subtotal = selectedSeatIds.reduce(
    (sum, id) => sum + (SEAT_MAP[id]?.price ?? 0),
    0,
  )
  const targetPovSeat =
    seatCount > 0
      ? (activeSeatId ?? selectedSeatIds[seatCount - 1])
      : null

  const cycleSeat = (dir: -1 | 1) => {
    if (selectedSeatIds.length < 2) return
    const currentIdx = activeSeatId ? selectedSeatIds.indexOf(activeSeatId) : 0
    const safeIdx = currentIdx >= 0 ? currentIdx : 0
    const nextIdx = (safeIdx + dir + selectedSeatIds.length) % selectedSeatIds.length
    enterSeatView(selectedSeatIds[nextIdx])
  }

  const showLeftCluster =
    !bookingSheetOpen && (viewMode === 'seat' || seatCount > 0)
  const showRightCluster = !bookingSheetOpen && seatCount > 0

  return (
    <>
      {/* Bottom-Left Corner Cluster: Selection summary (overview) OR Back + seat code (seat view) */}
      <div
        className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-30 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:left-5 ${
          showLeftCluster
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-2 opacity-0'
        }`}
      >
        {viewMode === 'overview' ? (
          <div className="hud-glass flex items-center gap-2.5 rounded-full py-2 pr-2 pl-4">
            <span className="text-[12.5px] font-medium whitespace-nowrap text-[#F7F3EE]/92 tabular-nums">
              {seatCount} {seatCount === 1 ? 'seat' : 'seats'} · {formatINR(subtotal)}
            </span>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Clear selected seats"
              title="Clear selected seats"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#F7F3EE]/50 transition-colors duration-300 hover:bg-white/[0.10] hover:text-[#F7F3EE]"
            >
              <X className="h-[13px] w-[13px]" />
            </button>
          </div>
        ) : (
          <div className="hud-glass flex items-center gap-2 rounded-full px-3.5 py-2">
            <button
              type="button"
              onClick={exitSeatView}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap text-[#F7F3EE]/88 transition-colors duration-300 hover:text-[#F7F3EE]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to Map</span>
            </button>

            <span className="h-3.5 w-px bg-white/[0.10]" />

            <div className="flex items-center gap-0.5">
              {selectedSeatIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => cycleSeat(-1)}
                  aria-label="Previous selected seat"
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[#F7F3EE]/55 transition-colors duration-300 hover:bg-white/[0.10] hover:text-[#F7F3EE]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="px-1 font-mono text-[11.5px] font-medium whitespace-nowrap text-[#E8D5B5] tabular-nums">
                Seat {activeSeatId}
              </span>
              {selectedSeatIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => cycleSeat(1)}
                  aria-label="Next selected seat"
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[#F7F3EE]/55 transition-colors duration-300 hover:bg-white/[0.10] hover:text-[#F7F3EE]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Right Corner Cluster: Secondary Seat View (overview) + Warm Champagne Book CTA */}
      <div
        className={`fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 flex items-center gap-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:right-5 ${
          showRightCluster
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-2 opacity-0'
        }`}
      >
        {viewMode === 'overview' && targetPovSeat && (
          <button
            type="button"
            onClick={() => enterSeatView(targetPovSeat)}
            className="hud-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-medium whitespace-nowrap text-[#F7F3EE]/86 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.10] hover:text-[#F7F3EE]"
          >
            <Eye className="h-3.5 w-3.5 text-[#E8D5B5]/85" />
            <span>Seat View</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setBookingSheetOpen(true)}
          className="rounded-full bg-[#E8D5B5]/94 px-5 py-2 text-[12.5px] font-medium tracking-[0.01em] whitespace-nowrap text-[#171310] tabular-nums shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F3E6CE] active:scale-[0.98]"
        >
          {viewMode === 'seat' ? `Book · ${formatINR(subtotal)}` : 'Book'}
        </button>
      </div>
    </>
  )
}
