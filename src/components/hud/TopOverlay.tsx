import { Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import type { HighlightedTier } from '../../data/cinema'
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
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const videoMuted = useCinemaStore((state) => state.videoMuted)

  const setHighlightedTier = useCinemaStore((state) => state.setHighlightedTier)
  const toggleLights = useCinemaStore((state) => state.toggleLights)
  const toggleMute = useCinemaStore((state) => state.toggleMute)

  const hideTierPill = viewMode === 'seat' || bookingSheetOpen

  return (
    <div
      className={`fixed top-0 right-0 z-30 flex items-center gap-2 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:pt-5 sm:pr-5 ${
        bookingSheetOpen ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
      }`}
    >
      {/* Tier Filter Pill (fades cleanly in Seat View) */}
      <div
        className={`hud-glass flex items-center gap-0.5 rounded-full p-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          hideTierPill
            ? 'pointer-events-none translate-x-2 opacity-0'
            : 'pointer-events-auto translate-x-0 opacity-100'
        }`}
      >
        {TIER_OPTIONS.map((option) => {
          const active = highlightedTier === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setHighlightedTier(option.value)}
              className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap tabular-nums transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-3 sm:text-[12px] ${
                active
                  ? 'bg-white/[0.12] text-[#F7F3EE]'
                  : 'text-[#F7F3EE]/55 hover:text-[#F7F3EE]/85'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {/* Soft Lights Switch Pill */}
      <button
        type="button"
        onClick={toggleLights}
        role="switch"
        aria-checked={!lightsDimmed}
        aria-label={lightsDimmed ? 'Turn house lights on' : 'Dim house lights'}
        className="hud-glass flex items-center gap-2 rounded-full px-2.5 py-1.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.08] sm:gap-2.5 sm:px-3"
      >
        {lightsDimmed ? (
          <Moon className="h-3.5 w-3.5 shrink-0 text-white/45 transition-colors duration-300" />
        ) : (
          <Sun className="h-3.5 w-3.5 shrink-0 text-[#E8D5B5] transition-colors duration-300" />
        )}
        <span className="hidden text-[12px] font-medium text-[#F7F3EE]/88 sm:inline">
          Lights
        </span>
        <span
          className={`flex h-[18px] w-8 shrink-0 items-center rounded-full p-[2px] transition-colors duration-300 ${
            lightsDimmed ? 'bg-white/10' : 'bg-[#E8D5B5]/24'
          }`}
        >
          <span
            className={`h-[14px] w-[14px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              lightsDimmed
                ? 'translate-x-0 bg-white/35'
                : 'translate-x-[14px] bg-[#E8D5B5]'
            }`}
          />
        </span>
      </button>

      {/* Whisper-quiet Mute Icon Button */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label="Toggle trailer audio"
        title={videoMuted ? 'Unmute trailer audio' : 'Mute trailer audio'}
        className="hud-glass flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.08]"
      >
        {videoMuted ? (
          <VolumeX className="h-3.5 w-3.5 text-[#F7F3EE]/52 transition-colors duration-300" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-[#E8D5B5] transition-colors duration-300" />
        )}
      </button>
    </div>
  )
}
