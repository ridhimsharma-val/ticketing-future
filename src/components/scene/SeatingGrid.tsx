import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { SEATS, SEAT_MAP } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { ReclinerSeat } from './ReclinerSeat'

const DRAG_THRESHOLD_PX = 5

export function SeatingGrid() {
  const bookedSeatIds = useCinemaStore((state) => state.bookedSeatIds)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const hoveredSeatId = useCinemaStore((state) => state.hoveredSeatId)
  const highlightedTier = useCinemaStore((state) => state.highlightedTier)
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const viewMode = useCinemaStore((state) => state.viewMode)
  const isTransitioningCamera = useCinemaStore((state) => state.isTransitioningCamera)

  const setHoveredSeat = useCinemaStore((state) => state.setHoveredSeat)
  const setActiveSeat = useCinemaStore((state) => state.setActiveSeat)
  const toggleSelectSeat = useCinemaStore((state) => state.toggleSelectSeat)
  const enterSeatView = useCinemaStore((state) => state.enterSeatView)

  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null)
  const accentLightRef = useRef<THREE.PointLight>(null)
  const prevViewModeRef = useRef(viewMode)
  const prevActiveSeatRef = useRef(activeSeatId)
  const [exitingHiddenSeatId, setExitingHiddenSeatId] = useState<string | null>(null)

  useEffect(() => {
    const prevMode = prevViewModeRef.current
    const prevSeat = prevActiveSeatRef.current
    prevViewModeRef.current = viewMode
    prevActiveSeatRef.current = activeSeatId

    if (viewMode === 'seat') {
      document.body.style.cursor = 'auto'
      setHoveredSeat(null)
    }

    // Keep backrest hidden for first 0.35s of exit so upward arc never slices pillow
    if (prevMode === 'seat' && viewMode === 'overview' && prevSeat) {
      setExitingHiddenSeatId(prevSeat)
      const timer = window.setTimeout(() => {
        setExitingHiddenSeatId(null)
      }, 360)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [viewMode, activeSeatId, setHoveredSeat])

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handlePointerOver = useCallback(
    (seatId: string, isBooked: boolean, e: ThreeEvent<PointerEvent>) => {
      const state = useCinemaStore.getState()
      if (state.viewMode === 'seat') return
      e.stopPropagation()
      if (isBooked) {
        document.body.style.cursor = 'auto'
        setHoveredSeat(null)
        return
      }
      document.body.style.cursor = 'pointer'
      setHoveredSeat(seatId)
    },
    [setHoveredSeat],
  )

  const handlePointerOut = useCallback(
    (seatId: string, e: ThreeEvent<PointerEvent>) => {
      const state = useCinemaStore.getState()
      if (state.viewMode === 'seat') return
      e.stopPropagation()
      document.body.style.cursor = 'auto'
      if (state.hoveredSeatId === seatId) {
        setHoveredSeat(null)
      }
    },
    [setHoveredSeat],
  )

  const handleClick = useCallback(
    (seatId: string, isBooked: boolean, e: ThreeEvent<MouseEvent>) => {
      const state = useCinemaStore.getState()
      if (state.viewMode === 'seat') return
      e.stopPropagation()
      const start = pointerDownPosRef.current
      if (start) {
        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y)
        if (dist > DRAG_THRESHOLD_PX) {
          return
        }
      }
      if (isBooked) return
      toggleSelectSeat(seatId)
      setActiveSeat(seatId)
    },
    [toggleSelectSeat, setActiveSeat],
  )

  const handleDoubleClick = useCallback(
    (seatId: string, isBooked: boolean, e: ThreeEvent<MouseEvent>) => {
      const state = useCinemaStore.getState()
      if (state.viewMode === 'seat' || isBooked) return
      e.stopPropagation()
      if (!state.selectedSeatIds.includes(seatId)) {
        toggleSelectSeat(seatId)
      }
      setActiveSeat(seatId)
      enterSeatView(seatId)
    },
    [toggleSelectSeat, setActiveSeat, enterSeatView],
  )

  // Shared single movable amber accent PointLight lifted high & gentle so seats never bleach yellow
  useFrame((_, delta) => {
    const light = accentLightRef.current
    if (!light) return

    let focusSeatId: string | null = null
    let targetIntensity = 0

    if (activeSeatId && selectedSeatIds.includes(activeSeatId)) {
      focusSeatId = activeSeatId
      targetIntensity = lightsDimmed ? 0.9 : 1.4
    } else if (selectedSeatIds.length > 0) {
      focusSeatId = selectedSeatIds[selectedSeatIds.length - 1]
      targetIntensity = lightsDimmed ? 0.9 : 1.4
    } else if (
      viewMode === 'overview' &&
      hoveredSeatId &&
      !bookedSeatIds.includes(hoveredSeatId)
    ) {
      focusSeatId = hoveredSeatId
      targetIntensity = 1.0
    }

    const lerpRate = Math.min(1, delta * 8.0)
    if (focusSeatId) {
      const targetSeat = SEAT_MAP[focusSeatId]
      if (targetSeat) {
        const [tx, ty, tz] = targetSeat.position
        light.position.x = THREE.MathUtils.lerp(light.position.x, tx, lerpRate)
        light.position.y = THREE.MathUtils.lerp(light.position.y, ty + 1.55, lerpRate)
        light.position.z = THREE.MathUtils.lerp(light.position.z, tz - 0.65, lerpRate)
      }
    }

    light.intensity = THREE.MathUtils.lerp(light.intensity, targetIntensity, lerpRate)
  })

  return (
    <group name="seating-grid">
      <pointLight
        ref={accentLightRef}
        color="#FFA93A"
        intensity={0}
        distance={3.4}
        decay={2}
        position={[0, 2.5, 2.5]}
      />

      {SEATS.map((seat) => {
        const isBooked = bookedSeatIds.includes(seat.id)
        const isSelected = selectedSeatIds.includes(seat.id)
        const isActive = activeSeatId === seat.id && isSelected
        const isHovered = viewMode === 'overview' && hoveredSeatId === seat.id && !isBooked
        const hideBackForSeatedCamera =
          (viewMode === 'seat' && !isTransitioningCamera && activeSeatId === seat.id) ||
          exitingHiddenSeatId === seat.id

        return (
          <ReclinerSeat
            key={seat.id}
            seat={seat}
            isBooked={isBooked}
            isSelected={isSelected}
            isActive={isActive}
            isHovered={isHovered}
            highlightedTier={highlightedTier}
            lightsDimmed={lightsDimmed}
            hideBackForSeatedCamera={hideBackForSeatedCamera}
            onPointerDown={handlePointerDown}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
            onDoubleClick={handleDoubleClick}
          />
        )
      })}
    </group>
  )
}
