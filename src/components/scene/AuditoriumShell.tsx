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
} from '../../three/textures'

const FLOOR_UNDERSIDE_Y = -0.3
const CEILING_BAFFLE_Z = [-5.4, -2.6, 0.2, 3.0, 5.8, 8.6] as const
const DOWNLIGHT_BAY_Z = [-4.0, -1.2, 1.6, 4.4, 7.2] as const
const DOWNLIGHT_X = [-2.35, 2.35] as const

interface AisleTread {
  key: string
  zStart: number
  zEnd: number
  topY: number
  hasLed: boolean
}

function buildAisleTreads(): AisleTread[] {
  const treads: AisleTread[] = []

  // Row A aisle level (matches front apron y = 0.00)
  treads.push({
    key: 'aisle-A',
    zStart: ROW_CONFIGS[0].platformZStart,
    zEnd: ROW_CONFIGS[0].platformZEnd,
    topY: ROW_CONFIGS[0].floorY,
    hasLed: false,
  })

  // Rows B & C: two half-height stone stair treads each
  for (let i = 1; i <= 2; i++) {
    const prev = ROW_CONFIGS[i - 1]
    const curr = ROW_CONFIGS[i]
    const midZ = (curr.platformZStart + curr.platformZEnd) * 0.5
    const midY = (prev.floorY + curr.floorY) * 0.5
    treads.push(
      {
        key: `aisle-${curr.row}-1`,
        zStart: curr.platformZStart,
        zEnd: midZ,
        topY: midY,
        hasLed: true,
      },
      {
        key: `aisle-${curr.row}-2`,
        zStart: midZ,
        zEnd: curr.platformZEnd,
        topY: curr.floorY,
        hasLed: true,
      },
    )
  }

  // Cross-aisle front transition (0.48 -> 0.72) using first 0.72m of cross-aisle in the side aisles
  const crossStep1End = CROSS_AISLE.zStart + 0.36
  const crossStep2End = CROSS_AISLE.zStart + 0.72
  treads.push(
    {
      key: 'aisle-cross-1',
      zStart: CROSS_AISLE.zStart,
      zEnd: crossStep1End,
      topY: 0.6,
      hasLed: true,
    },
    {
      key: 'aisle-cross-2',
      zStart: crossStep1End,
      zEnd: crossStep2End,
      topY: CROSS_AISLE.floorY,
      hasLed: true,
    },
    {
      key: 'aisle-cross-landing',
      zStart: crossStep2End,
      zEnd: CROSS_AISLE.zEnd,
      topY: CROSS_AISLE.floorY,
      hasLed: false,
    },
  )

  // Rows D..I: two half-height stone stair treads each
  for (let i = 3; i < ROW_CONFIGS.length; i++) {
    const prevFloorY = i === 3 ? CROSS_AISLE.floorY : ROW_CONFIGS[i - 1].floorY
    const curr = ROW_CONFIGS[i]
    const midZ = (curr.platformZStart + curr.platformZEnd) * 0.5
    const midY = (prevFloorY + curr.floorY) * 0.5
    treads.push(
      {
        key: `aisle-${curr.row}-1`,
        zStart: curr.platformZStart,
        zEnd: midZ,
        topY: midY,
        hasLed: true,
      },
      {
        key: `aisle-${curr.row}-2`,
        zStart: midZ,
        zEnd: curr.platformZEnd,
        topY: curr.floorY,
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
  const carpetTex = useMemo(() => createCarpetRiserTextures(9, 3), [])
  const stoneTex = useMemo(() => createAisleStoneTextures(1.5, 1), [])
  const haloTex = useMemo(() => createDownlightHaloTexture(), [])

  const stairLedMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFB45C',
        emissive: '#FFB45C',
        emissiveIntensity: 2.5,
        roughness: 0.3,
        toneMapped: true,
      }),
    [],
  )

  const stairBounceMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FF9E3D',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )

  const crossLedMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFB45C',
        emissive: '#FFAD4D',
        emissiveIntensity: 2.6,
        roughness: 0.28,
        toneMapped: true,
      }),
    [],
  )

  const downlightLensMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFE4B5',
        emissive: '#FFE4B5',
        emissiveIntensity: 4.0,
        roughness: 0.18,
        toneMapped: false,
      }),
    [],
  )

  const deckMaterials = useMemo(() => {
    const carpetTop = new THREE.MeshStandardMaterial({
      map: carpetTex.map,
      bumpMap: carpetTex.bumpMap,
      bumpScale: 0.024,
      roughnessMap: carpetTex.roughnessMap,
      roughness: 1,
      metalness: 0.02,
    })
    const riserDark = new THREE.MeshStandardMaterial({
      color: '#201B20',
      roughness: 0.94,
      metalness: 0.02,
    })
    // BoxGeometry face order: +x, -x, +y (top tread), -y, +z (back), -z (front riser)
    return {
      array: [riserDark, riserDark, carpetTop, riserDark, riserDark, riserDark],
      carpetTop,
      riserDark,
    }
  }, [carpetTex])

  const stairLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const stairBounceRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const crossLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const downlightLensRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const downlightHaloRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const ceilingFillLightRefs = useRef<(THREE.PointLight | null)[]>([])
  const currentFactor = useRef(lightsDimmed ? 0 : 1)

  useEffect(() => {
    stairLedRef.current = stairLedMaterial
    stairBounceRef.current = stairBounceMaterial
    crossLedRef.current = crossLedMaterial
    downlightLensRef.current = downlightLensMaterial
    return () => {
      stairLedMaterial.dispose()
      stairBounceMaterial.dispose()
      crossLedMaterial.dispose()
      downlightLensMaterial.dispose()
      deckMaterials.carpetTop.dispose()
      deckMaterials.riserDark.dispose()
    }
  }, [
    stairLedMaterial,
    stairBounceMaterial,
    crossLedMaterial,
    downlightLensMaterial,
    deckMaterials,
  ])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const target = lightsDimmed ? 0 : 1
    currentFactor.current = THREE.MathUtils.damp(currentFactor.current, target, 3.0, dt)
    const f = currentFactor.current

    if (stairLedRef.current) {
      stairLedRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.95, 2.5, f)
    }
    if (stairBounceRef.current) {
      stairBounceRef.current.opacity = THREE.MathUtils.lerp(0.18, 0.42, f)
    }
    if (crossLedRef.current) {
      crossLedRef.current.emissiveIntensity = THREE.MathUtils.lerp(1.0, 2.6, f)
    }
    if (downlightLensRef.current) {
      downlightLensRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.04, 4.0, f)
    }
    for (const mat of downlightHaloRefs.current) {
      if (mat) {
        mat.opacity = THREE.MathUtils.lerp(0.0, 0.85, f)
      }
    }
    for (const light of ceilingFillLightRefs.current) {
      if (light) {
        light.intensity = THREE.MathUtils.lerp(0.0, 3.6, f)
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

  // Proscenium opening coordinates (strictly zero overlap inside [7.4 x 3.3])
  const screenLeft = -ROOM.screenWidth * 0.5 // -3.70
  const screenRight = ROOM.screenWidth * 0.5 // +3.70
  const screenBottom = ROOM.screenCenterY - ROOM.screenHeight * 0.5 // 1.20
  const screenTop = ROOM.screenCenterY + ROOM.screenHeight * 0.5 // 4.50
  const prosceniumDepth = ROOM.screenRecessDepth // 0.48
  const prosceniumZ = ROOM.screenZ - prosceniumDepth * 0.5 // -7.84

  // Handrail slope along stepped aisle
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
      {/* 1. Front Apron Floor (sealed to recess back) */}
      <mesh
        position={[0, frontApronY, (frontApronStartZ + frontApronEndZ) * 0.5]}
        receiveShadow
        material={deckMaterials.array}
      >
        <boxGeometry args={[ROOM.width, frontApronH, frontApronLen]} />
      </mesh>

      {/* 2. Stadium Seating Decks (Rows A - I, span [-3.78, +3.78]) with dark riser fronts & bronze edge trims */}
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

            {/* Slim brushed dark-bronze/champagne architectural nosing strip along front top lip */}
            <mesh
              position={[0, row.floorY - 0.008, row.platformZStart + 0.016]}
              receiveShadow
            >
              <boxGeometry args={[deckWidth, 0.022, 0.04]} />
              <meshStandardMaterial color="#6E5B4B" metalness={0.65} roughness={0.38} />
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
            {/* Seating-width cross-aisle deck */}
            <mesh
              position={[0, crossY, crossCenterZ]}
              receiveShadow
              castShadow
              material={deckMaterials.array}
            >
              <boxGeometry args={[deckWidth, crossH, crossCenterLen]} />
            </mesh>

            {/* Left & Right cross-aisle landings aligned with stone steps */}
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

            {/* Continuous brushed champagne-brass front lip */}
            <mesh
              position={[0, CROSS_AISLE.floorY - 0.008, CROSS_AISLE.zStart + 0.014]}
              receiveShadow
            >
              <boxGeometry args={[deckWidth, 0.024, 0.044]} />
              <meshStandardMaterial color="#D4AF72" metalness={0.85} roughness={0.25} />
            </mesh>

            {/* Luminous recessed warm amber underside LED bar */}
            <mesh
              position={[0, CROSS_AISLE.floorY - 0.03, CROSS_AISLE.zStart - 0.004]}
              material={crossLedMaterial}
            >
              <boxGeometry args={[deckWidth - 0.06, 0.018, 0.022]} />
            </mesh>
          </group>
        )
      })()}

      {/* 4. Front Modesty Rail along rear edge of Row C (z = -0.24, split away from side aisles) */}
      <group name="modesty-rail" position={[0, CROSS_AISLE.floorY, CROSS_AISLE.zStart + 0.045]}>
        {[-3.66, -1.83, 0, 1.83, 3.66].map((postX) => (
          <mesh key={`rail-post-${postX}`} position={[postX, 0.205, 0]} castShadow>
            <boxGeometry args={[0.032, 0.41, 0.032]} />
            <meshStandardMaterial color="#1B191F" metalness={0.62} roughness={0.42} />
          </mesh>
        ))}
        <mesh position={[0, 0.415, 0]} castShadow>
          <boxGeometry args={[7.42, 0.026, 0.05]} />
          <meshStandardMaterial color="#C8A064" metalness={0.84} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.21, 0]}>
          <boxGeometry args={[7.32, 0.36, 0.012]} />
          <meshPhysicalMaterial
            color="#1A1E28"
            transparent
            opacity={0.24}
            roughness={0.14}
            metalness={0.08}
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

      {/* 6. Left & Right Stepped Side Aisles with Stone Treads & Crisp LED Nosings */}
      {[-1, 1].map((side) => {
        const xPos = side * aisleCenterX
        const curbX = side * ROOM.seatBlockHalfWidth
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
                      {/* Brushed dark-bronze stair nosing cap */}
                      <mesh position={[xPos, tread.topY - 0.004, tread.zStart + 0.018]}>
                        <boxGeometry args={[ROOM.aisleWidth - 0.02, 0.012, 0.04]} />
                        <meshStandardMaterial color="#4D4239" metalness={0.72} roughness={0.35} />
                      </mesh>
                      {/* Thick continuous warm glowing LED safety strip along front top edge */}
                      <mesh
                        position={[xPos, tread.topY - 0.022, tread.zStart - 0.005]}
                        material={stairLedMaterial}
                      >
                        <boxGeometry args={[ROOM.aisleWidth - 0.05, 0.036, 0.05]} />
                      </mesh>
                      {/* Subtle warm contact bounce glow strip underneath */}
                      <mesh
                        position={[xPos, tread.topY - 0.036, tread.zStart - 0.006]}
                        material={stairBounceMaterial}
                      >
                        <boxGeometry args={[ROOM.aisleWidth - 0.06, 0.012, 0.018]} />
                      </mesh>
                    </>
                  )}
                </group>
              )
            })}

            {/* Architectural Cheek Kickplates between seat decks and side aisles */}
            {ROW_CONFIGS.map((row) => {
              const depth = row.platformZEnd - row.platformZStart
              const centerZ = (row.platformZStart + row.platformZEnd) * 0.5
              return (
                <mesh
                  key={`cheek-${side}-${row.row}`}
                  position={[curbX, row.floorY + 0.008, centerZ]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.046, 0.036, depth + 0.02]} />
                  <meshStandardMaterial color="#342C2B" metalness={0.55} roughness={0.46} />
                </mesh>
              )
            })}

            {/* Wall-mounted Brushed Bronze Handrail along stepped aisle rake */}
            <group name={`handrail-${side}`}>
              <mesh
                position={[side * (ROOM.halfWidth - 0.08), railMidY, railMidZ]}
                rotation={[-railPitch + Math.PI * 0.5, 0, 0]}
                castShadow
              >
                <cylinderGeometry args={[0.02, 0.02, railLength, 16]} />
                <meshStandardMaterial color="#C8A064" metalness={0.86} roughness={0.26} />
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
                    <cylinderGeometry args={[0.011, 0.011, 0.09, 10]} />
                    <meshStandardMaterial color="#2A262D" metalness={0.72} roughness={0.38} />
                  </mesh>
                )
              })}
            </group>
          </group>
        )
      })}

      {/* 7. Fluted Acoustic Side Walls (x = +-5.00) & Crown Soffit Reveals */}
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
              bumpScale={0.045}
              roughnessMap={sideFlutedTex.roughnessMap}
              roughness={1}
              metalness={0.08}
            />
          </mesh>

          {/* Upper frieze crown soffit lip creating shadow reveal at y = 5.65m */}
          <mesh position={[side * (ROOM.halfWidth - 0.06), 5.93, wallCenterZ]} receiveShadow>
            <boxGeometry args={[0.14, 0.55, wallLength]} />
            <meshStandardMaterial color="#1C1A20" roughness={0.86} metalness={0.1} />
          </mesh>
          <mesh position={[side * (ROOM.halfWidth - 0.03), 5.65, wallCenterZ]}>
            <boxGeometry args={[0.08, 0.032, wallLength]} />
            <meshStandardMaterial color="#3A343E" metalness={0.5} roughness={0.44} />
          </mesh>
        </group>
      ))}

      {/* 8. Fluted Back Wall (z = +9.60) with Acoustic Diffusers & Exit Doors */}
      <group name="back-wall">
        <mesh position={[0, wallCenterY, ROOM.backWallZ + 0.12]} receiveShadow>
          <boxGeometry args={[ROOM.width + 0.48, wallHeight, 0.24]} />
          <meshStandardMaterial
            map={backFlutedTex.map}
            bumpMap={backFlutedTex.bumpMap}
            bumpScale={0.045}
            roughnessMap={backFlutedTex.roughnessMap}
            roughness={1}
            metalness={0.08}
          />
        </mesh>

        <mesh position={[0, 5.93, ROOM.backWallZ - 0.06]} receiveShadow>
          <boxGeometry args={[ROOM.width, 0.55, 0.14]} />
          <meshStandardMaterial color="#1C1A20" roughness={0.86} metalness={0.1} />
        </mesh>

        {[-1.55, 0, 1.55].map((panelX) => (
          <group
            key={`back-diffuser-${panelX}`}
            position={[panelX, 4.15, ROOM.backWallZ - 0.025]}
          >
            <mesh>
              <boxGeometry args={[1.18, 2.35, 0.05]} />
              <meshStandardMaterial color="#2C2831" metalness={0.35} roughness={0.52} />
            </mesh>
            <mesh position={[0, 0, -0.01]}>
              <boxGeometry args={[1.08, 2.25, 0.045]} />
              <meshStandardMaterial color="#1B191F" roughness={0.92} metalness={0.03} />
            </mesh>
          </group>
        ))}

        {[-3.45, 3.45].map((doorX) => (
          <group
            key={`exit-door-${doorX}`}
            position={[doorX, BACK_WALL_MARGIN.floorY + 1.075, ROOM.backWallZ - 0.02]}
          >
            <mesh>
              <boxGeometry args={[1.38, 2.15, 0.06]} />
              <meshStandardMaterial color="#25222A" metalness={0.52} roughness={0.44} />
            </mesh>
            {[-0.315, 0.315].map((leafX, idx) => (
              <group key={`leaf-${idx}`} position={[leafX, 0, -0.015]}>
                <mesh>
                  <boxGeometry args={[0.6, 2.04, 0.04]} />
                  <meshStandardMaterial color="#18161C" roughness={0.76} metalness={0.18} />
                </mesh>
                <mesh position={[idx === 0 ? 0.22 : -0.22, -0.04, -0.032]}>
                  <boxGeometry args={[0.022, 0.32, 0.025]} />
                  <meshStandardMaterial color="#B5915C" metalness={0.82} roughness={0.32} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 1.18, -0.02]}>
              <boxGeometry args={[0.28, 0.055, 0.02]} />
              <meshStandardMaterial
                color="#5CA379"
                emissive="#5CA379"
                emissiveIntensity={0.55}
                roughness={0.38}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* 9. Recessed Projection Screen Proscenium Wall (z = -7.60) — zero overlap into screen opening */}
      <group name="proscenium-wall">
        {/* Left pillar */}
        <mesh
          position={[(-ROOM.halfWidth + screenLeft) * 0.5, wallCenterY, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry args={[ROOM.halfWidth + screenLeft, wallHeight, prosceniumDepth]} />
          <meshStandardMaterial color="#141218" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* Right pillar */}
        <mesh
          position={[(ROOM.halfWidth + screenRight) * 0.5, wallCenterY, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry args={[ROOM.halfWidth - screenRight, wallHeight, prosceniumDepth]} />
          <meshStandardMaterial color="#141218" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* Bottom apron wall under screen */}
        <mesh
          position={[0, (FLOOR_UNDERSIDE_Y + screenBottom) * 0.5, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry
            args={[ROOM.screenWidth, screenBottom - FLOOR_UNDERSIDE_Y, prosceniumDepth]}
          />
          <meshStandardMaterial color="#141218" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* Top header wall above screen */}
        <mesh
          position={[0, (screenTop + ROOM.ceilingY + 0.05) * 0.5, prosceniumZ]}
          receiveShadow={false}
          castShadow={false}
        >
          <boxGeometry
            args={[ROOM.screenWidth, ROOM.ceilingY + 0.05 - screenTop, prosceniumDepth]}
          />
          <meshStandardMaterial color="#141218" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* Stepped velvet-charcoal outer bevel frame strictly OUTSIDE [7.4 x 3.3] opening */}
        <mesh position={[0, screenBottom - 0.11, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[ROOM.screenWidth + 0.44, 0.22, 0.07]} />
          <meshStandardMaterial color="#1C1921" roughness={0.9} metalness={0.06} />
        </mesh>
        <mesh position={[0, screenTop + 0.11, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[ROOM.screenWidth + 0.44, 0.22, 0.07]} />
          <meshStandardMaterial color="#1C1921" roughness={0.9} metalness={0.06} />
        </mesh>
        <mesh position={[screenLeft - 0.11, ROOM.screenCenterY, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[0.22, ROOM.screenHeight, 0.07]} />
          <meshStandardMaterial color="#1C1921" roughness={0.9} metalness={0.06} />
        </mesh>
        <mesh position={[screenRight + 0.11, ROOM.screenCenterY, ROOM.screenZ + 0.035]}>
          <boxGeometry args={[0.22, ROOM.screenHeight, 0.07]} />
          <meshStandardMaterial color="#1C1921" roughness={0.9} metalness={0.06} />
        </mesh>

        {/* Subtle dark anodized horizontal wall-rail accent framing the screen recess */}
        <mesh position={[0, screenBottom - 0.24, ROOM.screenZ + 0.015]}>
          <boxGeometry args={[ROOM.width - 0.08, 0.028, 0.03]} />
          <meshStandardMaterial color="#231F26" metalness={0.45} roughness={0.5} />
        </mesh>
        <mesh position={[0, screenTop + 0.24, ROOM.screenZ + 0.015]}>
          <boxGeometry args={[ROOM.width - 0.08, 0.028, 0.03]} />
          <meshStandardMaterial color="#231F26" metalness={0.45} roughness={0.5} />
        </mesh>

        {/* Sealed back wall behind screen recess */}
        <mesh position={[0, wallCenterY, ROOM.screenZ - prosceniumDepth - 0.06]}>
          <boxGeometry args={[ROOM.width + 0.48, wallHeight, 0.12]} />
          <meshStandardMaterial color="#0A090C" roughness={0.96} />
        </mesh>
      </group>

      {/* 10. Ceiling Slab, 6 Transverse Acoustic Baffles & 10 Glowing Recessed Downlights */}
      <group name="ceiling-and-baffles">
        {/* Dark-charcoal ceiling slab (#25222A) */}
        <mesh position={[0, ROOM.ceilingY + 0.08, wallCenterZ]} receiveShadow>
          <boxGeometry args={[ROOM.width + 0.48, 0.16, wallLength]} />
          <meshStandardMaterial color="#25222A" roughness={0.9} metalness={0.05} />
        </mesh>

        {/* 6 Transverse acoustic ceiling ribs (#1C1A20) */}
        {CEILING_BAFFLE_Z.map((bz) => (
          <mesh
            key={`baffle-${bz}`}
            position={[0, ROOM.ceilingY - 0.09, bz]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[ROOM.width, 0.18, 0.2]} />
            <meshStandardMaterial color="#1C1A20" roughness={0.86} metalness={0.08} />
          </mesh>
        ))}

        {/* 10 Recessed circular ceiling downlights (2 columns x 5 bays, facing straight down) */}
        {DOWNLIGHT_BAY_Z.map((dz, rowIdx) => (
          <group key={`downlight-row-${dz}`}>
            {DOWNLIGHT_X.map((dx, colIdx) => {
              const haloIndex = rowIdx * 2 + colIdx
              return (
                <group key={`downlight-${dx}-${dz}`} position={[dx, ROOM.ceilingY, dz]}>
                  {/* Dark recessed trim ring (radius 0.14m) */}
                  <mesh position={[0, -0.01, 0]}>
                    <cylinderGeometry args={[0.14, 0.14, 0.02, 28]} />
                    <meshStandardMaterial color="#19171E" metalness={0.62} roughness={0.42} />
                  </mesh>
                  {/* Bright warm emissive lens disc facing down */}
                  <mesh
                    position={[0, -0.022, 0]}
                    rotation={[Math.PI * 0.5, 0, 0]}
                    material={downlightLensMaterial}
                  >
                    <circleGeometry args={[0.102, 24]} />
                  </mesh>
                  {/* Soft feathered additive warm glow halo disc (0.55m wide, 0.02m below trim ring) */}
                  <mesh position={[0, -0.04, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
                    <planeGeometry args={[0.55, 0.55]} />
                    <meshBasicMaterial
                      ref={(el) => {
                        downlightHaloRefs.current[haloIndex] = el
                      }}
                      map={haloTex}
                      transparent
                      opacity={0.85}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                      toneMapped={false}
                    />
                  </mesh>
                </group>
              )
            })}

            {/* Centered ceiling PointLight fill tuned for rich dark-charcoal ACES contrast */}
            <pointLight
              ref={(el) => {
                ceilingFillLightRefs.current[rowIdx] = el
              }}
              position={[0, 5.4, dz]}
              color="#FFDDB5"
              intensity={3.6}
              distance={12}
              decay={1.8}
            />
          </group>
        ))}
      </group>
    </group>
  )
}
