import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ROOM } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'

const SCREEN_COLOR_ON = new THREE.Color('#E8E3DC')
const SCREEN_COLOR_OFF = new THREE.Color('#524E58')
const SCREEN_EMISSIVE_ON = new THREE.Color('#D9D3CA')
const SCREEN_EMISSIVE_OFF = new THREE.Color('#322F38')

export function MovieScreen() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const screenZ = ROOM.screenZ - ROOM.screenRecessDepth + 0.04 // -8.04m inside proscenium alcove
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const factorRef = useRef(lightsDimmed ? 0 : 1)

  useFrame((_, delta) => {
    const target = lightsDimmed ? 0 : 1
    factorRef.current = THREE.MathUtils.lerp(
      factorRef.current,
      target,
      Math.min(1, delta * 3.0),
    )
    const f = factorRef.current
    if (matRef.current) {
      matRef.current.color.lerpColors(SCREEN_COLOR_OFF, SCREEN_COLOR_ON, f)
      matRef.current.emissive.lerpColors(SCREEN_EMISSIVE_OFF, SCREEN_EMISSIVE_ON, f)
      matRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.22, 0.42, f)
    }
  })

  return (
    <group name="movie-screen-placeholder" position={[0, ROOM.screenCenterY, screenZ]}>
      {/* Thin matte-black shadow gap border (0.08m around screen, outside opening edge) */}
      <mesh position={[0, 0, -0.015]} receiveShadow={false} castShadow={false}>
        <planeGeometry args={[ROOM.screenWidth + 0.16, ROOM.screenHeight + 0.16]} />
        <meshBasicMaterial color="#070609" />
      </mesh>

      {/* Completely clean, flat, uniform blank matte-white projection screen */}
      <mesh receiveShadow={false} castShadow={false}>
        <planeGeometry args={[ROOM.screenWidth, ROOM.screenHeight]} />
        <meshStandardMaterial
          ref={matRef}
          color="#E8E3DC"
          emissive="#D9D3CA"
          emissiveIntensity={0.42}
          roughness={0.92}
          metalness={0.0}
        />
      </mesh>
    </group>
  )
}
