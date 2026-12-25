import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ROOM, SCONCE_Z_POSITIONS, getSconceY } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { createSconceConeTexture } from '../../three/textures'

const CONE_WIDTH = 2.35
const CONE_HEIGHT = 3.15
const CONE_OFFSET_Y = 0.22 + (0.5 - 0.09) * CONE_HEIGHT - 0.06

export function WallSconces() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const coneTex = useMemo(() => createSconceConeTexture(), [])

  const lensMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFDFAD',
        emissive: '#FFCC82',
        emissiveIntensity: 2.3,
        roughness: 0.28,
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
      lensMaterialRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.45, 2.3, f)
    }

    const coneOpacity = THREE.MathUtils.lerp(0.34, 0.98, f)
    for (const mat of coneMaterialsRef.current) {
      if (mat) {
        mat.opacity = coneOpacity
      }
    }

    const rimIntensity = THREE.MathUtils.lerp(0.6, 3.2, f)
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
        const fixtureX = side * (ROOM.halfWidth - 0.115) // ±4.885m
        const backplateX = side * (ROOM.halfWidth - 0.018) // ±4.982m
        const strutX = side * (ROOM.halfWidth - 0.064) // ±4.936m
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
              {/* Matte-black wall mounting backplate & horizontal strut */}
              <mesh position={[backplateX, y, z]} castShadow>
                <boxGeometry args={[0.026, 0.44, 0.088]} />
                <meshStandardMaterial color="#141317" metalness={0.6} roughness={0.46} />
              </mesh>
              <mesh position={[strutX, y, z]}>
                <boxGeometry args={[0.092, 0.055, 0.036]} />
                <meshStandardMaterial color="#18161B" metalness={0.64} roughness={0.42} />
              </mesh>

              {/* Stepped Waisted Boutique Architectural Sconce */}
              <group position={[fixtureX, y, z]}>
                {/* Narrow tapered center waist */}
                <mesh castShadow>
                  <cylinderGeometry args={[0.054, 0.054, 0.14, 24]} />
                  <meshStandardMaterial color="#2D231E" metalness={0.74} roughness={0.36} />
                </mesh>

                {/* Chamfered brushed champagne-brass center collar band */}
                <mesh>
                  <cylinderGeometry args={[0.068, 0.068, 0.038, 28]} />
                  <meshStandardMaterial color="#C7A770" metalness={0.9} roughness={0.22} />
                </mesh>
                <mesh position={[0, 0.024, 0]}>
                  <cylinderGeometry args={[0.062, 0.068, 0.012, 28]} />
                  <meshStandardMaterial color="#8E6F49" metalness={0.82} roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.024, 0]}>
                  <cylinderGeometry args={[0.068, 0.062, 0.012, 28]} />
                  <meshStandardMaterial color="#8E6F49" metalness={0.82} roughness={0.3} />
                </mesh>

                {/* Upper flared dark-bronze fluted bell */}
                <mesh position={[0, 0.145, 0]} castShadow>
                  <cylinderGeometry args={[0.088, 0.058, 0.17, 24]} />
                  <meshStandardMaterial color="#5E4632" metalness={0.78} roughness={0.32} />
                </mesh>
                <mesh position={[0, 0.228, 0]}>
                  <cylinderGeometry args={[0.092, 0.088, 0.016, 28]} />
                  <meshStandardMaterial color="#C7A770" metalness={0.88} roughness={0.24} />
                </mesh>

                {/* Lower flared dark-bronze fluted bell */}
                <mesh position={[0, -0.145, 0]} castShadow>
                  <cylinderGeometry args={[0.058, 0.088, 0.17, 24]} />
                  <meshStandardMaterial color="#5E4632" metalness={0.78} roughness={0.32} />
                </mesh>
                <mesh position={[0, -0.228, 0]}>
                  <cylinderGeometry args={[0.088, 0.092, 0.016, 28]} />
                  <meshStandardMaterial color="#C7A770" metalness={0.88} roughness={0.24} />
                </mesh>

                {/* Deeper inset glass diffuser rings (avoids harsh white hotspot dots) */}
                <mesh
                  position={[0, 0.214, 0]}
                  rotation={[-Math.PI * 0.5, 0, 0]}
                  material={lensMaterial}
                >
                  <circleGeometry args={[0.068, 22]} />
                </mesh>
                <mesh
                  position={[0, -0.214, 0]}
                  rotation={[Math.PI * 0.5, 0, 0]}
                  material={lensMaterial}
                >
                  <circleGeometry args={[0.068, 22]} />
                </mesh>
              </group>

              {/* Crisp ~52 deg hourglass V-cone tungsten wall wash */}
              <group position={[conePlaneX, y, z]} rotation={[0, facingRotY, 0]}>
                <mesh position={[0, CONE_OFFSET_Y, 0]}>
                  <planeGeometry args={[CONE_WIDTH, CONE_HEIGHT]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      coneMaterialsRef.current[upConeIndex] = el
                    }}
                    map={coneTex}
                    transparent
                    opacity={0.98}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                    side={THREE.FrontSide}
                  />
                </mesh>
                <mesh position={[0, -CONE_OFFSET_Y, 0]} rotation={[0, 0, Math.PI]}>
                  <planeGeometry args={[CONE_WIDTH, CONE_HEIGHT]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      coneMaterialsRef.current[downConeIndex] = el
                    }}
                    map={coneTex}
                    transparent
                    opacity={0.98}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                    side={THREE.FrontSide}
                  />
                </mesh>
              </group>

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
