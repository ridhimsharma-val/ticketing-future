import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SEAT_EYE_HEIGHT, type SeatData } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { createLeatherTextures } from '../../three/textures'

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

interface SharedSeatGeometries {
  plinth: THREE.BoxGeometry
  riserSkirt: THREE.BoxGeometry
  plinthTrim: THREE.BoxGeometry
  armrestBody: RoundedBoxGeometry
  armrestPad: RoundedBoxGeometry
  cupWell: THREE.CylinderGeometry
  cupRing: THREE.TorusGeometry
  reclineButton: RoundedBoxGeometry
  seatPan: RoundedBoxGeometry
  thighBolster: RoundedBoxGeometry
  legRest: RoundedBoxGeometry
  backSideLobe: RoundedBoxGeometry
  backCenterLobe: RoundedBoxGeometry
  backSeam: THREE.BoxGeometry
  lumbarRoll: RoundedBoxGeometry
  headrest: RoundedBoxGeometry
  rearShell: RoundedBoxGeometry
  rearKickpanel: RoundedBoxGeometry
  rearTrim: THREE.BoxGeometry
}

interface SharedSeatMaterials {
  metalBase: THREE.MeshStandardMaterial
  armrestShell: THREE.MeshStandardMaterial
  armrestPad: THREE.MeshStandardMaterial
  cupWell: THREE.MeshStandardMaterial
  brassTrim: THREE.MeshStandardMaterial
  rearBronzeTrim: THREE.MeshStandardMaterial
  reclineBtn: THREE.MeshStandardMaterial
  seamDark: THREE.MeshStandardMaterial
  kickpanel: THREE.MeshStandardMaterial
}

let cachedGeoms: SharedSeatGeometries | null = null
let cachedMats: SharedSeatMaterials | null = null

function getSharedSeatGeometries(): SharedSeatGeometries {
  if (cachedGeoms) return cachedGeoms

  cachedGeoms = {
    plinth: new THREE.BoxGeometry(0.66, 0.036, 0.62),
    riserSkirt: new THREE.BoxGeometry(0.5, 0.25, 0.48),
    plinthTrim: new THREE.BoxGeometry(0.52, 0.018, 0.02),
    armrestBody: new RoundedBoxGeometry(0.17, 0.6, 0.72, 3, 0.028),
    armrestPad: new RoundedBoxGeometry(0.155, 0.042, 0.42, 3, 0.018),
    cupWell: new THREE.CylinderGeometry(0.036, 0.033, 0.018, 20),
    cupRing: new THREE.TorusGeometry(0.04, 0.0055, 10, 24),
    reclineButton: new RoundedBoxGeometry(0.012, 0.028, 0.068, 2, 0.006),
    seatPan: new RoundedBoxGeometry(0.54, 0.195, 0.56, 4, 0.06),
    thighBolster: new RoundedBoxGeometry(0.53, 0.13, 0.165, 4, 0.056),
    legRest: new RoundedBoxGeometry(0.52, 0.28, 0.115, 3, 0.044),
    backSideLobe: new RoundedBoxGeometry(0.184, 0.52, 0.178, 4, 0.066),
    backCenterLobe: new RoundedBoxGeometry(0.188, 0.52, 0.158, 4, 0.062),
    backSeam: new THREE.BoxGeometry(0.018, 0.47, 0.026),
    lumbarRoll: new RoundedBoxGeometry(0.52, 0.14, 0.172, 4, 0.058),
    headrest: new RoundedBoxGeometry(0.52, 0.22, 0.188, 4, 0.076),
    rearShell: new RoundedBoxGeometry(0.56, 0.7, 0.085, 3, 0.036),
    rearKickpanel: new RoundedBoxGeometry(0.49, 0.36, 0.03, 2, 0.012),
    rearTrim: new THREE.BoxGeometry(0.48, 0.012, 0.012),
  }
  return cachedGeoms
}

function getSharedSeatMaterials(): SharedSeatMaterials {
  if (cachedMats) return cachedMats
  const leatherTex = createLeatherTextures()

  cachedMats = {
    metalBase: new THREE.MeshStandardMaterial({
      color: '#18161A',
      metalness: 0.65,
      roughness: 0.45,
    }),
    armrestShell: new THREE.MeshStandardMaterial({
      color: '#232026',
      roughness: 0.62,
      metalness: 0.12,
    }),
    armrestPad: new THREE.MeshStandardMaterial({
      color: '#28232B',
      bumpMap: leatherTex.bumpMap,
      bumpScale: 0.005,
      roughnessMap: leatherTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.06,
    }),
    cupWell: new THREE.MeshStandardMaterial({
      color: '#0D0C0F',
      roughness: 0.85,
      metalness: 0.2,
    }),
    brassTrim: new THREE.MeshStandardMaterial({
      color: '#B59460',
      metalness: 0.85,
      roughness: 0.28,
    }),
    rearBronzeTrim: new THREE.MeshStandardMaterial({
      color: '#4A3B2C',
      metalness: 0.45,
      roughness: 0.55,
    }),
    reclineBtn: new THREE.MeshStandardMaterial({
      color: '#8D8782',
      metalness: 0.86,
      roughness: 0.24,
    }),
    seamDark: new THREE.MeshStandardMaterial({
      color: '#15080A',
      roughness: 0.92,
      metalness: 0.02,
    }),
    kickpanel: new THREE.MeshStandardMaterial({
      color: '#1D1A20',
      roughness: 0.78,
      metalness: 0.14,
    }),
  }
  return cachedMats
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

  // Precomputed seat eye position for zero-allocation distance checks in useFrame
  const eyePos = useMemo(
    () => new THREE.Vector3(seat.position[0], seat.position[1] + SEAT_EYE_HEIGHT, seat.position[2] + 0.02),
    [seat.position],
  )

  // MeshStandardMaterial (no clearcoat shader overhead across ~700 sub-meshes!)
  const leatherMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#6A1E25',
        emissive: '#1E060A',
        emissiveIntensity: 0.14,
        bumpMap: leatherTex.bumpMap,
        bumpScale: 0.009,
        roughnessMap: leatherTex.roughnessMap,
        roughness: 0.72,
        metalness: 0.08,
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

  // Zero React re-renders: read store state directly inside useFrame with clamped damp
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

    // Ref-only backrest visibility hysteresis for seated 360° POV (zero mid-tween re-renders)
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

      {/* 4. Reclined 3-Channel Tufted Backrest, Rolled Headrest & Clean Rear Shell */}
      <group
        ref={backGroupRef}
        position={[0, 0.42, 0.21]}
        rotation={[0.21, 0, 0]}
      >
        <mesh
          geometry={geoms.backSideLobe}
          material={leatherMat}
          position={[-0.184, 0.27, -0.008]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.backSideLobe}
          material={leatherMat}
          position={[0.184, 0.27, -0.008]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.backCenterLobe}
          material={leatherMat}
          position={[0, 0.27, 0.015]}
          receiveShadow
        />
        <mesh
          geometry={geoms.backSeam}
          material={sharedMats.seamDark}
          position={[-0.094, 0.27, -0.04]}
        />
        <mesh
          geometry={geoms.backSeam}
          material={sharedMats.seamDark}
          position={[0.094, 0.27, -0.04]}
        />
        <mesh
          geometry={geoms.lumbarRoll}
          material={leatherMat}
          position={[0, 0.062, -0.022]}
          receiveShadow
        />
        <mesh
          geometry={geoms.headrest}
          material={leatherMat}
          position={[0, 0.625, -0.036]}
          rotation={[-0.16, 0, 0]}
          castShadow
          receiveShadow
        />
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
