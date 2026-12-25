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

// Poltrona Frau / CinemaTech ACES-calibrated full-grain leather palette
const COL_IDLE = new THREE.Color('#681D24') // Deep Oxblood / Merlot
const EMI_IDLE = new THREE.Color('#1B0609')

const COL_HOVER = new THREE.Color('#9E3B16') // Warm saddle-copper
const EMI_HOVER = new THREE.Color('#BD4C0E')

const COL_SELECTED = new THREE.Color('#C45614') // Saturated cognac / burnt-amber
const EMI_SELECTED = new THREE.Color('#9A3A06')

const COL_BOOKED = new THREE.Color('#34303A') // Rich charcoal-espresso slate
const EMI_NONE = new THREE.Color('#000000')

const COL_TIER_BOOST = new THREE.Color('#8A2A32') // Warm ruby-burgundy
const EMI_TIER_BOOST = new THREE.Color('#A6482E')

const COL_TIER_DIM = new THREE.Color('#301318') // Deep claret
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

  // Only upholstery cushions animate state; walnut, brass, armrests & seams stay crisp dark luxury
  const leatherMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#681D24',
        emissive: '#1B0609',
        emissiveIntensity: 0.1,
        map: leatherTex.map,
        bumpMap: leatherTex.bumpMap,
        bumpScale: 0.011,
        roughnessMap: leatherTex.roughnessMap,
        roughness: 0.88,
        metalness: 0.12,
        envMapIntensity: 1.35,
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
    const isHovered = state.viewMode === 'overview' && state.hoveredSeatId === seat.id && !isBooked
    const { highlightedTier, lightsDimmed } = state

    let targetColor = COL_IDLE
    let targetEmissive = EMI_IDLE
    let targetEmissiveIntensity = lightsDimmed ? 0.05 : 0.1
    let targetRoughness = 0.88

    if (isBooked) {
      targetColor = COL_BOOKED
      targetEmissive = EMI_NONE
      targetEmissiveIntensity = 0.0
      targetRoughness = 0.94
    } else if (isSelected) {
      targetColor = COL_SELECTED
      targetEmissive = EMI_SELECTED
      targetEmissiveIntensity = lightsDimmed ? 0.26 : 0.2
      targetRoughness = 0.84
    } else if (isHovered) {
      targetColor = COL_HOVER
      targetEmissive = EMI_HOVER
      targetEmissiveIntensity = 0.18
      targetRoughness = 0.84
    } else if (highlightedTier !== 'all') {
      if (seat.tier === highlightedTier) {
        targetColor = COL_TIER_BOOST
        targetEmissive = EMI_TIER_BOOST
        targetEmissiveIntensity = lightsDimmed ? 0.05 : 0.07
        targetRoughness = 0.86
      } else {
        targetColor = COL_TIER_DIM
        targetEmissive = EMI_TIER_DIM
        targetEmissiveIntensity = 0.01
        targetRoughness = 0.94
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
      {/* Ground Contact AO Shadow Footprint (grounds chair heavily on carpet) */}
      <mesh
        geometry={geoms.contactAO}
        material={sharedMats.contactAO}
        position={[0, 0.005, 0.01]}
        rotation={[-Math.PI * 0.5, 0, 0]}
      />

      {/* 1. Powder-Coated Steel Plinth & Brushed Champagne-Brass Kickband */}
      <mesh
        geometry={geoms.plinth}
        material={sharedMats.steelPlinth}
        position={[0, 0.018, 0.02]}
        receiveShadow
      />
      <mesh
        geometry={geoms.plinthKickband}
        material={sharedMats.champagneBrass}
        position={[0, 0.012, 0.02]}
      />
      <mesh
        geometry={geoms.riserSkirt}
        material={sharedMats.steelPlinth}
        position={[0, 0.16, 0.05]}
      />

      {/* 2. Bespoke Tapered Armrest Consoles: Obsidian Leather, Smoked Walnut & Brass Dual Cup Tray */}
      {([-1, 1] as const).map((side) => {
        const armX = side * 0.358
        return (
          <group key={`arm-${side}`}>
            {/* Matte obsidian leather console body */}
            <mesh
              geometry={geoms.armrestBody}
              material={sharedMats.obsidianLeather}
              position={[armX, 0.29, 0.0]}
              castShadow
              receiveShadow
            />
            {/* Raised plush stitched leather top elbow pad tapering slightly at rear */}
            <mesh
              geometry={geoms.armrestPad}
              material={sharedMats.obsidianLeather}
              position={[armX, 0.598, 0.135]}
              rotation={[0.04, 0, 0]}
              receiveShadow
            />

            {/* Smoked walnut veneer front fascia */}
            <mesh
              geometry={geoms.armrestFrontWalnut}
              material={sharedMats.walnutVeneer}
              position={[armX, 0.29, -0.358]}
            />
            {/* Smoked walnut veneer outer side inlay panel */}
            <mesh
              geometry={geoms.armrestSideWalnut}
              material={sharedMats.walnutVeneer}
              position={[side * 0.438, 0.32, 0.02]}
            />
            {/* Dark-bronze lower side-rail fastener trim */}
            <mesh
              geometry={geoms.armrestSideRail}
              material={sharedMats.darkBronze}
              position={[side * 0.439, 0.11, 0.0]}
            />

            {/* Unified precision-milled champagne-brass dual cup-holder bezel plate */}
            <mesh
              geometry={geoms.cupTrayPlate}
              material={sharedMats.champagneBrass}
              position={[armX, 0.583, -0.205]}
            />
            {/* Twin real recessed dark anodized wells with felt floors & delicate brass lip rings */}
            {([-0.263, -0.147] as const).map((cupZ) => (
              <group key={`cup-${side}-${cupZ}`} position={[armX, 0.583, cupZ]}>
                <mesh
                  geometry={geoms.cupWell}
                  material={sharedMats.cupWell}
                  position={[0, -0.001, 0]}
                />
                <mesh
                  geometry={geoms.cupFelt}
                  material={sharedMats.cupFelt}
                  position={[0, -0.0005, 0]}
                  rotation={[-Math.PI * 0.5, 0, 0]}
                />
                <mesh
                  geometry={geoms.cupLip}
                  material={sharedMats.champagneBrass}
                  position={[0, 0.0085, 0]}
                  rotation={[Math.PI * 0.5, 0, 0]}
                />
              </group>
            ))}

            {/* Subtle warm courtesy armrest pin glow (whisper quiet, zero bloom glare) */}
            <mesh
              geometry={geoms.courtesyPin}
              material={sharedMats.courtesyPin}
              position={[side * 0.274, 0.19, -0.32]}
            />
          </group>
        )
      })}

      {/* Tiny brushed-brass dual recline rocker switch tucked inside right armrest cheek */}
      <mesh
        geometry={geoms.reclineSwitch}
        material={sharedMats.champagneBrass}
        position={[0.273, 0.49, -0.102]}
      />
      <mesh
        geometry={geoms.reclineSwitch}
        material={sharedMats.champagneBrass}
        position={[0.273, 0.49, -0.136]}
      />

      {/* 3. Contoured Seat Pan, Curved Thigh Bolster & Gusseted Legrest (facing -Z) */}
      <mesh
        geometry={geoms.seatPan}
        material={leatherMat}
        position={[0, 0.4, -0.01]}
        rotation={[0.075, 0, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={geoms.thighBolster}
        material={leatherMat}
        position={[0, 0.415, -0.275]}
        rotation={[0.18, 0, 0]}
        receiveShadow
      />
      <mesh
        geometry={geoms.frontApronRail}
        material={sharedMats.darkBronze}
        position={[0, 0.34, -0.3]}
      />
      <mesh
        geometry={geoms.legRest}
        material={leatherMat}
        position={[0, 0.228, -0.352]}
        rotation={[-0.22, 0, 0]}
        receiveShadow
      />
      <mesh
        geometry={geoms.legRestGusset}
        material={sharedMats.obsidianLeather}
        position={[-0.258, 0.228, -0.34]}
        rotation={[-0.22, 0, 0]}
      />
      <mesh
        geometry={geoms.legRestGusset}
        material={sharedMats.obsidianLeather}
        position={[0.258, 0.228, -0.34]}
        rotation={[-0.22, 0, 0]}
      />

      {/* 4. Sculpted Ergonomic Backrest: 4 Tapered Pillows, Welting Cords, Side Wings & Walnut Rear Shell */}
      <group
        ref={backGroupRef}
        position={[0, 0.42, 0.21]}
        rotation={[0.21, 0, 0]}
      >
        {/* Rounded Lumbar Support Roll */}
        <mesh
          geometry={geoms.lumbarPillow}
          material={leatherMat}
          position={[0, 0.088, -0.024]}
          receiveShadow
        />
        {/* Piped dark-leather seam welting cord */}
        <mesh
          geometry={geoms.pipedSeamCord}
          material={sharedMats.pipedSeam}
          position={[0, 0.164, -0.048]}
          rotation={[0, 0, Math.PI * 0.5]}
        />

        {/* Mid-Back Cushion */}
        <mesh
          geometry={geoms.midBackPillow}
          material={leatherMat}
          position={[0, 0.244, -0.01]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.pipedSeamCord}
          material={sharedMats.pipedSeam}
          position={[0, 0.33, -0.044]}
          rotation={[0, 0, Math.PI * 0.5]}
        />

        {/* Broad Upper-Back / Shoulder Cushion */}
        <mesh
          geometry={geoms.upperBackPillow}
          material={leatherMat}
          position={[0, 0.418, -0.008]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.pipedSeamCord}
          material={sharedMats.pipedSeam}
          position={[0, 0.504, -0.046]}
          rotation={[0, 0, Math.PI * 0.5]}
        />

        {/* Narrower Plump Cradling Headrest Bolster (tilted forward toward -Z) */}
        <mesh
          geometry={geoms.headrestPillow}
          material={leatherMat}
          position={[0, 0.608, -0.038]}
          rotation={[-0.17, 0, 0]}
          castShadow
          receiveShadow
        />

        {/* Curved Enveloping Side-Wing Bolsters angled gently inward (~16 deg) */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={`wing-${side}`}
            geometry={geoms.sideWingBolster}
            material={leatherMat}
            position={[side * 0.256, 0.295, -0.042]}
            rotation={[0.04, side > 0 ? -0.28 : 0.28, side > 0 ? -0.04 : 0.04]}
            castShadow
            receiveShadow
          />
        ))}

        {/* Refined Rear Shell: Dark Leather Flange + Smoked Walnut Veneer + Brass Seam & Muted Badge */}
        <mesh
          geometry={geoms.rearFlange}
          material={sharedMats.obsidianLeather}
          position={[0, 0.34, 0.086]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geoms.rearWalnutShell}
          material={sharedMats.walnutVeneer}
          position={[0, 0.3, 0.118]}
        />
        <mesh
          geometry={geoms.rearBrassSeam}
          material={sharedMats.champagneBrass}
          position={[0, 0.47, 0.136]}
        />
        <mesh
          geometry={geoms.rearBrassBadge}
          material={sharedMats.rearBadgeBrass}
          position={[0, 0.535, 0.136]}
        />
      </group>
    </group>
  )
}

export const ReclinerSeat = memo(ReclinerSeatComponent)
