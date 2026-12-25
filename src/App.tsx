import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, Lightbulb, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { BookingSheet } from './components/hud/BookingSheet'
import { BottomControlBar } from './components/hud/BottomControlBar'
import { SeatPopover } from './components/hud/SeatPopover'
import { TopOverlay } from './components/hud/TopOverlay'
import { CinemaCanvas } from './components/scene/CinemaCanvas'
import type { HighlightedTier } from './data/cinema'
import { useCinemaStore } from './store/useCinemaStore'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

class WebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unable to initialize 3D WebGL viewport.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Cinema 3D ErrorBoundary caught an error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#070709] p-6 text-center text-[#F7F5F2]">
          <div className="max-w-md rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass)] p-6 backdrop-blur-xl">
            <h1
              className="text-lg font-semibold tracking-tight"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              3D Viewport Unavailable
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              WebGL failed to initialize in this browser context. Please enable hardware acceleration or try another browser.
            </p>
            <p className="mt-3 font-mono text-xs text-[var(--accent-amber-soft)]">
              {this.state.message}
            </p>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

const TIER_OPTIONS: { value: HighlightedTier; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'front', label: 'Front ₹350' },
  { value: 'executive', label: 'Exec ₹550' },
]

function EscapeKeyHandler() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const state = useCinemaStore.getState()
        if (state.viewMode === 'seat') {
          state.exitSeatView()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  return null
}

function TempSeatTestBar() {
  const viewMode = useCinemaStore((state) => state.viewMode)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const highlightedTier = useCinemaStore((state) => state.highlightedTier)
  const setHighlightedTier = useCinemaStore((state) => state.setHighlightedTier)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const clearSelection = useCinemaStore((state) => state.clearSelection)
  const enterSeatView = useCinemaStore((state) => state.enterSeatView)
  const exitSeatView = useCinemaStore((state) => state.exitSeatView)

  if (viewMode === 'seat') {
    return (
      <div className="fixed bottom-6 left-6 z-20 flex items-center gap-2 rounded-full border border-white/10 bg-[#100E12]/75 px-3.5 py-1.5 text-xs backdrop-blur-md">
        <span className="font-mono text-[11px] font-medium text-[#FFB84D]">
          Seat {activeSeatId}
        </span>
        <span className="text-[#A9A29E]">·</span>
        <button
          type="button"
          onClick={exitSeatView}
          className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#F7F5F2] transition-colors hover:bg-white/10"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>Back to Map</span>
        </button>
      </div>
    )
  }

  const targetSeatForPov = activeSeatId ?? selectedSeatIds[0] ?? null

  return (
    <div className="fixed bottom-6 left-6 z-20 flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-[#100E12]/75 px-3 py-1.5 text-xs backdrop-blur-md">
      <div className="flex items-center gap-1">
        {TIER_OPTIONS.map((option) => {
          const active = highlightedTier === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setHighlightedTier(option.value)}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                active
                  ? 'bg-[#F5A623]/20 text-[#FFB84D]'
                  : 'text-[#A9A29E] hover:text-[#F7F5F2]'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <span className="h-3.5 w-px bg-white/12" />

      <span className="font-mono text-[11px] text-[#F7F5F2]">
        {selectedSeatIds.length > 0
          ? `Selected: ${selectedSeatIds.join(', ')}`
          : 'Click a seat'}
      </span>

      {selectedSeatIds.length > 0 && (
        <button
          type="button"
          onClick={clearSelection}
          className="rounded-full border border-white/12 px-2 py-0.5 text-[11px] text-[#A9A29E] transition-colors hover:border-white/25 hover:text-[#F7F5F2]"
        >
          Clear
        </button>
      )}

      {targetSeatForPov && (
        <button
          type="button"
          onClick={() => enterSeatView(targetSeatForPov)}
          className="flex items-center gap-1 rounded-full bg-[#D96A10] px-2.5 py-1 text-[11px] font-medium text-[#F7F5F2] transition-colors hover:bg-[#F5A623] hover:text-[#120D08]"
        >
          <span>Enter Seat View</span>
          <ArrowUpRight className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

function TempShowtimeControls() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const toggleLights = useCinemaStore((state) => state.toggleLights)
  const moviePlaying = useCinemaStore((state) => state.moviePlaying)
  const toggleMovie = useCinemaStore((state) => state.toggleMovie)
  const videoMuted = useCinemaStore((state) => state.videoMuted)
  const toggleMute = useCinemaStore((state) => state.toggleMute)

  return (
    <div className="fixed right-6 bottom-6 z-20 flex items-center gap-2">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={videoMuted ? 'Unmute trailer' : 'Mute trailer'}
        title={videoMuted ? 'Unmute trailer audio (for /videos/trailer.mp4)' : 'Mute trailer audio'}
        className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] text-[var(--ink-primary)] backdrop-blur-xl transition-colors hover:border-[var(--accent-amber)]/60"
      >
        {videoMuted ? (
          <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
        )}
      </button>

      <button
        type="button"
        onClick={toggleMovie}
        className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium backdrop-blur-xl transition-colors ${
          moviePlaying
            ? 'border-[var(--accent-amber)]/60 bg-[#D96A10]/25 text-[#FFB84D]'
            : 'border-[var(--border-glass)] bg-[var(--surface-glass)] text-[var(--ink-primary)] hover:border-[var(--accent-amber)]/60'
        }`}
      >
        {moviePlaying ? (
          <Pause className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
        ) : (
          <Play className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
        )}
        <span>{moviePlaying ? 'Pause' : 'Play Movie'}</span>
      </button>

      <button
        type="button"
        onClick={toggleLights}
        className="flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] backdrop-blur-xl transition-colors hover:border-[var(--accent-amber)]/60"
      >
        <Lightbulb
          className={`h-3.5 w-3.5 ${
            lightsDimmed ? 'text-[var(--ink-muted)]' : 'text-[var(--accent-amber)]'
          }`}
        />
        <span>Lights: {lightsDimmed ? 'Dimmed' : 'On'}</span>
      </button>
    </div>
  )
}

export function App() {
  return (
    <main className="relative h-full w-full overflow-hidden bg-[#070709] select-none">
      <EscapeKeyHandler />
      <WebGLErrorBoundary>
        <CinemaCanvas />
      </WebGLErrorBoundary>
      <TopOverlay />
      <SeatPopover />
      <BottomControlBar />
      <BookingSheet />
      <TempSeatTestBar />
      <TempShowtimeControls />
    </main>
  )
}

export default App
