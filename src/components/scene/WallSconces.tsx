import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ROOM, SCONCE_Z_POSITIONS, getSconceY } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { createSconceConeTexture } from '../../three/textures'

const CONE_WIDTH = 2.35
const CONE_HEIGHT = 3.15
const CONE_OFFSET_Y = 0.22 + (0.5 - 0.09) * CONE_HEIGHT - 0.06 // ~1.452m

export function WallSconces() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const coneTex = useMemo(() => createSconceConeTexture(), [])

  const lensMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFE2B0',
        emissive: '#FFE2B0',
        emissiveIntensity: 3.2,
        roughness: 0.18,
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
    const dt = Math.min(delta, 0.05)
    const target = lightsDimmed ? 0 : 1
    currentFactor.current = THREE.MathUtils.damp(currentFactor.current, target, 3.0, dt)
    const f = currentFactor.current

    if (lensMaterialRef.current) {
      lensMaterialRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.45, 3.2, f)
    }

    // Keep a crisp subtle ~52 deg V-cone silhouette visible in blackout mode
    const coneOpacity = THREE.MathUtils.lerp(0.34, 0.98, f)
    for (const mat of coneMaterialsRef.current) {
      if (mat) {
        mat.opacity = coneOpacity
      }
    }

    const rimIntensity = THREE.MathUtils.lerp(0.6, 3.4, f)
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
        const fixtureX = side * (ROOM.halfWidth - 0.11) // ±4.89m
        const backplateX = side * (ROOM.halfWidth - 0.018) // ±4.982m
        const conePlaneX = side * (ROOM.halfWidth - 0.032) // ±4.968m
        const rimLightX = side * (ROOM.halfWidth - 0.52) // ±4.48m
        const facingRotY = isLeft ? Math.PI * 0.5 : -Math.PI * 0.5

        return SCONCE_Z_POSITIONS.map((z, zIndex) => {
          const y = getSconceY(z)
          const upConeIndex = sideIdx * SCONCE_Z_POSITIONS.length * 2 + zIndex * 2
          const downConeIndex = upConeIndex + 1
          const lightIndex = sideIdx * SCONCE_Z_POSITIONS.length + zIndex

          return (
            <group key={`sconce-${side}-${z}`} name={`sconce-${isLeft ? 'L' : 'R'}-${zIndex + 1}`}>
              {/* Matte-black vertical mounting backplate flush against fluted wall */}
              <mesh position={[backplateX, y, z]} castShadow>
                <boxGeometry args={[0.03, 0.54, 0.12]} />
                <meshStandardMaterial color="#18161C" metalness={0.58} roughness={0.46} />
              </mesh>

              {/* Bolder brushed bronze double-cone cylinder fixture (radius 0.085m, height 0.44m) */}
              <group position={[fixtureX, y, z]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.085, 0.085, 0.44, 28]} />
                  <meshStandardMaterial color="#9A7A54" metalness={0.82} roughness={0.28} />
                </mesh>

                {/* Chamfered top and bottom antique-brass trim rings */}
                <mesh position={[0, 0.214, 0]}>
                  <cylinderGeometry args={[0.09, 0.086, 0.022, 28]} />
                  <meshStandardMaterial color="#C8A26A" metalness={0.88} roughness={0.24} />
                </mesh>
                <mesh position={[0, -0.214, 0]}>
                  <cylinderGeometry args={[0.086, 0.09, 0.022, 28]} />
                  <meshStandardMaterial color="#C8A26A" metalness={0.88} roughness={0.24} />
                </mesh>

                {/* Top & bottom crisp glowing tungsten lens discs */}
                <mesh
                  position={[0, 0.226, 0]}
                  rotation={[-Math.PI * 0.5, 0, 0]}
                  material={lensMaterial}
                >
                  <circleGeometry args={[0.074, 24]} />
                </mesh>
                <mesh
                  position={[0, -0.226, 0]}
                  rotation={[Math.PI * 0.5, 0, 0]}
                  material={lensMaterial}
                >
                  <circleGeometry args={[0.074, 24]} />
                </mesh>
              </group>

              {/* Wide Architectural Hourglass Double-Cone Tungsten Light Washes */}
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
                    opacity={1.0}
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
                    opacity={1.0}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                    side={THREE.FrontSide}
                  />
                </mesh>
              </group>

              {/* Soft warm tungsten wall fill pulled tight to avoid bleaching outer seats */}
              <pointLight
                ref={(el) => {
                  rimLightsRef.current[lightIndex] = el
                }}
                position={[rimLightX, y, z]}
                color="#FFBC70"
                intensity={3.2}
                distance={7.5}
                decay={1.85}
              />
            </group>
          )
        })
      })}
    </group>
  )
}
