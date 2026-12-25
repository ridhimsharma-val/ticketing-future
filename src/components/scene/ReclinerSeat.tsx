import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { HighlightedTier, SeatData } from '../../data/cinema'
import { createLeatherTextures } from '../../three/textures'

// Rich, saturated ACES-calibrated leather palettes (no lemon-yellow / peach blowout)
const COL_IDLE = new THREE.Color('#6A1E25')
const EMI_IDLE = new THREE.Color('#1E060A')

const COL_HOVER = new THREE.Color('#B44416')
const EMI_HOVER = new THREE.Color('#D95D14')

const COL_SELECTED = new THREE.Color('#D96A10')
const EMI_SELECTED = new THREE.Color('#C84B08')

const COL_BOOKED = new THREE.Color('#39343E')
const EMI_NONE = new THREE.Color('#000000')

const COL_TIER_BOOST = new THREE.Color('#9A343B')
const EMI_TIER_BOOST = new THREE.Color('#D9754E')

const COL_TIER_DIM = new THREE.Color('#321418')
const EMI_TIER_DIM = new THREE.Color('#080204')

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
    // Plumper, deeper 3-channel tufted backrest lobes
    backSideLobe: new RoundedBoxGeometry(0.184, 0.52, 0.178, 4, 0.066),
    backCenterLobe: new RoundedBoxGeometry(0.188, 0.52, 0.158, 4, 0.062),
    backSeam: new THREE.BoxGeometry(0.018, 0.47, 0.026),
    lumbarRoll: new RoundedBoxGeometry(0.52, 0.14, 0.172, 4, 0.058),
    // Fuller forward-cradling rolled headrest pillow
    headrest: new RoundedBoxGeometry(0.52, 0.22, 0.188, 4, 0.076),
    rearShell: new RoundedBoxGeometry(0.56, 0.7, 0.085, 3, 0.036),
    rearKickpanel: new RoundedBoxGeometry(0.49, 0.36, 0.03, 2, 0.012),
    rearTrim: new THREE.BoxGeometry(0.48, 0.012, 0.012),
    // Subtle matte dark-bronze flush rear plaque
    seatPlaque: new THREE.BoxGeometry(0.15, 0.024, 0.005),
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
  isBooked: boolean
  isSelected: boolean
  isActive: boolean
  isHovered: boolean
  highlightedTier: HighlightedTier
  lightsDimmed: boolean
  hideBackForSeatedCamera?: boolean
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void
  onPointerOver: (seatId: string, isBooked: boolean, e: ThreeEvent<PointerEvent>) => void
  onPointerOut: (seatId: string, e: ThreeEvent<PointerEvent>) => void
  onClick: (seatId: string, isBooked: boolean, e: ThreeEvent<MouseEvent>) => void
  onDoubleClick: (seatId: string, isBooked: boolean, e: ThreeEvent<MouseEvent>) => void
}

function ReclinerSeatComponent({
  seat,
  isBooked,
  isSelected,
  isActive,
  isHovered,
  highlightedTier,
  lightsDimmed,
  hideBackForSeatedCamera = false,
  onPointerDown,
  onPointerOver,
  onPointerOut,
  onClick,
  onDoubleClick,
}: ReclinerSeatProps) {
  const geoms = useMemo(() => getSharedSeatGeometries(), [])
  const sharedMats = useMemo(() => getSharedSeatMaterials(), [])
  const leatherTex = useMemo(() => createLeatherTextures(), [])

  const leatherMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#6A1E25',
        emissive: '#1E060A',
        emissiveIntensity: 0.14,
        bumpMap: leatherTex.bumpMap,
        bumpScale: 0.009,
        roughnessMap: leatherTex.roughnessMap,
        roughness: 0.86,
        metalness: 0.02,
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
    let targetEmissiveIntensity = lightsDimmed ? 0.06 : 0.14
    let targetRoughness = 0.86
    let targetClearcoat = 0.22

    if (isBooked) {
      targetColor = COL_BOOKED
      targetEmissive = EMI_NONE
      targetEmissiveIntensity = 0.0
      targetRoughness = 0.9
      targetClearcoat = 0.06
    } else if (isSelected || isActive) {
      targetColor = COL_SELECTED
      targetEmissive = EMI_SELECTED
      targetEmissiveIntensity = lightsDimmed ? 0.34 : 0.3
      targetRoughness = 0.78
      targetClearcoat = 0.26
    } else if (isHovered) {
      targetColor = COL_HOVER
      targetEmissive = EMI_HOVER
      targetEmissiveIntensity = 0.24
      targetRoughness = 0.8
      targetClearcoat = 0.25
    } else if (highlightedTier !== 'all') {
      if (seat.tier === highlightedTier) {
        targetColor = COL_TIER_BOOST
        targetEmissive = EMI_TIER_BOOST
        targetEmissiveIntensity = lightsDimmed ? 0.12 : 0.16
        targetRoughness = 0.82
        targetClearcoat = 0.24
      } else {
        targetColor = COL_TIER_DIM
        targetEmissive = EMI_TIER_DIM
        targetEmissiveIntensity = 0.02
        targetRoughness = 0.9
        targetClearcoat = 0.12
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
      onDoubleClick={(e) => onDoubleClick(seat.id, isBooked, e)}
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
      {/* Hidden only for the currently occupied seat once settled in 360° POV */}
      <group
        position={[0, 0.42, 0.21]}
        rotation={[0.21, 0, 0]}
        visible={!hideBackForSeatedCamera}
      >
        {/* Outer left & right plush bolster lobes */}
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
        {/* Recessed center lumbar channel */}
        <mesh
          geometry={geoms.backCenterLobe}
          material={leatherMat}
          position={[0, 0.27, 0.015]}
          receiveShadow
        />
        {/* Wider recessed dark stitched seam grooves separating quilted channels */}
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
        {/* Lower lumbar tuck roll */}
        <mesh
          geometry={geoms.lumbarRoll}
          material={leatherMat}
          position={[0, 0.062, -0.022]}
          receiveShadow
        />

        {/* Fuller plush rolled headrest pillow tilted slightly forward toward -Z */}
        <mesh
          geometry={geoms.headrest}
          material={leatherMat}
          position={[0, 0.625, -0.036]}
          rotation={[-0.16, 0, 0]}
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
          material={sharedMats.rearBronzeTrim}
          position={[0, 0.41, 0.132]}
        />
        {/* Subtle flush matte dark-bronze bar */}
        <mesh
          geometry={geoms.seatPlaque}
          material={sharedMats.rearBronzeTrim}
          position={[0, 0.565, 0.13]}
        />
      </group>
    </group>
  )
}

export const ReclinerSeat = memo(ReclinerSeatComponent)
