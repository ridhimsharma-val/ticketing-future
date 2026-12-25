import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  Moon,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { SEAT_MAP } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function BottomControlBar() {
  const viewMode = useCinemaStore((state) => state.viewMode)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const moviePlaying = useCinemaStore((state) => state.moviePlaying)
  const videoMuted = useCinemaStore((state) => state.videoMuted)
  const bookingSheetOpen = useCinemaStore((state) => state.bookingSheetOpen)

  const clearSelection = useCinemaStore((state) => state.clearSelection)
  const enterSeatView = useCinemaStore((state) => state.enterSeatView)
  const exitSeatView = useCinemaStore((state) => state.exitSeatView)
  const toggleLights = useCinemaStore((state) => state.toggleLights)
  const toggleMovie = useCinemaStore((state) => state.toggleMovie)
  const toggleMute = useCinemaStore((state) => state.toggleMute)
  const setBookingSheetOpen = useCinemaStore((state) => state.setBookingSheetOpen)

  const subtotal = selectedSeatIds.reduce(
    (sum, id) => sum + (SEAT_MAP[id]?.price ?? 0),
    0,
  )
  const seatCount = selectedSeatIds.length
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

  const sharedControls = (
    <>
      <button
        type="button"
        onClick={toggleLights}
        title={lightsDimmed ? 'Turn house lights on' : 'Dim house lights'}
        aria-label={lightsDimmed ? 'Turn house lights on' : 'Dim house lights'}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors duration-200 sm:px-2.5 ${
          lightsDimmed
            ? 'bg-white/6 text-[#FFB84D]/85 hover:bg-white/10'
            : 'text-[#F7F5F2] hover:bg-white/10'
        }`}
      >
        {lightsDimmed ? (
          <Moon className="h-3.5 w-3.5 text-[#FFB84D]" />
        ) : (
          <Lightbulb className="h-3.5 w-3.5 text-[#F5A623]" />
        )}
        <span className="hidden sm:inline">{lightsDimmed ? 'Dimmed' : 'Lights'}</span>
      </button>

      <button
        type="button"
        onClick={toggleMovie}
        title={moviePlaying ? 'Pause Solstice' : 'Play Solstice'}
        aria-label={moviePlaying ? 'Pause movie' : 'Play movie'}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors duration-200 sm:px-2.5 ${
          moviePlaying
            ? 'bg-[#F5A623]/18 text-[#FFB84D] hover:bg-[#F5A623]/25'
            : 'text-[#F7F5F2] hover:bg-white/10'
        }`}
      >
        {moviePlaying ? (
          <Pause className="h-3.5 w-3.5 text-[#F5A623]" />
        ) : (
          <Play className="h-3.5 w-3.5 text-[#F5A623]" />
        )}
        <span className="hidden sm:inline">{moviePlaying ? 'Pause' : 'Play'}</span>
      </button>

      <button
        type="button"
        onClick={toggleMute}
        aria-label="Toggle trailer audio"
        title={videoMuted ? 'Unmute trailer audio' : 'Mute trailer audio'}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#F7F5F2] transition-colors duration-200 hover:bg-white/10"
      >
        {videoMuted ? (
          <VolumeX className="h-3.5 w-3.5 text-[#A9A29E]" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-[#F5A623]" />
        )}
      </button>
    </>
  )

  return (
    <div
      className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-30 max-w-[calc(100vw-20px)] -translate-x-1/2 transition-all duration-300 ease-out ${
        bookingSheetOpen
          ? 'pointer-events-none translate-y-3 opacity-0'
          : 'pointer-events-auto translate-y-0 opacity-100'
      }`}
    >
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full border border-white/12 bg-[#100E12]/80 px-1.5 py-1 shadow-[0_20px_54px_rgba(0,0,0,0.62)] backdrop-blur-xl sm:gap-1 sm:px-2 sm:py-1.5">
        {viewMode === 'overview' ? (
          <>
            {/* Selected seat readout */}
            <div className="flex shrink-0 items-center gap-1 px-2 text-[11.5px] whitespace-nowrap tabular-nums sm:gap-1.5 sm:px-2.5 sm:text-[12px]">
              {seatCount > 0 ? (
                <>
                  <span className="font-medium text-[#F7F5F2]">
                    {seatCount} {seatCount === 1 ? 'seat' : 'seats'}
                    <span className="hidden sm:inline"> · {formatINR(subtotal)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearSelection}
                    aria-label="Clear selected seats"
                    title="Clear selected seats"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#A9A29E] transition-colors hover:bg-white/10 hover:text-[#F7F5F2]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </>
              ) : (
                <span className="text-[#A9A29E]">No seats</span>
              )}
            </div>

            <span className="mx-0.5 h-5 w-px shrink-0 bg-white/10" />

            {sharedControls}

            {targetPovSeat && (
              <button
                type="button"
                onClick={() => enterSeatView(targetPovSeat)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-[#F7F5F2] transition-colors duration-200 hover:bg-white/12 sm:px-3"
              >
                <Eye className="h-3.5 w-3.5 text-[#FFB84D]" />
                <span className="hidden sm:inline">Seat View</span>
              </button>
            )}

            {seatCount > 0 && (
              <button
                type="button"
                onClick={() => setBookingSheetOpen(true)}
                className="shrink-0 rounded-full bg-[#F5A623] px-3.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-[#120E0A] tabular-nums transition-colors duration-200 hover:bg-[#FFB84D]"
              >
                Book · {formatINR(subtotal)}
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={exitSeatView}
              aria-label="Back to Map"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap text-[#F7F5F2] transition-colors duration-200 hover:bg-white/14 sm:px-3 sm:text-[12px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Map</span>
            </button>

            <span className="mx-0.5 h-5 w-px shrink-0 bg-white/10" />

            <div className="flex shrink-0 items-center gap-0.5 px-1">
              {selectedSeatIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => cycleSeat(-1)}
                  aria-label="Previous selected seat"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#A9A29E] transition-colors hover:bg-white/10 hover:text-[#F7F5F2]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="px-1.5 font-mono text-[12px] font-medium whitespace-nowrap text-[#FFB84D] tabular-nums">
                Seat {activeSeatId}
              </span>
              {selectedSeatIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => cycleSeat(1)}
                  aria-label="Next selected seat"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#A9A29E] transition-colors hover:bg-white/10 hover:text-[#F7F5F2]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <span className="mx-0.5 h-5 w-px shrink-0 bg-white/10" />

            {sharedControls}

            {seatCount > 0 && (
              <button
                type="button"
                onClick={() => setBookingSheetOpen(true)}
                className="shrink-0 rounded-full bg-[#F5A623] px-3.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-[#120E0A] transition-colors duration-200 hover:bg-[#FFB84D]"
              >
                Book
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
