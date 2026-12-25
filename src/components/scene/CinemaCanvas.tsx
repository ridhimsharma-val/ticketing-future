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

    // Warm-key vs cool slate-indigo shadow fill for rich tonal separation
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.18, 0.78, f)
    }
    if (bounceRef.current) {
      bounceRef.current.intensity = THREE.MathUtils.lerp(0.03, 0.14, f)
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.lerp(0.02, 0.24, f)
    }
    state.scene.environmentIntensity = THREE.MathUtils.lerp(0.22, 0.48, f)
  })

  return (
    <>
      <hemisphereLight
        ref={hemiRef}
        args={['#FFEAD0', '#2D3952', 0.78]}
      />
      <directionalLight
        ref={bounceRef}
        position={[0, 4.0, 8.0]}
        intensity={0.14}
        color="#FFF1DC"
        castShadow={false}
      />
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

        <Environment resolution={256} frames={1} environmentIntensity={0.48}>
          {/* Two elongated overhead warm-ivory studio bounce strips running front-to-back */}
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFF0DC"
            position={[-2.1, 5.85, 1.0]}
            rotation={[Math.PI * 0.5, 0, 0]}
            scale={[1.4, 15, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFF0DC"
            position={[2.1, 5.85, 1.0]}
            rotation={[Math.PI * 0.5, 0, 0]}
            scale={[1.4, 15, 1]}
          />
          {/* Faint cool-slate side rim strips for warm-key / cool-shadow contrast */}
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#9DB4D9"
            position={[-4.85, 3.6, 1.5]}
            rotation={[0, Math.PI * 0.5, 0]}
            scale={[15, 1.8, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#9DB4D9"
            position={[4.85, 3.6, 1.5]}
            rotation={[0, -Math.PI * 0.5, 0]}
            scale={[15, 1.8, 1]}
          />
          {/* Soft screen-side neutral rim panel for headrest glints */}
          <Lightformer
            form="rect"
            intensity={1.35}
            color="#D6DEEC"
            position={[0, 4.7, -7.4]}
            scale={[8.4, 1.8, 1]}
          />
          {/* Warm rear fill for brass hardware & smoked walnut */}
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#E8D2B8"
            position={[0, 3.9, 9.2]}
            rotation={[0, Math.PI, 0]}
            scale={[8, 3.6, 1]}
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
            luminanceThreshold={1.15}
            luminanceSmoothing={0.34}
            intensity={0.22}
            radius={0.55}
          />
          <Vignette eskil={false} offset={0.3} darkness={0.38} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
