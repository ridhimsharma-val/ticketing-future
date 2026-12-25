import { useEffect, useState } from 'react'
import { Html } from '@react-three/drei'
import { Eye, Minus, Plus, X } from 'lucide-react'
import {
  MAX_SELECTABLE_SEATS,
  SEAT_MAP,
  getSeatSightlineNote,
} from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { interactionState } from '../../three/interactionState'

export function SeatPopover() {
  const viewMode = useCinemaStore((state) => state.viewMode)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const isTransitioningCamera = useCinemaStore((state) => state.isTransitioningCamera)
  const bookingSheetOpen = useCinemaStore((state) => state.bookingSheetOpen)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const setActiveSeat = useCinemaStore((state) => state.setActiveSeat)
  const toggleSelectSeat = useCinemaStore((state) => state.toggleSelectSeat)
  const enterSeatView = useCinemaStore((state) => state.enterSeatView)

  const [isDraggingOrbit, setIsDraggingOrbit] = useState(
    () => interactionState.isOrbitDragging,
  )

  useEffect(() => {
    return interactionState.subscribeDrag(setIsDraggingOrbit)
  }, [])

  if (
    viewMode !== 'overview' ||
    !activeSeatId ||
    isTransitioningCamera ||
    bookingSheetOpen ||
    isDraggingOrbit
  ) {
    return null
  }

  const seat = SEAT_MAP[activeSeatId]
  if (!seat) return null

  const [sx, floorY, sz] = seat.position
  const offsetX = sx > 1.8 ? -0.68 : 0.68
  const isSelected = selectedSeatIds.includes(seat.id)
  const atLimit = !isSelected && selectedSeatIds.length >= MAX_SELECTABLE_SEATS

  return (
    <Html
      position={[sx + offsetX, floorY + 1.48, sz]}
      center
      zIndexRange={[20, 0]}
      style={{ pointerEvents: 'auto' }}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="relative w-[244px] overflow-hidden rounded-2xl border border-white/14 bg-[#121015]/82 p-3.5 text-[#F7F5F2] shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl select-none"
      >
        {/* Subtle amber top edge accent line */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#F5A623]/60" />

        {/* Top row: Seat ID + Tier pill + Dismiss */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display text-[15px] font-bold tracking-tight text-[#F7F5F2] tabular-nums">
              Seat {seat.id}
            </span>
            <span className="rounded-full border border-white/12 bg-white/6 px-2 py-0.5 text-[10px] font-medium text-[#D6D0C8]">
              {seat.tier === 'executive' ? 'Executive' : 'Front'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSeat(null)}
            aria-label="Close seat details"
            className="flex h-6 w-6 items-center justify-center rounded-full text-[#A9A29E] transition-colors hover:bg-white/10 hover:text-[#F7F5F2]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Mid row: Sightline note + Price */}
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="text-[11.5px] text-[#A9A29E]">
            {getSeatSightlineNote(seat)}
          </span>
          <span className="font-mono text-[13px] font-semibold text-[#FFB84D] tabular-nums">
            ₹{seat.price}
          </span>
        </div>

        {/* Action row */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => enterSeatView(seat.id)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F5A623] px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap text-[#120E0A] transition-colors duration-200 hover:bg-[#FFB84D]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview View</span>
          </button>

          <button
            type="button"
            disabled={atLimit}
            onClick={() => {
              toggleSelectSeat(seat.id)
              if (isSelected) {
                setActiveSeat(null)
              }
            }}
            className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-colors duration-200 ${
              isSelected
                ? 'border-white/14 bg-white/6 text-[#D6D0C8] hover:border-[#E0685A]/50 hover:text-[#FFB4A8]'
                : atLimit
                  ? 'cursor-not-allowed border-white/8 bg-white/4 text-[#A9A29E]/60'
                  : 'border-[#F5A623]/40 bg-[#F5A623]/12 text-[#FFB84D] hover:bg-[#F5A623]/22'
            }`}
          >
            {isSelected ? (
              <>
                <Minus className="h-3 w-3" />
                <span>Remove</span>
              </>
            ) : atLimit ? (
              <span>Max 6</span>
            ) : (
              <>
                <Plus className="h-3 w-3" />
                <span>Select</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Html>
  )
}
