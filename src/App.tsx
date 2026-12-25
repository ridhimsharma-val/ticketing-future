import { Component, type ErrorInfo, type ReactNode } from 'react'
import { BookingSheet } from './components/hud/BookingSheet'
import { BottomControlBar } from './components/hud/BottomControlBar'
import { SeatPopover } from './components/hud/SeatPopover'
import { TopOverlay } from './components/hud/TopOverlay'
import { CinemaCanvas } from './components/scene/CinemaCanvas'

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
    </main>
  )
}

export default App
