import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useCinemaStore } from '../../store/useCinemaStore'
import { disposeSharedSeatResources } from '../../three/seatResources'
import { disposeCachedTextures } from '../../three/textures'
import { AuditoriumShell } from './AuditoriumShell'
import { CameraRig } from './CameraRig'
import { MovieScreen } from './MovieScreen'
import { SeatingGrid } from './SeatingGrid'
import { WallSconces } from './WallSconces'

function ShadowBakeOnce() {
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      gl.shadowMap.needsUpdate = true
    })
    return () => {
      cancelAnimationFrame(raf)
    }
  }, [gl])

  return null
}

function ResourceCleanupOnUnmount() {
  useEffect(() => {
    return () => {
      disposeSharedSeatResources()
      disposeCachedTextures()
    }
  }, [])
  return null
}

function BaseRoomLighting() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const bounceRef = useRef<THREE.DirectionalLight>(null)
  const keyRef = useRef<THREE.DirectionalLight>(null)
  const factorRef = useRef(lightsDimmed ? 0 : 1)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const target = lightsDimmed ? 0 : 1
    factorRef.current = THREE.MathUtils.damp(factorRef.current, target, 3.0, dt)
    const f = factorRef.current

    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.08, 0.36, f)
    }
    if (bounceRef.current) {
      bounceRef.current.intensity = THREE.MathUtils.lerp(0.02, 0.16, f)
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.lerp(0.02, 0.24, f)
    }
    state.scene.environmentIntensity = THREE.MathUtils.lerp(0.18, 0.38, f)
  })

  return (
    <>
      <hemisphereLight
        ref={hemiRef}
        args={['#FFEAD2', '#1C171E', 0.36]}
      />
      {/* Subtle warm-neutral interior bounce fill so zero surfaces crush to pure black */}
      <directionalLight
        ref={bounceRef}
        position={[0, 4.0, 8.0]}
        intensity={0.16}
        color="#FFF1DC"
        castShadow={false}
      />
      {/* Architectural key shadow light scoped to risers & aisles */}
      <directionalLight
        ref={keyRef}
        position={[2.4, 5.9, 3.6]}
        intensity={0.24}
        color="#FFE3BA"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={3}
        shadow-bias={-0.0005}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-camera-left={-6.5}
        shadow-camera-right={6.5}
        shadow-camera-top={7.5}
        shadow-camera-bottom={-6.5}
      />
    </>
  )
}

export function CinemaCanvas() {
  return (
    <div className="h-full w-full bg-[#070709]">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        camera={{ position: [0, 5.55, -5.85], fov: 58, near: 0.04, far: 100 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true
          gl.shadowMap.type = THREE.PCFShadowMap
          gl.shadowMap.autoUpdate = false
          gl.shadowMap.needsUpdate = true
        }}
      >
        <color attach="background" args={['#070709']} />
        <fog attach="fog" args={['#070709', 20, 40]} />

        <Environment resolution={256} frames={1} environmentIntensity={0.38}>
          {/* High screen-wall rim catchlight so leather headrest curves glint in blackout */}
          <Lightformer
            form="rect"
            intensity={1.3}
            color="#C9D2E2"
            position={[0, 4.9, -7.2]}
            scale={[8.2, 1.4, 1]}
          />
          {/* Large warm-ivory ceiling bounce panel */}
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FFEAD0"
            position={[0, 5.9, 1.0]}
            rotation={[Math.PI * 0.5, 0, 0]}
            scale={[9, 16, 1]}
          />
          {/* Left & right warm sconce wall bounce panels */}
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#FFBA6C"
            position={[-4.8, 3.2, 1.5]}
            rotation={[0, Math.PI * 0.5, 0]}
            scale={[15, 4.0, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#FFBA6C"
            position={[4.8, 3.2, 1.5]}
            rotation={[0, -Math.PI * 0.5, 0]}
            scale={[15, 4.0, 1]}
          />
          {/* Soft screen wall fill */}
          <Lightformer
            form="rect"
            intensity={1.2}
            color="#EAE3D8"
            position={[0, 2.85, -7.8]}
            scale={[7.4, 3.3, 1]}
          />
          {/* Soft rear warm fill for metal edges */}
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#E8D2B8"
            position={[0, 4.0, 9.2]}
            rotation={[0, Math.PI, 0]}
            scale={[8, 4, 1]}
          />
        </Environment>

        <ShadowBakeOnce />
        <ResourceCleanupOnUnmount />
        <BaseRoomLighting />
        <AuditoriumShell />
        <WallSconces />
        <SeatingGrid />
        <MovieScreen />
        <CameraRig />

        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.12}
            luminanceSmoothing={0.32}
            intensity={0.28}
            radius={0.62}
          />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
