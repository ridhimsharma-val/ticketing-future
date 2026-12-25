import { useCallback, useEffect, useRef } from 'react'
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

  const setHoveredSeat = useCinemaStore((state) => state.setHoveredSeat)
  const setActiveSeat = useCinemaStore((state) => state.setActiveSeat)
  const toggleSelectSeat = useCinemaStore((state) => state.toggleSelectSeat)

  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null)
  const accentLightRef = useRef<THREE.PointLight>(null)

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
      e.stopPropagation()
      document.body.style.cursor = 'auto'
      if (useCinemaStore.getState().hoveredSeatId === seatId) {
        setHoveredSeat(null)
      }
    },
    [setHoveredSeat],
  )

  const handleClick = useCallback(
    (seatId: string, isBooked: boolean, e: ThreeEvent<MouseEvent>) => {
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

  // Shared single movable amber accent PointLight tracking active/selected/hovered seat
  useFrame((_, delta) => {
    const light = accentLightRef.current
    if (!light) return

    let focusSeatId: string | null = null
    let targetIntensity = 0

    if (activeSeatId && selectedSeatIds.includes(activeSeatId)) {
      focusSeatId = activeSeatId
      targetIntensity = 6.5
    } else if (selectedSeatIds.length > 0) {
      focusSeatId = selectedSeatIds[selectedSeatIds.length - 1]
      targetIntensity = 6.5
    } else if (hoveredSeatId && !bookedSeatIds.includes(hoveredSeatId)) {
      focusSeatId = hoveredSeatId
      targetIntensity = 3.8
    }

    const lerpRate = Math.min(1, delta * 8.0)
    if (focusSeatId) {
      const targetSeat = SEAT_MAP[focusSeatId]
      if (targetSeat) {
        const [tx, ty, tz] = targetSeat.position
        light.position.x = THREE.MathUtils.lerp(light.position.x, tx, lerpRate)
        light.position.y = THREE.MathUtils.lerp(light.position.y, ty + 1.05, lerpRate)
        light.position.z = THREE.MathUtils.lerp(light.position.z, tz - 0.15, lerpRate)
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
        distance={3.6}
        decay={1.8}
        position={[0, 2.2, 3.0]}
      />

      {SEATS.map((seat) => {
        const isBooked = bookedSeatIds.includes(seat.id)
        const isSelected = selectedSeatIds.includes(seat.id)
        const isActive = activeSeatId === seat.id && isSelected
        const isHovered = hoveredSeatId === seat.id && !isBooked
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
            onPointerDown={handlePointerDown}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          />
        )
      })}
    </group>
  )
}
