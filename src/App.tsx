import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Lightbulb } from 'lucide-react'
import { BookingSheet } from './components/hud/BookingSheet'
import { BottomControlBar } from './components/hud/BottomControlBar'
import { SeatPopover } from './components/hud/SeatPopover'
import { TopOverlay } from './components/hud/TopOverlay'
import { CinemaCanvas } from './components/scene/CinemaCanvas'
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

function TempLightsToggle() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const toggleLights = useCinemaStore((state) => state.toggleLights)

  return (
    <button
      type="button"
      onClick={toggleLights}
      className="fixed right-6 bottom-6 z-20 flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] backdrop-blur-xl transition-colors hover:border-[var(--accent-amber)]/60"
    >
      <Lightbulb
        className={`h-3.5 w-3.5 ${
          lightsDimmed ? 'text-[var(--ink-muted)]' : 'text-[var(--accent-amber)]'
        }`}
      />
      <span>Lights: {lightsDimmed ? 'Dimmed' : 'On'}</span>
    </button>
  )
}

export function App() {
  return (
    <main className="relative h-full w-full overflow-hidden bg-[#070709] select-none">
      <WebGLErrorBoundary>
        <CinemaCanvas />
      </WebGLErrorBoundary>
      <TopOverlay />
      <SeatPopover />
      <BottomControlBar />
      <BookingSheet />
      <TempLightsToggle />
    </main>
  )
}

export default App
