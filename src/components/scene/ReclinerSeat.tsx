import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { SEAT_EYE_HEIGHT, type SeatData } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { createLeatherTextures } from '../../three/textures'
import {
  getSharedSeatGeometries,
  getSharedSeatMaterials,
} from '../../three/seatResources'

// Rich, saturated ACES-calibrated leather palettes
const COL_IDLE = new THREE.Color('#6A1E25')
const EMI_IDLE = new THREE.Color('#1E060A')

const COL_HOVER = new THREE.Color('#A83E14')
const EMI_HOVER = new THREE.Color('#C24E10')

const COL_SELECTED = new THREE.Color('#BF520E')
const EMI_SELECTED = new THREE.Color('#A83B04')

const COL_BOOKED = new THREE.Color('#39343E')
const EMI_NONE = new THREE.Color('#000000')

const COL_TIER_BOOST = new THREE.Color('#8E2E36')
const EMI_TIER_BOOST = new THREE.Color('#B85538')

const COL_TIER_DIM = new THREE.Color('#321418')
const EMI_TIER_DIM = new THREE.Color('#080204')

function dampColor(current: THREE.Color, target: THREE.Color, lambda: number, dt: number) {
  current.lerp(target, 1 - Math.exp(-lambda * dt))
}

export interface ReclinerSeatProps {
  seat: SeatData
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void
  onPointerOver: (seatId: string, e: ThreeEvent<PointerEvent>) => void
  onPointerOut: (seatId: string, e: ThreeEvent<PointerEvent>) => void
  onClick: (seatId: string, e: ThreeEvent<MouseEvent>) => void
  onDoubleClick: (seatId: string, e: ThreeEvent<MouseEvent>) => void
}

function ReclinerSeatComponent({
  seat,
  onPointerDown,
  onPointerOver,
  onPointerOut,
  onClick,
  onDoubleClick,
}: ReclinerSeatProps) {
  const geoms = useMemo(() => getSharedSeatGeometries(), [])
  const sharedMats = useMemo(() => getSharedSeatMaterials(), [])
  const leatherTex = useMemo(() => createLeatherTextures(), [])

  const eyePos = useMemo(
    () =>
      new THREE.Vector3(
        seat.position[0],
        seat.position[1] + SEAT_EYE_HEIGHT,
        seat.position[2] + 0.02,
      ),
    [seat.position],
  )

  const leatherMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#6A1E25',
        emissive: '#1E060A',
        emissiveIntensity: 0.14,
        bumpMap: leatherTex.bumpMap,
        bumpScale: 0.0095,
        roughnessMap: leatherTex.roughnessMap,
        roughness: 0.72,
        metalness: 0.12,
      }),
    [leatherTex],
  )

  const leatherMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const backGroupRef = useRef<THREE.Group>(null)
  const initializedRef = useRef(false)

  useEffect(() => {
    const mat = leatherMat
    leatherMatRef.current = mat
    return () => {
      mat.dispose()
    }
  }, [leatherMat])

  useFrame((frameState, delta) => {
    const mat = leatherMatRef.current
    if (!mat) return

    const dt = Math.min(delta, 0.05)
    const state = useCinemaStore.getState()
    const isBooked = state.bookedSeatIds.includes(seat.id)
    const isSelected = state.selectedSeatIds.includes(seat.id)
    const isActive = state.activeSeatId === seat.id && isSelected
    const isHovered = state.viewMode === 'overview' && state.hoveredSeatId === seat.id && !isBooked
    const { highlightedTier, lightsDimmed } = state

    let targetColor = COL_IDLE
    let targetEmissive = EMI_IDLE
    let targetEmissiveIntensity = lightsDimmed ? 0.06 : 0.14
    let targetRoughness = 0.72

    if (isBooked) {
      targetColor = COL_BOOKED
      targetEmissive = EMI_NONE
      targetEmissiveIntensity = 0.0
      targetRoughness = 0.88
    } else if (isSelected || isActive) {
      targetColor = COL_SELECTED
      targetEmissive = EMI_SELECTED
      targetEmissiveIntensity = lightsDimmed ? 0.3 : 0.24
      targetRoughness = 0.68
    } else if (isHovered) {
      targetColor = COL_HOVER
      targetEmissive = EMI_HOVER
      targetEmissiveIntensity = 0.2
      targetRoughness = 0.7
    } else if (highlightedTier !== 'all') {
      if (seat.tier === highlightedTier) {
        targetColor = COL_TIER_BOOST
        targetEmissive = EMI_TIER_BOOST
        targetEmissiveIntensity = lightsDimmed ? 0.06 : 0.08
        targetRoughness = 0.72
      } else {
        targetColor = COL_TIER_DIM
        targetEmissive = EMI_TIER_DIM
        targetEmissiveIntensity = 0.01
        targetRoughness = 0.84
      }
    }

    if (!initializedRef.current) {
      initializedRef.current = true
      mat.color.copy(targetColor)
      mat.emissive.copy(targetEmissive)
      mat.emissiveIntensity = targetEmissiveIntensity
      mat.roughness = targetRoughness
    } else {
      dampColor(mat.color, targetColor, 9, dt)
      dampColor(mat.emissive, targetEmissive, 9, dt)
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        targetEmissiveIntensity,
        9,
        dt,
      )
      mat.roughness = THREE.MathUtils.damp(mat.roughness, targetRoughness, 9, dt)
    }

    const backGroup = backGroupRef.current
    if (backGroup) {
      const isOccupiedTarget =
        state.activeSeatId === seat.id &&
        (state.viewMode === 'seat' || state.isTransitioningCamera)
      if (isOccupiedTarget) {
        const dist = frameState.camera.position.distanceTo(eyePos)
        if (backGroup.visible && dist < 0.48) {
          backGroup.visible = false
        } else if (!backGroup.visible && dist > 0.55) {
          backGroup.visible = true
        }
      } else if (!backGroup.visible) {
        backGroup.visible = true
      }
    }
  })

  return (
    <group
      name={`seat-${seat.id}`}
      position={seat.position}
      onPointerDown={onPointerDown}
      onPointerOver={(e) => onPointerOver(seat.id, e)}
      onPointerOut={(e) => onPointerOut(seat.id, e)}
      onClick={(e) => onClick(seat.id, e)}
      onDoubleClick={(e) => onDoubleClick(seat.id, e)}
    >
      {/* 1. Pedestal Base (flush to local y = 0) */}
      <mesh
        geometry={geoms.plinth}
        material={sharedMats.metalBase}
        position={[0, 0.018, 0.02]}
        receiveShadow
      />
      <mesh
        geometry={geoms.riserSkirt}
        material={sharedMats.metalBase}
        position={[0, 0.16, 0.05]}
      />
      <mesh
        geometry={geoms.plinthTrim}
        material={sharedMats.rearBronzeTrim}
        position={[0, 0.05, 0.305]}
      />

      {/* 2. Left & Right Armrest Consoles with Dual Recessed Cup Holders */}
      {([-1, 1] as const).map((side) => {
        const armX = side * 0.355
        return (
          <group key={`arm-${side}`}>
            <mesh
              geometry={geoms.armrestBody}
              material={sharedMats.armrestShell}
              position={[armX, 0.3, 0.0]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={geoms.armrestPad}
              material={sharedMats.armrestPad}
              position={[armX, 0.608, 0.12]}
              receiveShadow
            />
            {([-0.275, -0.155] as const).map((cupZ) => (
              <group key={`cup-${side}-${cupZ}`} position={[armX, 0.6, cupZ]}>
                <mesh
                  geometry={geoms.cupWell}
                  material={sharedMats.cupWell}
                  position={[0, -0.004, 0]}
                />
                <mesh
                  geometry={geoms.cupRing}
                  material={sharedMats.brassTrim}
                  position={[0, 0.004, 0]}
                  rotation={[Math.PI * 0.5, 0, 0]}
                />
              </group>
            ))}
          </group>
        )
      })}

      {/* Metallic pill-shaped recline control button bezel */}
      <mesh
        geometry={geoms.reclineButton}
        material={sharedMats.reclineBtn}
        position={[0.268, 0.5, -0.12]}
      />

      {/* 3. Contoured Seat Cushion, Thigh Bolster & Angled Footrest Apron (facing -Z) */}
      <mesh
        geometry={geoms.seatPan}
        material={leatherMat}
        position={[0, 0.4, -0.02]}
        rotation={[0.07, 0, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={geoms.thighBolster}
        material={leatherMat}
        position={[0, 0.415, -0.28]}
        rotation={[0.16, 0, 0]}
        receiveShadow
      />
      <mesh
        geometry={geoms.legRest}
        material={leatherMat}
        position={[0, 0.23, -0.355]}
        rotation={[-0.22, 0, 0]}
        receiveShadow
      />

      {/* 4. Reclined 4-Pillow Horizontal Stacked Backrest & Clean Rear Shell */}
      <group
        ref={backGroupRef}
        position={[0, 0.42, 0.21]}
        rotation={[0.21, 0, 0]}
      >
        {/* 4. Lumbar Support Roll (tucked cleanly into seat pan crease) */}
        <mesh
          geometry={geoms.lumbarPillow}
          material={leatherMat}
          position={[0, 0.085, -0.022]}
          receiveShadow
        />
        {/* Horizontal seam crease between Lumbar & Mid Back */}
        <mesh
          geometry={geoms.hSeam}
          material={sharedMats.seamDark}
          position={[0, 0.162, -0.044]}
        />

        {/* 3. Mid Back Pillow (deeper plush curve) */}
        <mesh
          geometry={geoms.midBackPillow}
          material={leatherMat}
          position={[0, 0.242, -0.012]}
          castShadow
          receiveShadow
        />
        {/* Horizontal seam crease between Mid & Upper Back */}
        <mesh
          geometry={geoms.hSeam}
          material={sharedMats.seamDark}
          position={[0, 0.328, -0.036]}
        />

        {/* 2. Upper Back Pillow */}
        <mesh
          geometry={geoms.upperBackPillow}
          material={leatherMat}
          position={[0, 0.415, -0.006]}
          castShadow
          receiveShadow
        />
        {/* Horizontal seam crease between Upper Back & Headrest */}
        <mesh
          geometry={geoms.hSeam}
          material={sharedMats.seamDark}
          position={[0, 0.502, -0.04]}
        />

        {/* 1. Top Rolled Headrest Cushion (tilted proud forward toward -Z) */}
        <mesh
          geometry={geoms.headrestPillow}
          material={leatherMat}
          position={[0, 0.608, -0.036]}
          rotation={[-0.16, 0, 0]}
          castShadow
          receiveShadow
        />

        {/* Clean Rear Upholstered Shell (+Z face) */}
        <mesh
          geometry={geoms.rearShell}
          material={leatherMat}
          position={[0, 0.34, 0.09]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.rearKickpanel}
          material={sharedMats.kickpanel}
          position={[0, 0.2, 0.125]}
        />
        <mesh
          geometry={geoms.rearTrim}
          material={sharedMats.rearBronzeTrim}
          position={[0, 0.41, 0.132]}
        />
      </group>
    </group>
  )
}

export const ReclinerSeat = memo(ReclinerSeatComponent)
