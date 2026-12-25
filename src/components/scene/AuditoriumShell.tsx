import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import {
  BACK_WALL_MARGIN,
  CROSS_AISLE,
  ROOM,
  ROW_CONFIGS,
} from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import {
  createAisleStoneTextures,
  createCarpetRiserTextures,
  createDownlightHaloTexture,
  createFlutedWallTextures,
  createLinenAcousticTexture,
  createRowMarkerTexture,
  createStairWashTexture,
  createWalnutVeneerTextures,
} from '../../three/textures'

const FLOOR_UNDERSIDE_Y = -0.3
const CEILING_BAFFLE_Z = [-5.4, -2.6, 0.2, 3.0, 5.8, 8.6] as const
const DOWNLIGHT_BAY_Z = [-4.0, -1.2, 1.6, 4.4, 7.2] as const
const DOWNLIGHT_X = [-2.35, 2.35] as const
const PILASTER_Z = [-3.0, -0.2, 2.6, 5.4] as const

interface AisleTread {
  key: string
  zStart: number
  zEnd: number
  topY: number
  riserH: number
  hasLed: boolean
}

function buildAisleTreads(): AisleTread[] {
  const treads: AisleTread[] = []

  treads.push({
    key: 'aisle-A',
    zStart: ROW_CONFIGS[0].platformZStart,
    zEnd: ROW_CONFIGS[0].platformZEnd,
    topY: ROW_CONFIGS[0].floorY,
    riserH: 0.12,
    hasLed: false,
  })

  for (let i = 1; i <= 2; i++) {
    const prev = ROW_CONFIGS[i - 1]
    const curr = ROW_CONFIGS[i]
    const midZ = (curr.platformZStart + curr.platformZEnd) * 0.5
    const midY = (prev.floorY + curr.floorY) * 0.5
    const stepH = (curr.floorY - prev.floorY) * 0.5
    treads.push(
      {
        key: `aisle-${curr.row}-1`,
        zStart: curr.platformZStart,
        zEnd: midZ,
        topY: midY,
        riserH: stepH,
        hasLed: true,
      },
      {
        key: `aisle-${curr.row}-2`,
        zStart: midZ,
        zEnd: curr.platformZEnd,
        topY: curr.floorY,
        riserH: stepH,
        hasLed: true,
      },
    )
  }

  const crossStep1End = CROSS_AISLE.zStart + 0.36
  const crossStep2End = CROSS_AISLE.zStart + 0.72
  treads.push(
    {
      key: 'aisle-cross-1',
      zStart: CROSS_AISLE.zStart,
      zEnd: crossStep1End,
      topY: 0.6,
      riserH: 0.12,
      hasLed: true,
    },
    {
      key: 'aisle-cross-2',
      zStart: crossStep1End,
      zEnd: crossStep2End,
      topY: CROSS_AISLE.floorY,
      riserH: 0.12,
      hasLed: true,
    },
    {
      key: 'aisle-cross-landing',
      zStart: crossStep2End,
      zEnd: CROSS_AISLE.zEnd,
      topY: CROSS_AISLE.floorY,
      riserH: 0.12,
      hasLed: false,
    },
  )

  for (let i = 3; i < ROW_CONFIGS.length; i++) {
    const prevFloorY = i === 3 ? CROSS_AISLE.floorY : ROW_CONFIGS[i - 1].floorY
    const curr = ROW_CONFIGS[i]
    const midZ = (curr.platformZStart + curr.platformZEnd) * 0.5
    const midY = (prevFloorY + curr.floorY) * 0.5
    const stepH = (curr.floorY - prevFloorY) * 0.5
    treads.push(
      {
        key: `aisle-${curr.row}-1`,
        zStart: curr.platformZStart,
        zEnd: midZ,
        topY: midY,
        riserH: stepH,
        hasLed: true,
      },
      {
        key: `aisle-${curr.row}-2`,
        zStart: midZ,
        zEnd: curr.platformZEnd,
        topY: curr.floorY,
        riserH: stepH,
        hasLed: true,
      },
    )
  }

  return treads
}

const AISLE_TREADS = buildAisleTreads()

function solidBoxCenterY(topY: number, bottomY = FLOOR_UNDERSIDE_Y): [number, number] {
  const height = topY - bottomY
  return [bottomY + height * 0.5, height]
}

export function AuditoriumShell() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)

  const sideFlutedTex = useMemo(() => createFlutedWallTextures(12, 1), [])
  const backFlutedTex = useMemo(() => createFlutedWallTextures(7, 1), [])
  const carpetTex = useMemo(() => createCarpetRiserTextures(10, 3), [])
  const stoneTex = useMemo(() => createAisleStoneTextures(1.5, 1), [])
  const walnutTex = useMemo(() => createWalnutVeneerTextures(), [])
  const linenTex = useMemo(() => createLinenAcousticTexture(), [])
  const haloTex = useMemo(() => createDownlightHaloTexture(), [])
  const stairWashTex = useMemo(() => createStairWashTexture(), [])

  const rowMarkerTextures = useMemo(
    () =>
      Object.fromEntries(
        ROW_CONFIGS.map((r) => [r.row, createRowMarkerTexture(r.row)]),
      ),
    [],
  )

  const stairLedMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E8B26C',
        emissive: '#E8B26C',
        emissiveIntensity: 1.45,
        roughness: 0.35,
        toneMapped: true,
      }),
    [],
  )

  const stairWashMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: stairWashTex,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: true,
      }),
    [stairWashTex],
  )

  const crossLedMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E8B26C',
        emissive: '#E8B26C',
        emissiveIntensity: 1.35,
        roughness: 0.35,
        toneMapped: true,
      }),
    [],
  )

  const coveLedMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E8BE84',
        emissive: '#E8BE84',
        emissiveIntensity: 1.15,
        roughness: 0.4,
        toneMapped: true,
      }),
    [],
  )

  const coveGrazeMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FFE0B2',
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: true,
      }),
    [],
  )

  const downlightLensMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFE4B5',
        emissive: '#FFE4B5',
        emissiveIntensity: 3.4,
        roughness: 0.22,
        toneMapped: false,
      }),
    [],
  )

  const deckMaterials = useMemo(() => {
    const carpetTop = new THREE.MeshStandardMaterial({
      map: carpetTex.map,
      bumpMap: carpetTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: carpetTex.roughnessMap,
      roughness: 1,
      metalness: 0.03,
    })
    const riserDark = new THREE.MeshStandardMaterial({
      color: '#19151B',
      roughness: 0.94,
      metalness: 0.03,
    })
    return {
      array: [riserDark, riserDark, carpetTop, riserDark, riserDark, riserDark],
      carpetTop,
      riserDark,
    }
  }, [carpetTex])

  const stairLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const stairWashRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const crossLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const coveLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const coveGrazeRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const downlightLensRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const downlightHaloRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const ceilingFillLightRefs = useRef<(THREE.PointLight | null)[]>([])
  const currentFactor = useRef(lightsDimmed ? 0 : 1)

  useEffect(() => {
    stairLedRef.current = stairLedMaterial
    stairWashRef.current = stairWashMaterial
    crossLedRef.current = crossLedMaterial
    coveLedRef.current = coveLedMaterial
    coveGrazeRef.current = coveGrazeMaterial
    downlightLensRef.current = downlightLensMaterial
    return () => {
      stairLedMaterial.dispose()
      stairWashMaterial.dispose()
      crossLedMaterial.dispose()
      coveLedMaterial.dispose()
      coveGrazeMaterial.dispose()
      downlightLensMaterial.dispose()
      deckMaterials.carpetTop.dispose()
      deckMaterials.riserDark.dispose()
    }
  }, [
    stairLedMaterial,
    stairWashMaterial,
    crossLedMaterial,
    coveLedMaterial,
    coveGrazeMaterial,
    downlightLensMaterial,
    deckMaterials,
  ])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const target = lightsDimmed ? 0 : 1
    currentFactor.current = THREE.MathUtils.damp(currentFactor.current, target, 3.0, dt)
    const f = currentFactor.current

    if (stairLedRef.current) {
      stairLedRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.55, 1.45, f)
    }
    if (stairWashRef.current) {
      stairWashRef.current.opacity = THREE.MathUtils.lerp(0.22, 0.34, f)
    }
    if (crossLedRef.current) {
      crossLedRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.5, 1.35, f)
    }
    if (coveLedRef.current) {
      coveLedRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.08, 1.15, f)
    }
    if (coveGrazeRef.current) {
      coveGrazeRef.current.opacity = THREE.MathUtils.lerp(0.02, 0.14, f)
    }
    if (downlightLensRef.current) {
      downlightLensRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.02, 3.4, f)
    }
    for (const mat of downlightHaloRefs.current) {
      if (mat) {
        mat.opacity = THREE.MathUtils.lerp(0.0, 0.72, f)
      }
    }
    for (const light of ceilingFillLightRefs.current) {
      if (light) {
        light.intensity = THREE.MathUtils.lerp(0.0, 3.2, f)
      }
    }
  })

  const wallHeight = ROOM.ceilingY - FLOOR_UNDERSIDE_Y + 0.05
  const wallCenterY = FLOOR_UNDERSIDE_Y + wallHeight * 0.5
  const wallLength = ROOM.backWallZ - (ROOM.screenZ - ROOM.screenRecessDepth) + 0.1
  const wallCenterZ = (ROOM.backWallZ + (ROOM.screenZ - ROOM.screenRecessDepth)) * 0.5

  const frontApronStartZ = ROOM.screenZ - ROOM.screenRecessDepth - 0.04
  const frontApronEndZ = ROW_CONFIGS[0].platformZStart
  const frontApronLen = frontApronEndZ - frontApronStartZ
  const [frontApronY, frontApronH] = solidBoxCenterY(0.0)

  const deckWidth = ROOM.seatBlockHalfWidth * 2
  const aisleCenterX = ROOM.seatBlockHalfWidth + ROOM.aisleWidth * 0.5

  const screenLeft = -ROOM.screenWidth * 0.5
  const screenRight = ROOM.screenWidth * 0.5
  const screenBottom = ROOM.screenCenterY - ROOM.screenHeight * 0.5
  const screenTop = ROOM.screenCenterY + ROOM.screenHeight * 0.5
  const prosceniumDepth = ROOM.screenRecessDepth
  const prosceniumZ = ROOM.screenZ - prosceniumDepth * 0.5

  const railZStart = -3.4
  const railZEnd = 8.4
  const railYStart = 0.92
  const railYEnd = 3.24
  const railDz = railZEnd - railZStart
  const railDy = railYEnd - railYStart
  const railLength = Math.hypot(railDz, railDy)
  const railPitch = Math.atan2(railDy, railDz)
  const railMidZ = (railZStart + railZEnd) * 0.5
  const railMidY = (railYStart + railYEnd) * 0.5
  const railBracketZ = [-3.0, -0.5, 2.0, 4.5, 7.0, 8.2] as const

  return (
    <group name="auditorium-shell">
      {/* 1. Front Apron Floor (obsidian-espresso herringbone wool carpet) */}
      <mesh
        position={[0, frontApronY, (frontApronStartZ + frontApronEndZ) * 0.5]}
        receiveShadow
        material={deckMaterials.array}
      >
        <boxGeometry args={[ROOM.width, frontApronH, frontApronLen]} />
      </mesh>

      {/* 2. Stadium Seating Decks (Rows A - I) */}
      {ROW_CONFIGS.map((row) => {
        const depth = row.platformZEnd - row.platformZStart
        const centerZ = (row.platformZStart + row.platformZEnd) * 0.5
        const [centerY, height] = solidBoxCenterY(row.floorY)
        return (
          <group key={`deck-group-${row.row}`}>
            <mesh
              position={[0, centerY, centerZ]}
              receiveShadow
              castShadow
              material={deckMaterials.array}
            >
              <boxGeometry args={[deckWidth, height, depth]} />
            </mesh>

            {/* Slim brushed dark-bronze architectural nosing along front top lip */}
            <mesh
              position={[0, row.floorY - 0.008, row.platformZStart + 0.014]}
              receiveShadow
            >
              <boxGeometry args={[deckWidth, 0.02, 0.036]} />
              <meshStandardMaterial color="#5A4939" metalness={0.68} roughness={0.38} />
            </mesh>
          </group>
        )
      })}

      {/* 3. Cross-Walkway (z in [-0.24, +1.06], floorY = 0.72) */}
      {(() => {
        const crossCenterLen = CROSS_AISLE.zEnd - CROSS_AISLE.zStart
        const crossCenterZ = (CROSS_AISLE.zStart + CROSS_AISLE.zEnd) * 0.5
        const [crossY, crossH] = solidBoxCenterY(CROSS_AISLE.floorY)

        const sideLandingStart = CROSS_AISLE.zStart + 0.72
        const sideLandingLen = CROSS_AISLE.zEnd - sideLandingStart
        const sideLandingZ = (sideLandingStart + CROSS_AISLE.zEnd) * 0.5

        return (
          <group name="cross-aisle">
            <mesh
              position={[0, crossY, crossCenterZ]}
              receiveShadow
              castShadow
              material={deckMaterials.array}
            >
              <boxGeometry args={[deckWidth, crossH, crossCenterLen]} />
            </mesh>

            {[-aisleCenterX, aisleCenterX].map((xPos, idx) => (
              <mesh
                key={`cross-side-${idx}`}
                position={[xPos, crossY, sideLandingZ]}
                receiveShadow
              >
                <boxGeometry args={[ROOM.aisleWidth, crossH, sideLandingLen]} />
                <meshStandardMaterial
                  map={stoneTex.map}
                  bumpMap={stoneTex.bumpMap}
                  bumpScale={0.008}
                  roughnessMap={stoneTex.roughnessMap}
                  roughness={1}
                  metalness={0.05}
                />
              </mesh>
            ))}

            {/* Crisp champagne-brass hairline inlay + hidden underside soft amber wash */}
            <mesh
              position={[0, CROSS_AISLE.floorY - 0.007, CROSS_AISLE.zStart + 0.004]}
              receiveShadow
            >
              <boxGeometry args={[deckWidth, 0.014, 0.036]} />
              <meshStandardMaterial color="#C7A770" metalness={0.86} roughness={0.26} />
            </mesh>
            <mesh
              position={[0, CROSS_AISLE.floorY - 0.019, CROSS_AISLE.zStart + 0.006]}
              material={crossLedMaterial}
            >
              <boxGeometry args={[deckWidth - 0.08, 0.008, 0.014]} />
            </mesh>
            <mesh
              position={[0, CROSS_AISLE.floorY - 0.11, CROSS_AISLE.zStart - 0.003]}
              rotation={[0, Math.PI, 0]}
              material={stairWashMaterial}
            >
              <planeGeometry args={[deckWidth - 0.04, 0.18]} />
            </mesh>
          </group>
        )
      })()}

      {/* 4. Low Smoked Low-Iron Glass Modesty Rail behind Row C */}
      <group name="modesty-rail" position={[0, CROSS_AISLE.floorY, CROSS_AISLE.zStart + 0.045]}>
        {[-3.66, -1.83, 0, 1.83, 3.66].map((postX) => (
          <group key={`rail-post-${postX}`} position={[postX, 0, 0]}>
            <mesh position={[0, 0.205, 0]} castShadow>
              <boxGeometry args={[0.028, 0.41, 0.028]} />
              <meshStandardMaterial color="#18161C" metalness={0.68} roughness={0.38} />
            </mesh>
            {/* Satin brushed-brass stanchion base & top collars */}
            <mesh position={[0, 0.018, 0]}>
              <boxGeometry args={[0.042, 0.026, 0.042]} />
              <meshStandardMaterial color="#C7A770" metalness={0.86} roughness={0.26} />
            </mesh>
            <mesh position={[0, 0.392, 0]}>
              <boxGeometry args={[0.038, 0.02, 0.038]} />
              <meshStandardMaterial color="#C7A770" metalness={0.86} roughness={0.26} />
            </mesh>
          </group>
        ))}
        {/* Crisp chamfered brushed-brass top rail */}
        <mesh position={[0, 0.415, 0]} castShadow>
          <boxGeometry args={[7.42, 0.024, 0.046]} />
          <meshStandardMaterial color="#C7A770" metalness={0.88} roughness={0.24} />
        </mesh>
        {/* Smoked low-iron glass infill */}
        <mesh position={[0, 0.21, 0]}>
          <boxGeometry args={[7.32, 0.36, 0.01]} />
          <meshPhysicalMaterial
            color="#1B202A"
            transparent
            opacity={0.36}
            roughness={0.1}
            metalness={0.15}
          />
        </mesh>
      </group>

      {/* 5. Back-Wall Landing Platform behind Row I */}
      {(() => {
        const landingLen = BACK_WALL_MARGIN.zEnd - BACK_WALL_MARGIN.zStart
        const landingZ = (BACK_WALL_MARGIN.zStart + BACK_WALL_MARGIN.zEnd) * 0.5
        const [landingY, landingH] = solidBoxCenterY(BACK_WALL_MARGIN.floorY)
        return (
          <mesh
            position={[0, landingY, landingZ]}
            receiveShadow
            material={deckMaterials.array}
          >
            <boxGeometry args={[ROOM.width, landingH, landingLen]} />
          </mesh>
        )
      })()}

      {/* 6. Stepped Side Aisles: Bullnose Indirect Under-Lip LEDs + Soft Riser Washes + Brass Row Plaques */}
      {[-1, 1].map((side) => {
        const xPos = side * aisleCenterX
        const curbX = side * ROOM.seatBlockHalfWidth
        const plaqueRotY = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5

        return (
          <group key={`side-aisle-${side}`} name={side < 0 ? 'left-aisle' : 'right-aisle'}>
            {AISLE_TREADS.map((tread) => {
              const depth = tread.zEnd - tread.zStart
              const centerZ = (tread.zStart + tread.zEnd) * 0.5
              const [centerY, height] = solidBoxCenterY(tread.topY)
              return (
                <group key={`${side}-${tread.key}`}>
                  <mesh position={[xPos, centerY, centerZ]} receiveShadow castShadow>
                    <boxGeometry args={[ROOM.aisleWidth, height, depth]} />
                    <meshStandardMaterial
                      map={stoneTex.map}
                      bumpMap={stoneTex.bumpMap}
                      bumpScale={0.008}
                      roughnessMap={stoneTex.roughnessMap}
                      roughness={1}
                      metalness={0.05}
                    />
                  </mesh>

                  {tread.hasLed && (
                    <>
                      {/* Projecting dark-bronze chamfered bullnose lip overhanging 0.026m */}
                      <mesh position={[xPos, tread.topY - 0.011, tread.zStart + 0.001]}>
                        <boxGeometry args={[ROOM.aisleWidth - 0.01, 0.024, 0.054]} />
                        <meshStandardMaterial color="#2F2622" metalness={0.65} roughness={0.36} />
                      </mesh>
                      {/* Ultra-slim indirect LED strip tucked beneath the bullnose lip */}
                      <mesh
                        position={[xPos, tread.topY - 0.028, tread.zStart + 0.006]}
                        material={stairLedMaterial}
                      >
                        <boxGeometry args={[ROOM.aisleWidth - 0.08, 0.01, 0.016]} />
                      </mesh>
                      {/* Delicate soft vertical amber riser wash quad */}
                      <mesh
                        position={[
                          xPos,
                          tread.topY - 0.028 - tread.riserH * 0.45,
                          tread.zStart - 0.004,
                        ]}
                        rotation={[0, Math.PI, 0]}
                        material={stairWashMaterial}
                      >
                        <planeGeometry args={[ROOM.aisleWidth - 0.04, tread.riserH * 0.92]} />
                      </mesh>
                    </>
                  )}
                </group>
              )
            })}

            {/* Cheek Kickplates + Flush Brushed Champagne-Brass Row Markers (A - I) */}
            {ROW_CONFIGS.map((row) => {
              const depth = row.platformZEnd - row.platformZStart
              const centerZ = (row.platformZStart + row.platformZEnd) * 0.5
              return (
                <group key={`cheek-${side}-${row.row}`}>
                  <mesh
                    position={[curbX, row.floorY + 0.008, centerZ]}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry args={[0.046, 0.036, depth + 0.02]} />
                    <meshStandardMaterial color="#2D2624" metalness={0.58} roughness={0.44} />
                  </mesh>
                  {/* Row marker tab & crisp matte-black/champagne-brass plaque */}
                  <mesh position={[curbX, row.floorY + 0.068, row.seatZ - 0.14]}>
                    <boxGeometry args={[0.044, 0.104, 0.104]} />
                    <meshStandardMaterial color="#18151B" metalness={0.55} roughness={0.48} />
                  </mesh>
                  <mesh
                    position={[
                      curbX + side * 0.024,
                      row.floorY + 0.068,
                      row.seatZ - 0.14,
                    ]}
                    rotation={[0, plaqueRotY, 0]}
                  >
                    <planeGeometry args={[0.09, 0.09]} />
                    <meshBasicMaterial map={rowMarkerTextures[row.row]} />
                  </mesh>
                </group>
              )
            })}

            {/* Wall-mounted Brushed Brass Handrail */}
            <group name={`handrail-${side}`}>
              <mesh
                position={[side * (ROOM.halfWidth - 0.08), railMidY, railMidZ]}
                rotation={[-railPitch + Math.PI * 0.5, 0, 0]}
                castShadow
              >
                <cylinderGeometry args={[0.019, 0.019, railLength, 16]} />
                <meshStandardMaterial color="#C7A770" metalness={0.88} roughness={0.25} />
              </mesh>
              {railBracketZ.map((bz) => {
                const t = (bz - railZStart) / railDz
                const by = railYStart + t * railDy
                return (
                  <mesh
                    key={`rail-br-${side}-${bz}`}
                    position={[side * (ROOM.halfWidth - 0.04), by, bz]}
                    rotation={[0, 0, Math.PI * 0.5]}
                  >
                    <cylinderGeometry args={[0.01, 0.01, 0.09, 10]} />
                    <meshStandardMaterial color="#2A262D" metalness={0.72} roughness={0.38} />
                  </mesh>
                )
              })}
            </group>
          </group>
        )
      })}

      {/* 7. Fluted Acoustic Side Walls, Smoked-Walnut Pilasters + Brass Reveals & Perimeter Cove */}
      {[-1, 1].map((side) => (
        <group key={`side-wall-${side}`}>
          <mesh
            position={[side * (ROOM.halfWidth + 0.12), wallCenterY, wallCenterZ]}
            receiveShadow
          >
            <boxGeometry args={[0.24, wallHeight, wallLength]} />
            <meshStandardMaterial
              map={sideFlutedTex.map}
              bumpMap={sideFlutedTex.bumpMap}
              bumpScale={0.048}
              roughnessMap={sideFlutedTex.roughnessMap}
              roughness={1}
              metalness={0.12}
            />
          </mesh>

          {/* 4 Slim Vertical Smoked-Walnut Pilasters between sconce bays with brass reveal strips */}
          {PILASTER_Z.map((pz) => (
            <group key={`pilaster-${side}-${pz}`} position={[side * (ROOM.halfWidth - 0.022), 2.8, pz]}>
              <mesh receiveShadow>
                <boxGeometry args={[0.045, 5.7, 0.18]} />
                <meshStandardMaterial
                  map={walnutTex.map}
                  bumpMap={walnutTex.bumpMap}
                  bumpScale={0.008}
                  roughnessMap={walnutTex.roughnessMap}
                  roughness={0.92}
                  metalness={0.08}
                />
              </mesh>
              {/* Whisper-thin vertical brushed-brass reveal strips */}
              {([-0.096, 0.096] as const).map((rz) => (
                <mesh key={`rev-${rz}`} position={[-side * 0.012, 0, rz]}>
                  <boxGeometry args={[0.022, 5.7, 0.012]} />
                  <meshStandardMaterial color="#C7A770" metalness={0.86} roughness={0.26} />
                </mesh>
              ))}
            </group>
          ))}

          {/* Upper frieze crown soffit trough */}
          <mesh position={[side * (ROOM.halfWidth - 0.12), 5.93, wallCenterZ]} receiveShadow>
            <boxGeometry args={[0.24, 0.55, wallLength]} />
            <meshStandardMaterial color="#18161C" roughness={0.86} metalness={0.1} />
          </mesh>
          <mesh position={[side * (ROOM.halfWidth - 0.24), 5.66, wallCenterZ]}>
            <boxGeometry args={[0.05, 0.032, wallLength]} />
            <meshStandardMaterial color="#3A343E" metalness={0.5} roughness={0.44} />
          </mesh>

          {/* Continuous recessed warm indirect ceiling cove strip + subtle soffit graze */}
          <mesh
            position={[side * (ROOM.halfWidth - 0.28), 5.72, wallCenterZ]}
            material={coveLedMaterial}
          >
            <boxGeometry args={[0.024, 0.02, wallLength - 0.6]} />
          </mesh>
          <mesh
            position={[side * (ROOM.halfWidth - 0.44), 6.185, wallCenterZ]}
            rotation={[Math.PI * 0.5, 0, 0]}
            material={coveGrazeMaterial}
          >
            <planeGeometry args={[0.45, wallLength - 0.6]} />
          </mesh>
        </group>
      ))}

      {/* 8. Boutique Rear Wall: Linen Acoustic Panels, Walnut/Brass Moldings, Projection Port & Exit Doors */}
      <group name="back-wall">
        <mesh position={[0, wallCenterY, ROOM.backWallZ + 0.12]} receiveShadow>
          <boxGeometry args={[ROOM.width + 0.48, wallHeight, 0.24]} />
          <meshStandardMaterial
            map={backFlutedTex.map}
            bumpMap={backFlutedTex.bumpMap}
            bumpScale={0.048}
            roughnessMap={backFlutedTex.roughnessMap}
            roughness={1}
            metalness={0.12}
          />
        </mesh>

        <mesh position={[0, 5.93, ROOM.backWallZ - 0.06]} receiveShadow>
          <boxGeometry args={[ROOM.width, 0.55, 0.14]} />
          <meshStandardMaterial color="#18161C" roughness={0.86} metalness={0.1} />
        </mesh>

        {/* 3 Layered Recessed Acoustic Linen Panels framed in smoked walnut & hairline brass */}
        {[-1.58, 0, 1.58].map((panelX) => (
          <group
            key={`back-linen-${panelX}`}
            position={[panelX, panelX === 0 ? 3.55 : 4.05, ROOM.backWallZ - 0.022]}
          >
            {/* Outer smoked-walnut molding frame */}
            <mesh>
              <boxGeometry args={[1.22, panelX === 0 ? 1.45 : 2.38, 0.045]} />
              <meshStandardMaterial
                map={walnutTex.map}
                bumpMap={walnutTex.bumpMap}
                bumpScale={0.008}
                roughnessMap={walnutTex.roughnessMap}
                roughness={0.92}
                metalness={0.08}
              />
            </mesh>
            {/* Hairline brushed-brass inner picture fillet */}
            <mesh position={[0, 0, -0.008]}>
              <boxGeometry args={[1.1, panelX === 0 ? 1.33 : 2.26, 0.04]} />
              <meshStandardMaterial color="#C7A770" metalness={0.86} roughness={0.28} />
            </mesh>
            {/* Fine woven acoustic linen fabric panel */}
            <mesh position={[0, 0, -0.015]}>
              <boxGeometry args={[1.06, panelX === 0 ? 1.29 : 2.22, 0.036]} />
              <meshStandardMaterial
                map={linenTex.map}
                bumpMap={linenTex.bumpMap}
                bumpScale={0.012}
                roughnessMap={linenTex.roughnessMap}
                roughness={1}
                metalness={0.03}
              />
            </mesh>
          </group>
        ))}

        {/* Centered High Projection Booth Port Window (0.85m x 0.42m at y = 4.65m) */}
        <group name="projection-port" position={[0, 4.65, ROOM.backWallZ - 0.055]}>
          {/* Matte-black bevel frame */}
          <mesh>
            <boxGeometry args={[0.98, 0.54, 0.075]} />
            <meshStandardMaterial color="#121115" metalness={0.55} roughness={0.44} />
          </mesh>
          {/* Thin brushed-bronze inner lip */}
          <mesh position={[0, 0, -0.018]}>
            <boxGeometry args={[0.88, 0.45, 0.05]} />
            <meshStandardMaterial color="#5E4C3B" metalness={0.7} roughness={0.34} />
          </mesh>
          {/* Dark reflective anti-glare optical glass */}
          <mesh position={[0, 0, -0.038]}>
            <planeGeometry args={[0.85, 0.42]} />
            <meshStandardMaterial color="#101620" metalness={0.82} roughness={0.08} />
          </mesh>
        </group>

        {/* Two Symmetrical Double Exit Doors with Slim Champagne-Brass Vertical Pulls & Subtle Transom */}
        {[-3.45, 3.45].map((doorX) => (
          <group
            key={`exit-door-${doorX}`}
            position={[doorX, BACK_WALL_MARGIN.floorY + 1.075, ROOM.backWallZ - 0.02]}
          >
            <mesh>
              <boxGeometry args={[1.4, 2.16, 0.064]} />
              <meshStandardMaterial color="#1F1C23" metalness={0.52} roughness={0.44} />
            </mesh>
            {[-0.315, 0.315].map((leafX, idx) => (
              <group key={`leaf-${idx}`} position={[leafX, 0, -0.016]}>
                <mesh>
                  <boxGeometry args={[0.6, 2.04, 0.04]} />
                  <meshStandardMaterial color="#141218" roughness={0.72} metalness={0.18} />
                </mesh>
                {/* Slim champagne-brass vertical pull bar */}
                <mesh position={[idx === 0 ? 0.22 : -0.22, -0.02, -0.032]}>
                  <boxGeometry args={[0.018, 0.42, 0.024]} />
                  <meshStandardMaterial color="#C7A770" metalness={0.88} roughness={0.24} />
                </mesh>
              </group>
            ))}
            {/* Understated dark emerald/sage architectural glass transom */}
            <mesh position={[0, 1.18, -0.022]}>
              <boxGeometry args={[0.28, 0.048, 0.02]} />
              <meshStandardMaterial
                color="#3D6B55"
                emissive="#3D6B55"
                emissiveIntensity={0.22}
                roughness={0.35}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* 9. Recessed Projection Screen Proscenium Wall + Dark Brushed-Bronze Inner Bevel Molding */}
      <group name="proscenium-wall">
        <mesh
          position={[(-ROOM.halfWidth + screenLeft) * 0.5, wallCenterY, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry args={[ROOM.halfWidth + screenLeft, wallHeight, prosceniumDepth]} />
          <meshStandardMaterial color="#121016" roughness={0.92} metalness={0.05} />
        </mesh>
        <mesh
          position={[(ROOM.halfWidth + screenRight) * 0.5, wallCenterY, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry args={[ROOM.halfWidth - screenRight, wallHeight, prosceniumDepth]} />
          <meshStandardMaterial color="#121016" roughness={0.92} metalness={0.05} />
        </mesh>
        <mesh
          position={[0, (FLOOR_UNDERSIDE_Y + screenBottom) * 0.5, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry
            args={[ROOM.screenWidth, screenBottom - FLOOR_UNDERSIDE_Y, prosceniumDepth]}
          />
          <meshStandardMaterial color="#121016" roughness={0.92} metalness={0.05} />
        </mesh>
        <mesh
          position={[0, (screenTop + ROOM.ceilingY + 0.05) * 0.5, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry
            args={[ROOM.screenWidth, ROOM.ceilingY + 0.05 - screenTop, prosceniumDepth]}
          />
          <meshStandardMaterial color="#121016" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* Stepped velvet-charcoal outer frame */}
        <mesh position={[0, screenBottom - 0.11, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[ROOM.screenWidth + 0.44, 0.22, 0.07]} />
          <meshStandardMaterial color="#1A171F" roughness={0.9} metalness={0.06} />
        </mesh>
        <mesh position={[0, screenTop + 0.11, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[ROOM.screenWidth + 0.44, 0.22, 0.07]} />
          <meshStandardMaterial color="#1A171F" roughness={0.9} metalness={0.06} />
        </mesh>
        <mesh position={[screenLeft - 0.11, ROOM.screenCenterY, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[0.22, ROOM.screenHeight, 0.07]} />
          <meshStandardMaterial color="#1A171F" roughness={0.9} metalness={0.06} />
        </mesh>
        <mesh position={[screenRight + 0.11, ROOM.screenCenterY, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[0.22, ROOM.screenHeight, 0.07]} />
          <meshStandardMaterial color="#1A171F" roughness={0.9} metalness={0.06} />
        </mesh>

        {/* Razor-thin dark brushed-bronze inner bevel molding */}
        <mesh position={[0, screenBottom - 0.014, ROOM.screenZ + 0.072]}>
          <boxGeometry args={[ROOM.screenWidth + 0.052, 0.026, 0.02]} />
          <meshStandardMaterial color="#6E5842" metalness={0.72} roughness={0.34} />
        </mesh>
        <mesh position={[0, screenTop + 0.014, ROOM.screenZ + 0.072]}>
          <boxGeometry args={[ROOM.screenWidth + 0.052, 0.026, 0.02]} />
          <meshStandardMaterial color="#6E5842" metalness={0.72} roughness={0.34} />
        </mesh>
        <mesh position={[screenLeft - 0.014, ROOM.screenCenterY, ROOM.screenZ + 0.072]}>
          <boxGeometry args={[0.026, ROOM.screenHeight, 0.02]} />
          <meshStandardMaterial color="#6E5842" metalness={0.72} roughness={0.34} />
        </mesh>
        <mesh position={[screenRight + 0.014, ROOM.screenCenterY, ROOM.screenZ + 0.072]}>
          <boxGeometry args={[0.026, ROOM.screenHeight, 0.02]} />
          <meshStandardMaterial color="#6E5842" metalness={0.72} roughness={0.34} />
        </mesh>

        {/* Subtle anodized horizontal wall-rail accent */}
        <mesh position={[0, screenBottom - 0.24, ROOM.screenZ + 0.015]}>
          <boxGeometry args={[ROOM.width - 0.08, 0.028, 0.03]} />
          <meshStandardMaterial color="#231F26" metalness={0.45} roughness={0.5} />
        </mesh>
        <mesh position={[0, screenTop + 0.24, ROOM.screenZ + 0.015]}>
          <boxGeometry args={[ROOM.width - 0.08, 0.028, 0.03]} />
          <meshStandardMaterial color="#231F26" metalness={0.45} roughness={0.5} />
        </mesh>

        <mesh position={[0, wallCenterY, ROOM.screenZ - prosceniumDepth - 0.06]}>
          <boxGeometry args={[ROOM.width + 0.48, wallHeight, 0.12]} />
          <meshStandardMaterial color="#0A090C" roughness={0.96} />
        </mesh>
      </group>

      {/* 10. Ceiling Slab, Transverse Ribs & Refined Brass-Trimmed Recessed Downlights */}
      <group name="ceiling-and-baffles">
        <mesh position={[0, ROOM.ceilingY + 0.08, wallCenterZ]} receiveShadow>
          <boxGeometry args={[ROOM.width + 0.48, 0.16, wallLength]} />
          <meshStandardMaterial color="#221F27" roughness={0.9} metalness={0.05} />
        </mesh>

        {CEILING_BAFFLE_Z.map((bz) => (
          <mesh
            key={`baffle-${bz}`}
            position={[0, ROOM.ceilingY - 0.09, bz]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[ROOM.width, 0.18, 0.2]} />
            <meshStandardMaterial color="#19171D" roughness={0.86} metalness={0.08} />
          </mesh>
        ))}

        {DOWNLIGHT_BAY_Z.map((dz, rowIdx) => (
          <group key={`downlight-row-${dz}`}>
            {DOWNLIGHT_X.map((dx, colIdx) => {
              const haloIndex = rowIdx * 2 + colIdx
              return (
                <group key={`downlight-${dx}-${dz}`} position={[dx, ROOM.ceilingY, dz]}>
                  {/* Deep dark baffle bezel */}
                  <mesh position={[0, -0.012, 0]}>
                    <cylinderGeometry args={[0.145, 0.145, 0.024, 28]} />
                    <meshStandardMaterial color="#141218" metalness={0.62} roughness={0.44} />
                  </mesh>
                  {/* Delicate brushed champagne-brass inner trim ring */}
                  <mesh position={[0, -0.025, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
                    <torusGeometry args={[0.104, 0.008, 10, 28]} />
                    <meshStandardMaterial color="#C7A770" metalness={0.88} roughness={0.24} />
                  </mesh>
                  {/* Crisp soft warm recessed lens core */}
                  <mesh
                    position={[0, -0.022, 0]}
                    rotation={[Math.PI * 0.5, 0, 0]}
                    material={downlightLensMaterial}
                  >
                    <circleGeometry args={[0.096, 24]} />
                  </mesh>
                  <mesh position={[0, -0.04, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
                    <planeGeometry args={[0.55, 0.55]} />
                    <meshBasicMaterial
                      ref={(el) => {
                        downlightHaloRefs.current[haloIndex] = el
                      }}
                      map={haloTex}
                      transparent
                      opacity={0.72}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                      toneMapped={false}
                    />
                  </mesh>
                </group>
              )
            })}

            <pointLight
              ref={(el) => {
                ceilingFillLightRefs.current[rowIdx] = el
              }}
              position={[0, 5.4, dz]}
              color="#FFE1B8"
              intensity={3.2}
              distance={12}
              decay={1.8}
            />
          </group>
        ))}
      </group>
    </group>
  )
}
