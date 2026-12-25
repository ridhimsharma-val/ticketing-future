import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { HighlightedTier, SeatData } from '../../data/cinema'
import { createLeatherTextures } from '../../three/textures'

// Shared color constants (zero allocations in useFrame)
const COL_IDLE = new THREE.Color('#6B2229')
const EMI_IDLE = new THREE.Color('#1A0508')

const COL_HOVER = new THREE.Color('#9C3A28')
const EMI_HOVER = new THREE.Color('#D46B1E')

const COL_SELECTED = new THREE.Color('#F5A623')
const EMI_SELECTED = new THREE.Color('#FF951A')

const COL_BOOKED = new THREE.Color('#2E2A30')
const EMI_NONE = new THREE.Color('#000000')

const COL_TIER_BOOST = new THREE.Color('#9E4246')
const EMI_TIER_BOOST = new THREE.Color('#F0A97A')

const COL_TIER_DIM = new THREE.Color('#3A161A')
const EMI_TIER_DIM = new THREE.Color('#120406')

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
  seatPlaque: THREE.BoxGeometry
}

interface SharedSeatMaterials {
  metalBase: THREE.MeshStandardMaterial
  armrestShell: THREE.MeshStandardMaterial
  armrestPad: THREE.MeshPhysicalMaterial
  cupWell: THREE.MeshStandardMaterial
  brassTrim: THREE.MeshStandardMaterial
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
    armrestPad: new RoundedBoxGeometry(0.155, 0.042, 0.42, 2, 0.018),
    cupWell: new THREE.CylinderGeometry(0.036, 0.033, 0.018, 20),
    cupRing: new THREE.TorusGeometry(0.04, 0.0055, 10, 24),
    reclineButton: new RoundedBoxGeometry(0.012, 0.028, 0.068, 2, 0.006),
    seatPan: new RoundedBoxGeometry(0.54, 0.19, 0.56, 3, 0.055),
    thighBolster: new RoundedBoxGeometry(0.53, 0.125, 0.16, 3, 0.052),
    legRest: new RoundedBoxGeometry(0.52, 0.28, 0.11, 3, 0.042),
    backSideLobe: new RoundedBoxGeometry(0.188, 0.52, 0.155, 3, 0.055),
    backCenterLobe: new RoundedBoxGeometry(0.195, 0.52, 0.135, 3, 0.052),
    backSeam: new THREE.BoxGeometry(0.014, 0.46, 0.02),
    lumbarRoll: new RoundedBoxGeometry(0.52, 0.13, 0.15, 3, 0.05),
    headrest: new RoundedBoxGeometry(0.52, 0.21, 0.165, 3, 0.068),
    rearShell: new RoundedBoxGeometry(0.56, 0.7, 0.085, 3, 0.036),
    rearKickpanel: new RoundedBoxGeometry(0.49, 0.36, 0.03, 2, 0.012),
    rearTrim: new THREE.BoxGeometry(0.48, 0.012, 0.016),
    seatPlaque: new THREE.BoxGeometry(0.11, 0.032, 0.008),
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
    armrestPad: new THREE.MeshPhysicalMaterial({
      color: '#28232B',
      bumpMap: leatherTex.bumpMap,
      bumpScale: 0.005,
      roughnessMap: leatherTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
      clearcoat: 0.18,
      clearcoatRoughness: 0.46,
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
    reclineBtn: new THREE.MeshStandardMaterial({
      color: '#8D8782',
      metalness: 0.86,
      roughness: 0.24,
    }),
    seamDark: new THREE.MeshStandardMaterial({
      color: '#1B0E11',
      roughness: 0.9,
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
  isBooked: boolean
  isSelected: boolean
  isActive: boolean
  isHovered: boolean
  highlightedTier: HighlightedTier
  lightsDimmed: boolean
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void
  onPointerOver: (seatId: string, isBooked: boolean, e: ThreeEvent<PointerEvent>) => void
  onPointerOut: (seatId: string, e: ThreeEvent<PointerEvent>) => void
  onClick: (seatId: string, isBooked: boolean, e: ThreeEvent<MouseEvent>) => void
}

function ReclinerSeatComponent({
  seat,
  isBooked,
  isSelected,
  isActive,
  isHovered,
  highlightedTier,
  lightsDimmed,
  onPointerDown,
  onPointerOver,
  onPointerOut,
  onClick,
}: ReclinerSeatProps) {
  const geoms = useMemo(() => getSharedSeatGeometries(), [])
  const sharedMats = useMemo(() => getSharedSeatMaterials(), [])
  const leatherTex = useMemo(() => createLeatherTextures(), [])

  const leatherMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#6B2229',
        emissive: '#1A0508',
        emissiveIntensity: 0.12,
        bumpMap: leatherTex.bumpMap,
        bumpScale: 0.0085,
        roughnessMap: leatherTex.roughnessMap,
        roughness: 0.85,
        metalness: 0.03,
        clearcoat: 0.22,
        clearcoatRoughness: 0.44,
      }),
    [leatherTex],
  )

  const leatherMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null)
  const initializedRef = useRef(false)

  useEffect(() => {
    const mat = leatherMat
    leatherMatRef.current = mat
    return () => {
      mat.dispose()
    }
  }, [leatherMat])

  useFrame((_, delta) => {
    const mat = leatherMatRef.current
    if (!mat) return

    let targetColor = COL_IDLE
    let targetEmissive = EMI_IDLE
    let targetEmissiveIntensity = lightsDimmed ? 0.07 : 0.12
    let targetRoughness = 0.85
    let targetClearcoat = 0.22

    if (isBooked) {
      targetColor = COL_BOOKED
      targetEmissive = EMI_NONE
      targetEmissiveIntensity = 0.0
      targetRoughness = 0.92
      targetClearcoat = 0.05
    } else if (isSelected || isActive) {
      targetColor = COL_SELECTED
      targetEmissive = EMI_SELECTED
      targetEmissiveIntensity = lightsDimmed ? 0.52 : 0.78
      targetRoughness = 0.74
      targetClearcoat = 0.3
    } else if (isHovered) {
      targetColor = COL_HOVER
      targetEmissive = EMI_HOVER
      targetEmissiveIntensity = lightsDimmed ? 0.26 : 0.38
      targetRoughness = 0.78
      targetClearcoat = 0.28
    } else if (highlightedTier !== 'all') {
      if (seat.tier === highlightedTier) {
        targetColor = COL_TIER_BOOST
        targetEmissive = EMI_TIER_BOOST
        targetEmissiveIntensity = lightsDimmed ? 0.16 : 0.24
        targetRoughness = 0.8
        targetClearcoat = 0.26
      } else {
        targetColor = COL_TIER_DIM
        targetEmissive = EMI_TIER_DIM
        targetEmissiveIntensity = 0.02
        targetRoughness = 0.9
        targetClearcoat = 0.14
      }
    }

    const alpha = initializedRef.current ? Math.min(1, delta * 9.0) : 1
    initializedRef.current = true
    mat.color.lerp(targetColor, alpha)
    mat.emissive.lerp(targetEmissive, alpha)
    mat.emissiveIntensity = THREE.MathUtils.lerp(
      mat.emissiveIntensity,
      targetEmissiveIntensity,
      alpha,
    )
    mat.roughness = THREE.MathUtils.lerp(mat.roughness, targetRoughness, alpha)
    mat.clearcoat = THREE.MathUtils.lerp(mat.clearcoat, targetClearcoat, alpha)
  })

  return (
    <group
      name={`seat-${seat.id}`}
      position={seat.position}
      onPointerDown={onPointerDown}
      onPointerOver={(e) => onPointerOver(seat.id, isBooked, e)}
      onPointerOut={(e) => onPointerOut(seat.id, e)}
      onClick={(e) => onClick(seat.id, isBooked, e)}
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
        receiveShadow
      />
      <mesh
        geometry={geoms.plinthTrim}
        material={sharedMats.brassTrim}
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
            {/* Dual recessed circular cup holders on front deck */}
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

      {/* Metallic pill-shaped recline control button bezel on inner wall of right armrest */}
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
      <group position={[0, 0.42, 0.21]} rotation={[0.21, 0, 0]}>
        {/* Outer left & right plush bolster lobes */}
        <mesh
          geometry={geoms.backSideLobe}
          material={leatherMat}
          position={[-0.18, 0.27, 0.005]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.backSideLobe}
          material={leatherMat}
          position={[0.18, 0.27, 0.005]}
          castShadow
          receiveShadow
        />
        {/* Recessed center lumbar channel */}
        <mesh
          geometry={geoms.backCenterLobe}
          material={leatherMat}
          position={[0, 0.27, 0.022]}
          receiveShadow
        />
        {/* Stitched seam grooves separating quilted channels */}
        <mesh
          geometry={geoms.backSeam}
          material={sharedMats.seamDark}
          position={[-0.092, 0.27, -0.032]}
        />
        <mesh
          geometry={geoms.backSeam}
          material={sharedMats.seamDark}
          position={[0.092, 0.27, -0.032]}
        />
        {/* Lower lumbar tuck roll */}
        <mesh
          geometry={geoms.lumbarRoll}
          material={leatherMat}
          position={[0, 0.06, -0.01]}
          receiveShadow
        />

        {/* Wide plush rolled headrest pillow tilted slightly forward toward -Z */}
        <mesh
          geometry={geoms.headrest}
          material={leatherMat}
          position={[0, 0.625, -0.028]}
          rotation={[-0.14, 0, 0]}
          castShadow
          receiveShadow
        />

        {/* Clean Rear Upholstered Shell (+Z face for 360° POV & overhead rear view) */}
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
          receiveShadow
        />
        <mesh
          geometry={geoms.rearTrim}
          material={sharedMats.brassTrim}
          position={[0, 0.41, 0.134]}
        />
        {/* Subtle brushed-bronze seat plaque accent near upper backrest rear edge */}
        <mesh
          geometry={geoms.seatPlaque}
          material={sharedMats.brassTrim}
          position={[0, 0.57, 0.134]}
        />
      </group>
    </group>
  )
}

export const ReclinerSeat = memo(ReclinerSeatComponent)
