import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ROOM, SCONCE_Z_POSITIONS, getSconceY } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { createSconceConeTexture } from '../../three/textures'

const CONE_WIDTH = 1.9
const CONE_HEIGHT = 2.05
const CONE_OFFSET_Y = 0.165 + CONE_HEIGHT * 0.44 // ~1.067m from sconce center
const RIM_LIGHT_INDEX_MAP = new Map<number, number>([
  [0, 0],
  [2, 1],
  [4, 2],
])

export function WallSconces() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const coneTex = useMemo(() => createSconceConeTexture(), [])

  const lensMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFD08A',
        emissive: '#FFD08A',
        emissiveIntensity: 2.6,
        roughness: 0.2,
        toneMapped: false,
      }),
    [],
  )

  const lensMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const coneMaterialsRef = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const rimLightsRef = useRef<(THREE.PointLight | null)[]>([])
  const currentFactor = useRef(lightsDimmed ? 0 : 1)

  useEffect(() => {
    lensMaterialRef.current = lensMaterial
    return () => {
      lensMaterial.dispose()
    }
  }, [lensMaterial])

  useFrame((_, delta) => {
    const target = lightsDimmed ? 0 : 1
    currentFactor.current = THREE.MathUtils.lerp(
      currentFactor.current,
      target,
      Math.min(1, delta * 3.0),
    )
    const f = currentFactor.current

    if (lensMaterialRef.current) {
      lensMaterialRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.42, 2.6, f)
    }

    const coneOpacity = THREE.MathUtils.lerp(0.16, 0.92, f)
    for (const mat of coneMaterialsRef.current) {
      if (mat) {
        mat.opacity = coneOpacity
      }
    }

    const rimIntensity = THREE.MathUtils.lerp(0.14, 1.35, f)
    for (const light of rimLightsRef.current) {
      if (light) {
        light.intensity = rimIntensity
      }
    }
  })

  return (
    <group name="wall-sconces">
      {([-1, 1] as const).map((side, sideIdx) => {
        const isLeft = side === -1
        const fixtureX = side * (ROOM.halfWidth - 0.08) // ±4.92m
        const backplateX = side * (ROOM.halfWidth - 0.015) // ±4.985m
        const conePlaneX = side * (ROOM.halfWidth - 0.022) // ±4.978m
        const rimLightX = side * (ROOM.halfWidth - 0.45) // ±4.55m
        const facingRotY = isLeft ? Math.PI * 0.5 : -Math.PI * 0.5

        return SCONCE_Z_POSITIONS.map((z, zIndex) => {
          const y = getSconceY(z)
          const upConeIndex = sideIdx * SCONCE_Z_POSITIONS.length * 2 + zIndex * 2
          const downConeIndex = upConeIndex + 1
          const rimLocalIdx = RIM_LIGHT_INDEX_MAP.get(zIndex)
          const currentRimIndex =
            rimLocalIdx !== undefined ? sideIdx * RIM_LIGHT_INDEX_MAP.size + rimLocalIdx : -1

          return (
            <group key={`sconce-${side}-${z}`} name={`sconce-${isLeft ? 'L' : 'R'}-${zIndex + 1}`}>
              {/* Matte-black vertical mounting backplate flush against fluted wall */}
              <mesh position={[backplateX, y, z]} castShadow>
                <boxGeometry args={[0.026, 0.42, 0.095]} />
                <meshStandardMaterial color="#121115" metalness={0.55} roughness={0.5} />
              </mesh>

              {/* Brushed antique-brass / dark-bronze cylindrical sconce body */}
              <group position={[fixtureX, y, z]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.065, 0.065, 0.34, 24]} />
                  <meshStandardMaterial color="#6D5338" metalness={0.78} roughness={0.34} />
                </mesh>

                {/* Chamfered top and bottom brass trim rings */}
                <mesh position={[0, 0.165, 0]}>
                  <cylinderGeometry args={[0.069, 0.066, 0.018, 24]} />
                  <meshStandardMaterial color="#B58E58" metalness={0.85} roughness={0.28} />
                </mesh>
                <mesh position={[0, -0.165, 0]}>
                  <cylinderGeometry args={[0.066, 0.069, 0.018, 24]} />
                  <meshStandardMaterial color="#B58E58" metalness={0.85} roughness={0.28} />
                </mesh>

                {/* Top & bottom inset glowing tungsten lens discs */}
                <mesh position={[0, 0.172, 0]} rotation={[-Math.PI * 0.5, 0, 0]} material={lensMaterial}>
                  <circleGeometry args={[0.056, 20]} />
                </mesh>
                <mesh position={[0, -0.172, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={lensMaterial}>
                  <circleGeometry args={[0.056, 20]} />
                </mesh>
              </group>

              {/* Crisp Double-Cone Up/Down Tungsten Light Washes */}
              <group position={[conePlaneX, y, z]} rotation={[0, facingRotY, 0]}>
                {/* Upward V-cone */}
                <mesh position={[0, CONE_OFFSET_Y, 0]}>
                  <planeGeometry args={[CONE_WIDTH, CONE_HEIGHT]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      coneMaterialsRef.current[upConeIndex] = el
                    }}
                    map={coneTex}
                    transparent
                    opacity={0.92}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                    side={THREE.FrontSide}
                  />
                </mesh>

                {/* Downward V-cone (rotated Z by PI to preserve FrontSide winding) */}
                <mesh position={[0, -CONE_OFFSET_Y, 0]} rotation={[0, 0, Math.PI]}>
                  <planeGeometry args={[CONE_WIDTH, CONE_HEIGHT]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      coneMaterialsRef.current[downConeIndex] = el
                    }}
                    map={coneTex}
                    transparent
                    opacity={0.92}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                    side={THREE.FrontSide}
                  />
                </mesh>
              </group>

              {/* Pooled warm non-shadow PointLight rim accent */}
              {currentRimIndex >= 0 && (
                <pointLight
                  ref={(el) => {
                    rimLightsRef.current[currentRimIndex] = el
                  }}
                  position={[rimLightX, y, z]}
                  color="#FFC57A"
                  intensity={1.35}
                  distance={6.5}
                  decay={2}
                />
              )}
            </group>
          )
        })
      })}
    </group>
  )
}
