import { useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useCinemaStore } from '../../store/useCinemaStore'
import { AuditoriumShell } from './AuditoriumShell'
import { CameraRig } from './CameraRig'
import { MovieScreen } from './MovieScreen'
import { SeatingGrid } from './SeatingGrid'
import { WallSconces } from './WallSconces'

function BaseRoomLighting() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const keyRef = useRef<THREE.DirectionalLight>(null)
  const factorRef = useRef(lightsDimmed ? 0 : 1)

  useFrame((_, delta) => {
    const target = lightsDimmed ? 0 : 1
    factorRef.current = THREE.MathUtils.lerp(
      factorRef.current,
      target,
      Math.min(1, delta * 3.0),
    )
    const f = factorRef.current

    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.1, 0.42, f)
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.lerp(0.06, 0.55, f)
    }
  })

  return (
    <>
      <hemisphereLight
        ref={hemiRef}
        args={['#FFF0D8', '#1B1720', 0.42]}
      />
      <directionalLight
        ref={keyRef}
        position={[2.2, 5.8, 3.2]}
        intensity={0.55}
        color="#FFE3BA"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={3}
        shadow-bias={-0.0004}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
    </>
  )
}

export function CinemaCanvas() {
  return (
    <div className="h-full w-full bg-[#070709]">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        camera={{ position: [-3.4, 5.2, 8.6], fov: 48, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true
          gl.shadowMap.type = THREE.PCFShadowMap
        }}
      >
        <color attach="background" args={['#070709']} />
        <fog attach="fog" args={['#070709', 18, 38]} />

        <Environment resolution={256} frames={1} environmentIntensity={0.35}>
          {/* Warm ceiling bounce panel */}
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#FFE2B3"
            position={[0, 5.8, 1.0]}
            rotation={[Math.PI * 0.5, 0, 0]}
            scale={[8, 14, 1]}
          />
          {/* Subtle screen wall fill */}
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#D8DDF0"
            position={[0, 2.85, -7.8]}
            scale={[7.4, 3.3, 1]}
          />
          {/* Left & right warm sconce wall bounce */}
          <Lightformer
            form="rect"
            intensity={0.75}
            color="#E8A258"
            position={[-4.8, 3.2, 1.5]}
            rotation={[0, Math.PI * 0.5, 0]}
            scale={[14, 3.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.75}
            color="#E8A258"
            position={[4.8, 3.2, 1.5]}
            rotation={[0, -Math.PI * 0.5, 0]}
            scale={[14, 3.5, 1]}
          />
        </Environment>

        <BaseRoomLighting />
        <AuditoriumShell />
        <WallSconces />
        <SeatingGrid />
        <MovieScreen />
        <CameraRig />
      </Canvas>
    </div>
  )
}
