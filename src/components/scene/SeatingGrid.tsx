import { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { SEATS, SEAT_MAP } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { interactionState } from '../../three/interactionState'
import { getSharedSeatMaterials } from '../../three/seatResources'
import { ReclinerSeat } from './ReclinerSeat'

const DRAG_THRESHOLD_PX = 5

export function SeatingGrid() {
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null)
  const accentLightRef = useRef<THREE.PointLight>(null)

  useEffect(() => {
    const unsubscribe = useCinemaStore.subscribe((state, prevState) => {
      if (state.viewMode === 'seat' && prevState.viewMode !== 'seat') {
        document.body.style.cursor = 'auto'
        if (state.hoveredSeatId !== null) {
          useCinemaStore.getState().setHoveredSeat(null)
        }
      }
    })
    return () => {
      unsubscribe()
      document.body.style.cursor = 'auto'
    }
  }, [])

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handlePointerOver = useCallback(
    (seatId: string, e: ThreeEvent<PointerEvent>) => {
      const state = useCinemaStore.getState()
      if (
        interactionState.isOrbitDragging ||
        state.isTransitioningCamera ||
        state.viewMode === 'seat'
      ) {
        return
      }
      e.stopPropagation()
      if (state.bookedSeatIds.includes(seatId)) {
        document.body.style.cursor = 'auto'
        if (state.hoveredSeatId !== null) state.setHoveredSeat(null)
        return
      }
      document.body.style.cursor = 'pointer'
      if (state.hoveredSeatId !== seatId) state.setHoveredSeat(seatId)
    },
    [],
  )

  const handlePointerOut = useCallback(
    (seatId: string, e: ThreeEvent<PointerEvent>) => {
      const state = useCinemaStore.getState()
      if (
        interactionState.isOrbitDragging ||
        state.isTransitioningCamera ||
        state.viewMode === 'seat'
      ) {
        return
      }
      e.stopPropagation()
      document.body.style.cursor = 'auto'
      if (state.hoveredSeatId === seatId) {
        state.setHoveredSeat(null)
      }
    },
    [],
  )

  const handleClick = useCallback((seatId: string, e: ThreeEvent<MouseEvent>) => {
    const state = useCinemaStore.getState()
    if (state.viewMode === 'seat' || state.isTransitioningCamera) return
    e.stopPropagation()
    const start = pointerDownPosRef.current
    if (start) {
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y)
      if (dist > DRAG_THRESHOLD_PX) {
        return
      }
    }
    if (state.bookedSeatIds.includes(seatId)) return
    state.toggleSelectSeat(seatId)
  }, [])

  const handleDoubleClick = useCallback((seatId: string, e: ThreeEvent<MouseEvent>) => {
    const state = useCinemaStore.getState()
    if (
      state.viewMode === 'seat' ||
      state.isTransitioningCamera ||
      state.bookedSeatIds.includes(seatId)
    ) {
      return
    }
    e.stopPropagation()
    if (!state.selectedSeatIds.includes(seatId)) {
      state.toggleSelectSeat(seatId)
    }
    state.setActiveSeat(seatId)
    state.enterSeatView(seatId)
  }, [])

  // Shared single movable amber accent PointLight (zero React re-renders, clamped damp)
  useFrame((_, delta) => {
    const light = accentLightRef.current
    if (!light) return

    const dt = Math.min(delta, 0.05)
    const state = useCinemaStore.getState()

    let focusSeatId: string | null = null
    let targetIntensity = 0

    if (state.activeSeatId && state.selectedSeatIds.includes(state.activeSeatId)) {
      focusSeatId = state.activeSeatId
      targetIntensity = state.lightsDimmed ? 0.9 : 1.4
    } else if (state.selectedSeatIds.length > 0) {
      focusSeatId = state.selectedSeatIds[state.selectedSeatIds.length - 1]
      targetIntensity = state.lightsDimmed ? 0.9 : 1.4
    } else if (
      state.viewMode === 'overview' &&
      state.hoveredSeatId &&
      !state.bookedSeatIds.includes(state.hoveredSeatId)
    ) {
      focusSeatId = state.hoveredSeatId
      targetIntensity = 1.0
    }

    if (focusSeatId) {
      const targetSeat = SEAT_MAP[focusSeatId]
      if (targetSeat) {
        const [tx, ty, tz] = targetSeat.position
        light.position.x = THREE.MathUtils.damp(light.position.x, tx, 8, dt)
        light.position.y = THREE.MathUtils.damp(light.position.y, ty + 1.55, 8, dt)
        light.position.z = THREE.MathUtils.damp(light.position.z, tz - 0.65, 8, dt)
      }
    }

    light.intensity = THREE.MathUtils.damp(light.intensity, targetIntensity, 8, dt)

    // Smoothly dim the single shared courtesy armrest pin material across all 72 seats
    const courtesyPin = getSharedSeatMaterials().courtesyPin
    const pinTarget = state.lightsDimmed ? 0.25 : 0.45
    courtesyPin.emissiveIntensity = THREE.MathUtils.damp(
      courtesyPin.emissiveIntensity,
      pinTarget,
      3.0,
      dt,
    )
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

      {SEATS.map((seat) => (
        <ReclinerSeat
          key={seat.id}
          seat={seat}
          onPointerDown={handlePointerDown}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
        />
      ))}
    </group>
  )
}
